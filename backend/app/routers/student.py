from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import func
from datetime import datetime, timedelta
import random

from pydantic import BaseModel
from typing import List, Optional

from ..database import get_db
from .. import models

router = APIRouter(prefix="/api/student", tags=["student"])

def _get_enrollments(db: Session, student_id: int):
    enrollments = db.query(models.Enrollment).filter(models.Enrollment.student_id == student_id).all()
    if not enrollments:
        raise HTTPException(status_code=404, detail="Student not found or not enrolled in any class")
    return enrollments

def _get_subject_ids(db: Session, student_id: int):
    enrollments = _get_enrollments(db, student_id)
    classroom_ids = [e.classroom_id for e in enrollments]
    subjects = db.query(models.Subject).filter(models.Subject.classroom_id.in_(classroom_ids)).all()
    return subjects, [s.id for s in subjects], enrollments

# ─── 1. Dashboard Stats ───
@router.get("/{student_id}/dashboard-stats")
def get_dashboard_stats(student_id: int, db: Session = Depends(get_db)):
    subjects, subject_ids, enrollments = _get_subject_ids(db, student_id)
    
    # Quizzes taken & Avg Score
    enrollment_ids = [e.id for e in enrollments]
    quiz_marks = db.query(models.QuizMark).filter(models.QuizMark.enrollment_id.in_(enrollment_ids)).all()
    
    quizzes_taken = len(quiz_marks)
    total_passed = 0
    total_score_pct = 0
    
    for mark in quiz_marks:
        total_q = db.query(models.QuizQuestion).filter(models.QuizQuestion.quiz_id == mark.quiz_id).count() or 1
        pct = (mark.marks_obtained / total_q) * 100
        total_score_pct += pct
        if pct >= mark.quiz.passing_percentage:
            total_passed += 1

    avg_score = round(total_score_pct / quizzes_taken) if quizzes_taken > 0 else 0

    return {
        "active_courses": len(subjects),
        "quizzes_taken": quizzes_taken,
        "avg_score": avg_score,
        "quizzes_passed": total_passed,
    }

# ─── 2. Recommended Quizzes ───
@router.get("/{student_id}/recommended-quizzes")
def get_recommended_quizzes(student_id: int, db: Session = Depends(get_db)):
    _, subject_ids, enrollments = _get_subject_ids(db, student_id)
    enrollment_ids = [e.id for e in enrollments]
    
    # Get active quizzes that haven't been taken
    taken_quiz_ids = [m.quiz_id for m in db.query(models.QuizMark.quiz_id).filter(
        models.QuizMark.enrollment_id.in_(enrollment_ids)).all()]
        
    recommended = db.query(models.Quiz).filter(
        models.Quiz.subject_id.in_(subject_ids),
        models.Quiz.id.notin_(taken_quiz_ids),
        models.Quiz.submission_deadline > datetime.utcnow()
    ).order_by(models.Quiz.submission_deadline).limit(3).all()
    
    return [{
        "id": q.id, "title": q.title, "subject": q.subject.name,
        "deadline": q.submission_deadline.isoformat(),
        "questions_count": db.query(models.QuizQuestion).filter(models.QuizQuestion.quiz_id == q.id).count()
    } for q in recommended]

# ─── 3. Recent Results ───
@router.get("/{student_id}/recent-results")
def get_recent_results(student_id: int, db: Session = Depends(get_db)):
    enrollments = _get_enrollments(db, student_id)
    enrollment_ids = [e.id for e in enrollments]
    
    marks = db.query(models.QuizMark).filter(
        models.QuizMark.enrollment_id.in_(enrollment_ids)
    ).order_by(models.QuizMark.submitted_at.desc()).limit(5).all()
    
    result = []
    for m in marks:
        total_q = db.query(models.QuizQuestion).filter(models.QuizQuestion.quiz_id == m.quiz_id).count() or 1
        pct = (m.marks_obtained / total_q) * 100
        passed = pct >= m.quiz.passing_percentage
        result.append({
            "quiz_title": m.quiz.title,
            "subject": m.quiz.subject.name,
            "score": m.marks_obtained,
            "total": total_q,
            "percentage": round(pct, 1),
            "passed": passed,
            "date": m.submitted_at.isoformat() if m.submitted_at else None
        })
    return result

# ─── 4. Courses List ───
@router.get("/{student_id}/courses")
def get_courses(student_id: int, db: Session = Depends(get_db)):
    subjects, subject_ids, enrollments = _get_subject_ids(db, student_id)
    enrollment_ids = [e.id for e in enrollments]
    
    # Get all completions for this student
    completions = db.query(models.StudentModuleCompletion).filter(
        models.StudentModuleCompletion.enrollment_id.in_(enrollment_ids)
    ).all()
    completed_module_ids = {c.module_id for c in completions}
    
    result = []
    for sub in subjects:
        modules = db.query(models.CourseModule).filter(
            models.CourseModule.subject_id == sub.id
        ).order_by(models.CourseModule.order_index).all()
        
        completed_count = sum(1 for m in modules if m.id in completed_module_ids)
        completion_pct = round((completed_count / len(modules)) * 100) if modules else 0
        
        result.append({
            "id": sub.id,
            "name": sub.name,
            "teacher": sub.teacher.name,
            "completion": completion_pct,
            "modules": [{"id": m.id, "name": m.name, "is_completed": m.id in completed_module_ids} for m in modules]
        })
    return result

# ─── 4b. Complete Module ───
@router.post("/{student_id}/courses/modules/{module_id}/complete")
def complete_module(student_id: int, module_id: int, db: Session = Depends(get_db)):
    enrollments = _get_enrollments(db, student_id)
    enrollment_ids = [e.id for e in enrollments]
    
    # Find active enrollment and check if already completed
    existing = db.query(models.StudentModuleCompletion).filter(
        models.StudentModuleCompletion.module_id == module_id,
        models.StudentModuleCompletion.enrollment_id.in_(enrollment_ids)
    ).first()
    
    if existing:
        return {"message": "Module already completed"}
    
    # Identify which enrollment corresponds to this module's subject
    module = db.query(models.CourseModule).filter(models.CourseModule.id == module_id).first()
    if not module:
        raise HTTPException(status_code=404, detail="Module not found")
        
    enrollment = next((e for e in enrollments if e.classroom_id == module.subject.classroom_id), None)
    if not enrollment:
        raise HTTPException(status_code=403, detail="Not enrolled in this subject")
        
    comp = models.StudentModuleCompletion(enrollment_id=enrollment.id, module_id=module_id)
    db.add(comp)
    db.commit()
    return {"message": "Module marked as completed"}

@router.delete("/{student_id}/courses/modules/{module_id}/complete")
def uncomplete_module(student_id: int, module_id: int, db: Session = Depends(get_db)):
    enrollments = _get_enrollments(db, student_id)
    enrollment_ids = [e.id for e in enrollments]
    
    comp = db.query(models.StudentModuleCompletion).filter(
        models.StudentModuleCompletion.module_id == module_id,
        models.StudentModuleCompletion.enrollment_id.in_(enrollment_ids)
    ).first()
    
    if not comp:
        raise HTTPException(status_code=404, detail="Completion record not found")
        
    db.delete(comp)
    db.commit()
    return {"message": "Module marked as incomplete"}

# ─── 5. Quizzes ───
@router.get("/{student_id}/quizzes")
def get_quizzes(student_id: int, db: Session = Depends(get_db)):
    subjects, subject_ids, enrollments = _get_subject_ids(db, student_id)
    enrollment_ids = [e.id for e in enrollments]
    
    quizzes = db.query(models.Quiz).filter(
        models.Quiz.subject_id.in_(subject_ids)
    ).order_by(models.Quiz.submission_deadline.desc()).all()
    
    marks_dict = {m.quiz_id: m for m in db.query(models.QuizMark).filter(
        models.QuizMark.enrollment_id.in_(enrollment_ids)).all()}
        
    result = []
    for q in quizzes:
        question_count = db.query(models.QuizQuestion).filter(models.QuizQuestion.quiz_id == q.id).count()
        mark = marks_dict.get(q.id)
        
        status = "pending"
        score_pct = None
        if mark:
            status = "completed"
            score_pct = round((mark.marks_obtained / question_count) * 100, 1) if question_count > 0 else 0
        elif q.submission_deadline and q.submission_deadline < datetime.utcnow():
            status = "missed"
            
        result.append({
            "id": q.id, "title": q.title, "subject": q.subject.name,
            "questions": question_count, "deadline": q.submission_deadline.isoformat() if q.submission_deadline else None,
            "passing_pct": q.passing_percentage,
            "status": status,
            "score_pct": score_pct
        })
    return result

# ─── 6. Take Quiz Detail ───
@router.get("/{student_id}/quizzes/{quiz_id}")
def get_quiz_for_taking(student_id: int, quiz_id: int, db: Session = Depends(get_db)):
    enrollments = _get_enrollments(db, student_id)
    enrollment_ids = [e.id for e in enrollments]
    
    quiz = db.query(models.Quiz).filter(models.Quiz.id == quiz_id).first()
    if not quiz:
        raise HTTPException(status_code=404, detail="Quiz not found")
        
    # Check if already taken
    existing = db.query(models.QuizMark).filter(
        models.QuizMark.quiz_id == quiz_id, models.QuizMark.enrollment_id.in_(enrollment_ids)).first()
    if existing:
        raise HTTPException(status_code=400, detail="Quiz already taken")
        
    questions = db.query(models.QuizQuestion).filter(models.QuizQuestion.quiz_id == quiz_id).all()
    
    return {
        "id": quiz.id, "title": quiz.title, "subject": quiz.subject.name,
        "passing_pct": quiz.passing_percentage,
        "questions": [{
            "id": q.id,
            "question": q.question_string,
            "options": [q.option_1, q.option_2, q.option_3, q.option_4]
        } for q in questions]
    }

# ─── 7. Submit Quiz ───
class QuizSubmission(BaseModel):
    answers: dict # {question_id_str: selected_option_int}

@router.post("/{student_id}/quizzes/{quiz_id}/submit")
def submit_quiz(student_id: int, quiz_id: int, data: QuizSubmission, db: Session = Depends(get_db)):
    enrollments = _get_enrollments(db, student_id)
    
    quiz = db.query(models.Quiz).filter(models.Quiz.id == quiz_id).first()
    if not quiz:
        raise HTTPException(status_code=404, detail="Quiz not found")
        
    # Find active enrollment for this subject's classroom
    enrollment = next((e for e in enrollments if e.classroom_id == quiz.subject.classroom_id), None)
    if not enrollment:
        raise HTTPException(status_code=403, detail="Student not enrolled in this course")
        
    questions = db.query(models.QuizQuestion).filter(models.QuizQuestion.quiz_id == quiz_id).all()
    
    score = 0
    for q in questions:
        selected = data.answers.get(str(q.id))
        if selected == q.correct_option:
            score += 1
            
    mark = models.QuizMark(
        quiz_id=quiz_id,
        enrollment_id=enrollment.id,
        marks_obtained=score,
        student_answers=data.answers,
        submitted_at=datetime.utcnow()
    )
    db.add(mark)
    db.commit()
    
    pct = (score / len(questions)) * 100 if questions else 0
    return {"message": "Quiz submitted", "score": score, "total": len(questions), "percentage": pct, "passed": pct >= quiz.passing_percentage}

# ─── 8. Analytics ───
@router.get("/{student_id}/analytics")
def get_analytics(student_id: int, db: Session = Depends(get_db)):
    enrollments = _get_enrollments(db, student_id)
    enrollment_ids = [e.id for e in enrollments]
    
    # Performance Trend
    marks = db.query(models.QuizMark).filter(
        models.QuizMark.enrollment_id.in_(enrollment_ids)
    ).order_by(models.QuizMark.submitted_at).all()
    
    trend = []
    for mark in marks:
        total_q = db.query(models.QuizQuestion).filter(models.QuizQuestion.quiz_id == mark.quiz_id).count() or 1
        pct = (mark.marks_obtained / total_q) * 100
        trend.append({
            "date": mark.submitted_at.strftime("%b %d"),
            "score": round(pct, 1),
            "quiz": mark.quiz.title
        })

    # Time Spent (Mocked distribution based on active subjects)
    subjects, _, _ = _get_subject_ids(db, student_id)
    time_spent = []
    
    for idx, sub in enumerate(subjects):
        # Generate varied realistic looking breakdown
        hours = 15 + (student_id * (idx + 1) % 15)
        time_spent.append({"subject": sub.name, "hours": hours})
        
    return {
        "performance_trend": trend,
        "time_spent": time_spent
    }

# ─── 9. Skills / Radar ───
@router.get("/{student_id}/skills")
def get_skills(student_id: int, db: Session = Depends(get_db)):
    # Calculate some derived stats for a radar chart
    subjects, _, enrollments = _get_subject_ids(db, student_id)
    enrollment_ids = [e.id for e in enrollments]
    
    marks = db.query(models.QuizMark).filter(models.QuizMark.enrollment_id.in_(enrollment_ids)).all()
    
    total = len(marks)
    pass_cnt = sum(1 for m in marks if (m.marks_obtained / 4)*100 >= m.quiz.passing_percentage)
    acc = pass_cnt / total * 100 if total else 60
    
    skills = [
        {"subject": "Math", "A": min(100, acc + (student_id*3 % 20)), "fullMark": 100},
        {"subject": "Physics", "A": min(100, acc + (student_id*7 % 15)), "fullMark": 100},
        {"subject": "Consistency", "A": min(100, 70 + (student_id*5 % 30)), "fullMark": 100},
        {"subject": "Problem Solving", "A": min(100, acc + 5), "fullMark": 100},
        {"subject": "Theory", "A": min(100, acc - 5), "fullMark": 100},
    ]
    return skills

# ─── 10. Badges ───
@router.get("/{student_id}/badges")
def get_badges(student_id: int, db: Session = Depends(get_db)):
    enrollments = _get_enrollments(db, student_id)
    enrollment_ids = [e.id for e in enrollments]
    
    badges = db.query(models.Badge).filter(models.Badge.enrollment_id.in_(enrollment_ids)).all()
    return [{
        "id": b.id, "name": b.name, "description": b.description,
        "icon_name": b.icon_name, "earned_at": b.earned_at.isoformat()
    } for b in badges]

# ─── 11. Profile ───
@router.get("/{student_id}/profile")
def get_student_profile(student_id: int, db: Session = Depends(get_db)):
    student = db.query(models.Student).options(joinedload(models.Student.user)).filter(models.Student.id == student_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
        
    enrollments = _get_enrollments(db, student_id)
    class_names = [e.classroom.class_no for e in enrollments]
    
    return {
        "id": student.id,
        "name": student.name,
        "email": student.user.email,
        "class_info": ", ".join(class_names)
    }

# ─── 12. Learning Journey (Topic progress) ───
@router.get("/{student_id}/learning-journey")
def get_learning_journey(student_id: int, db: Session = Depends(get_db)):
    subjects, _, enrollments = _get_subject_ids(db, student_id)
    enrollment_ids = [e.id for e in enrollments]
    
    completions = db.query(models.StudentModuleCompletion).filter(
        models.StudentModuleCompletion.enrollment_id.in_(enrollment_ids)
    ).all()
    completed_module_ids = {c.module_id for c in completions}
    
    journey = []
    
    for sub in subjects:
        modules = db.query(models.CourseModule).filter(models.CourseModule.subject_id == sub.id).order_by(models.CourseModule.order_index).all()
        
        # Determine the first uncompleted module (in-progress)
        in_progress_id = next((m.id for m in modules if m.id not in completed_module_ids), None)
        
        milestones = []
        completed_count = 0
        for m in modules:
            status = 'locked'
            if m.id in completed_module_ids:
                status = 'completed'
                completed_count += 1
            elif m.id == in_progress_id:
                status = 'in-progress'
                
            milestones.append({
                "id": m.id, "title": m.name, "status": status
            })
            
        progress = round((completed_count / len(modules)) * 100) if modules else 0
            
        journey.append({
            "subject": sub.name,
            "progress": progress,
            "milestones": milestones
        })
        
    return journey

# ─── 13. Subjects ───
@router.get("/{student_id}/subjects")
def get_subjects(student_id: int, db: Session = Depends(get_db)):
    subjects, _, _ = _get_subject_ids(db, student_id)
    return [{"id": s.id, "name": s.name, "classroom_id": s.classroom_id,
             "class_no": s.classroom.class_no} for s in subjects]

# ─── 14. Messages ───
@router.get("/{student_id}/messages")
def get_messages(student_id: int, subject_id: int, db: Session = Depends(get_db)):
    msgs = db.query(models.Message).filter(
        models.Message.subject_id == subject_id
    ).order_by(models.Message.timestamp.asc()).limit(100).all()
    return [{
        "id": m.id, "sender_name": m.sender.teacher_profile.name if m.sender.role == models.UserRole.teacher
              else (m.sender.student_profile.name if m.sender.role == models.UserRole.student else m.sender.email),
        "sender_email": m.sender.email, "role": m.sender.role.value,
        "content": m.content, "timestamp": m.timestamp.isoformat()
    } for m in msgs]

class SendMessageRequest(BaseModel):
    subject_id: int
    content: str

@router.post("/{student_id}/messages")
def send_message(student_id: int, req: SendMessageRequest, db: Session = Depends(get_db)):
    student = db.query(models.Student).filter(models.Student.id == student_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    msg = models.Message(subject_id=req.subject_id, sender_id=student.user_id, content=req.content)
    db.add(msg)
    db.commit()
    db.refresh(msg)
    return {"id": msg.id, "content": msg.content, "timestamp": msg.timestamp.isoformat()}

# ─── 15. Notifications ───
@router.get("/{student_id}/notifications")
def get_notifications(student_id: int, db: Session = Depends(get_db)):
    student = db.query(models.Student).filter(models.Student.id == student_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
        
    notifications = db.query(models.Notification).filter(
        models.Notification.user_id == student.user_id
    ).order_by(models.Notification.created_at.desc()).all()
    
    return [{
        "id": n.id,
        "type": n.type.value,
        "title": n.title,
        "message": n.message,
        "read": n.read,
        "date": n.created_at.isoformat()
    } for n in notifications]

@router.put("/{student_id}/notifications/read")
def mark_notifications_read(student_id: int, db: Session = Depends(get_db)):
    student = db.query(models.Student).filter(models.Student.id == student_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
        
    db.query(models.Notification).filter(
        models.Notification.user_id == student.user_id,
        models.Notification.read == False
    ).update({"read": True})
    db.commit()
    
    return {"message": "Notifications marked as read"}
