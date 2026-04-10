from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import func, case, and_
from typing import Optional
from datetime import datetime
from pydantic import BaseModel
from ..database import get_db
from .. import models
from datetime import timedelta as td

router = APIRouter(prefix="/api/teacher", tags=["teacher"])

# ─── Helpers ───
def _get_subject_ids(db: Session, teacher_id: int, subject_id: Optional[int] = None):
    q = db.query(models.Subject).filter(models.Subject.teacher_id == teacher_id)
    if subject_id:
        q = q.filter(models.Subject.id == subject_id)
    subjects = q.all()
    return subjects, [s.id for s in subjects], [s.classroom_id for s in subjects]

# ─── 1. Subjects list ───
@router.get("/{teacher_id}/subjects")
def get_teacher_subjects(teacher_id: int, db: Session = Depends(get_db)):
    subjects = db.query(models.Subject).filter(models.Subject.teacher_id == teacher_id).all()
    return [{"id": s.id, "name": s.name, "classroom_id": s.classroom_id,
             "class_no": s.classroom.class_no} for s in subjects]

# ─── 2. Dashboard stats ───
@router.get("/{teacher_id}/dashboard-stats")
def get_dashboard_stats(teacher_id: int, subject_id: Optional[int] = None, db: Session = Depends(get_db)):
    subjects, subject_ids, classroom_ids = _get_subject_ids(db, teacher_id, subject_id)
    if not subjects:
        return {"total_students": 0, "active_courses": 0, "pending_reviews": 0, "avg_performance": 0}

    total_students = db.query(func.count(func.distinct(models.Enrollment.student_id))).filter(
        models.Enrollment.classroom_id.in_(classroom_ids)).scalar() or 0

    active_courses = db.query(models.CourseModule).filter(
        models.CourseModule.subject_id.in_(subject_ids)).count()

    # Pending reviews = quizzes past deadline that have ungraded submissions or students who haven't submitted
    pending_quizzes = db.query(models.Quiz).filter(
        models.Quiz.subject_id.in_(subject_ids),
        models.Quiz.submission_deadline < datetime.utcnow()
    ).all()
    pending_reviews = 0
    for quiz in pending_quizzes:
        submitted = db.query(models.QuizMark).filter(models.QuizMark.quiz_id == quiz.id).count()
        pending_reviews += max(0, total_students - submitted)

    # Average performance across all quiz marks
    total_questions_per_quiz = 4  # we know from seed
    avg_raw = db.query(func.avg(models.QuizMark.marks_obtained)).join(models.Quiz).filter(
        models.Quiz.subject_id.in_(subject_ids)).scalar()
    avg_performance = round((float(avg_raw) / total_questions_per_quiz) * 100, 1) if avg_raw else 0

    return {
        "total_students": total_students,
        "active_courses": active_courses,
        "pending_reviews": pending_reviews,
        "avg_performance": avg_performance
    }

# ─── 3. Schedule ───
@router.get("/{teacher_id}/schedule")
def get_schedule(teacher_id: int, subject_id: Optional[int] = None, db: Session = Depends(get_db)):
    q = db.query(models.TimeTable).filter(models.TimeTable.teacher_id == teacher_id)
    if subject_id:
        q = q.filter(models.TimeTable.subject_id == subject_id)
    schedule = q.all()

    # Count students per classroom
    result = []
    for s in schedule:
        student_count = db.query(models.Enrollment).filter(
            models.Enrollment.classroom_id == s.classroom_id).count()
        result.append({
            "id": s.id, "subject": s.subject.name, "subject_id": s.subject_id,
            "class_no": s.classroom.class_no, "start_time": s.start_time,
            "end_time": s.end_time, "day": s.day_of_week,
            "student_count": student_count
        })
    return result

# ─── 4. Class performance (bar chart data) ───
@router.get("/{teacher_id}/performance-chart")
def get_performance_chart(teacher_id: int, subject_id: Optional[int] = None, db: Session = Depends(get_db)):
    _, subject_ids, _ = _get_subject_ids(db, teacher_id, subject_id)
    quizzes = db.query(models.Quiz).filter(
        models.Quiz.subject_id.in_(subject_ids),
        models.Quiz.submission_deadline < datetime.utcnow()
    ).order_by(models.Quiz.submission_deadline).all()

    result = []
    for quiz in quizzes:
        marks = db.query(models.QuizMark).filter(models.QuizMark.quiz_id == quiz.id).all()
        if not marks:
            continue
        total_q = db.query(models.QuizQuestion).filter(models.QuizQuestion.quiz_id == quiz.id).count() or 1
        scores = [(m.marks_obtained / total_q) * 100 for m in marks]
        avg = sum(scores) / len(scores)
        highest = max(scores)
        lowest = min(scores)
        result.append({
            "quiz_title": quiz.title, "subject": quiz.subject.name,
            "average": round(avg, 1), "highest": round(highest, 1),
            "lowest": round(lowest, 1), "submissions": len(marks)
        })
    return result

# ─── 5. Student distribution (pie chart data) ───
@router.get("/{teacher_id}/student-distribution")
def get_student_distribution(teacher_id: int, subject_id: Optional[int] = None, db: Session = Depends(get_db)):
    _, subject_ids, classroom_ids = _get_subject_ids(db, teacher_id, subject_id)

    enrollments = db.query(models.Enrollment).filter(
        models.Enrollment.classroom_id.in_(classroom_ids)).all()

    categories = {"Excellent (80-100%)": 0, "Good (60-79%)": 0, "Average (40-59%)": 0, "Needs Help (<40%)": 0}
    for enrollment in enrollments:
        marks = db.query(models.QuizMark).join(models.Quiz).filter(
            models.QuizMark.enrollment_id == enrollment.id,
            models.Quiz.subject_id.in_(subject_ids)
        ).all()
        if not marks:
            categories["Needs Help (<40%)"] += 1
            continue
        avg_pct = sum(m.marks_obtained for m in marks) / (len(marks) * 4) * 100
        if avg_pct >= 80:
            categories["Excellent (80-100%)"] += 1
        elif avg_pct >= 60:
            categories["Good (60-79%)"] += 1
        elif avg_pct >= 40:
            categories["Average (40-59%)"] += 1
        else:
            categories["Needs Help (<40%)"] += 1

    return [{"name": k, "value": v, "color": c} for (k, v), c in
            zip(categories.items(), ["#41D35E", "#20ABDC", "#ffae42", "#ff4a4a"])]

# ─── 6. Students needing attention ───
@router.get("/{teacher_id}/attention-students")
def get_attention_students(teacher_id: int, subject_id: Optional[int] = None, db: Session = Depends(get_db)):
    subjects, subject_ids, classroom_ids = _get_subject_ids(db, teacher_id, subject_id)
    enrollments = db.query(models.Enrollment).options(
        joinedload(models.Enrollment.student)
    ).filter(models.Enrollment.classroom_id.in_(classroom_ids)).all()

    # Get subject names for labeling
    subject_name_map = {s.id: s.name for s in subjects}

    attention = []
    for enrollment in enrollments:
        # Per-subject breakdown when viewing all subjects
        per_subject_issues = []
        for sid in subject_ids:
            sub_name = subject_name_map[sid]

            # Marks for this specific subject
            marks = db.query(models.QuizMark).join(models.Quiz).filter(
                models.QuizMark.enrollment_id == enrollment.id,
                models.Quiz.subject_id == sid
            ).all()

            avg_pct = 0
            if marks:
                total_q_per_quiz = 4
                avg_pct = sum(m.marks_obtained for m in marks) / (len(marks) * total_q_per_quiz) * 100

            # Attendance for this subject
            total_classes = db.query(models.OnlineClass).filter(
                models.OnlineClass.subject_id == sid,
                models.OnlineClass.scheduled_time < datetime.utcnow()
            ).count()
            attended = db.query(models.OnlineClassAttendance).join(models.OnlineClass).filter(
                models.OnlineClassAttendance.enrollment_id == enrollment.id,
                models.OnlineClass.subject_id == sid
            ).count()
            att_pct = (attended / total_classes * 100) if total_classes > 0 else 100

            # Missing quizzes for this subject
            total_past = db.query(models.Quiz).filter(
                models.Quiz.subject_id == sid,
                models.Quiz.submission_deadline < datetime.utcnow()
            ).count()
            missing = total_past - len(marks)

            issues = []
            if avg_pct < 50:
                issues.append(f"Low grades in {sub_name}")
            if att_pct < 75:
                issues.append(f"Low attendance in {sub_name}")
            if missing > 0:
                issues.append(f"{missing} missing quiz(es) in {sub_name}")

            per_subject_issues.extend(issues)

        # Calculate overall avg across requested subjects
        all_marks = db.query(models.QuizMark).join(models.Quiz).filter(
            models.QuizMark.enrollment_id == enrollment.id,
            models.Quiz.subject_id.in_(subject_ids)
        ).all()
        overall_avg = 0
        if all_marks:
            overall_avg = sum(m.marks_obtained for m in all_marks) / (len(all_marks) * 4) * 100

        if per_subject_issues:
            attention.append({
                "student_name": enrollment.student.name,
                "student_id": enrollment.student.id,
                "avg_score": round(overall_avg, 1),
                "issues": per_subject_issues
            })

    attention.sort(key=lambda x: x["avg_score"])
    return attention

# ─── 7. Recent submissions ───
@router.get("/{teacher_id}/recent-submissions")
def get_recent_submissions(teacher_id: int, subject_id: Optional[int] = None, db: Session = Depends(get_db)):
    _, subject_ids, _ = _get_subject_ids(db, teacher_id, subject_id)

    submissions = db.query(models.QuizMark).join(models.Quiz).filter(
        models.Quiz.subject_id.in_(subject_ids)
    ).options(
        joinedload(models.QuizMark.enrollment).joinedload(models.Enrollment.student),
        joinedload(models.QuizMark.quiz)
    ).order_by(models.QuizMark.submitted_at.desc()).limit(20).all()

    result = []
    for s in submissions:
        total_q = db.query(models.QuizQuestion).filter(models.QuizQuestion.quiz_id == s.quiz_id).count() or 1
        pct = round((s.marks_obtained / total_q) * 100, 1)
        result.append({
            "student_name": s.enrollment.student.name,
            "quiz_title": s.quiz.title,
            "subject": s.quiz.subject.name,
            "score": s.marks_obtained,
            "total": total_q,
            "percentage": pct,
            "submitted_at": s.submitted_at.isoformat() if s.submitted_at else None,
            "passed": pct >= s.quiz.passing_percentage
        })
    return result

# ─── 8. Students list (student management) ───
@router.get("/{teacher_id}/students")
def get_students(teacher_id: int, subject_id: Optional[int] = None, db: Session = Depends(get_db)):
    _, subject_ids, classroom_ids = _get_subject_ids(db, teacher_id, subject_id)
    enrollments = db.query(models.Enrollment).options(
        joinedload(models.Enrollment.student).joinedload(models.Student.user)
    ).filter(models.Enrollment.classroom_id.in_(classroom_ids)).all()

    result = []
    for e in enrollments:
        marks = db.query(models.QuizMark).join(models.Quiz).filter(
            models.QuizMark.enrollment_id == e.id,
            models.Quiz.subject_id.in_(subject_ids)).all()
        avg_pct = (sum(m.marks_obtained for m in marks) / (len(marks) * 4) * 100) if marks else 0

        total_classes = db.query(models.OnlineClass).filter(
            models.OnlineClass.subject_id.in_(subject_ids),
            models.OnlineClass.scheduled_time < datetime.utcnow()).count()
        attended = db.query(models.OnlineClassAttendance).join(models.OnlineClass).filter(
            models.OnlineClassAttendance.enrollment_id == e.id,
            models.OnlineClass.subject_id.in_(subject_ids)).count()
        att_pct = (attended / total_classes * 100) if total_classes > 0 else 100

        result.append({
            "id": e.student.id, "name": e.student.name, "age": e.student.age,
            "email": e.student.user.email, "enrollment_id": e.id,
            "avg_score": round(avg_pct, 1), "attendance": round(att_pct, 1),
            "quizzes_taken": len(marks)
        })
    return result

class BadgeCreate(BaseModel):
    enrollment_id: int
    name: str
    description: str
    icon_name: str

@router.post("/{teacher_id}/badges")
def award_badge(teacher_id: int, badge: BadgeCreate, db: Session = Depends(get_db)):
    # Verify enrollment is under this teacher's classes
    _, _, classroom_ids = _get_subject_ids(db, teacher_id)
    enrollment = db.query(models.Enrollment).filter(
        models.Enrollment.id == badge.enrollment_id,
        models.Enrollment.classroom_id.in_(classroom_ids)
    ).first()
    
    if not enrollment:
        raise HTTPException(status_code=403, detail="Not authorized or student not found")
        
    new_badge = models.Badge(
        enrollment_id=badge.enrollment_id,
        name=badge.name,
        description=badge.description,
        icon_name=badge.icon_name
    )
    db.add(new_badge)
    
    notification = models.Notification(
        user_id=enrollment.student.user_id,
        type=models.NotificationType.achievement,
        title="New Badge Earned!",
        message=f'You just earned the "{badge.name}" badge. Keep it up!'
    )
    db.add(notification)
    
    db.commit()
    return {"message": "Badge awarded successfully"}

# ─── 9. Course modules ───
@router.get("/{teacher_id}/courses")
def get_courses(teacher_id: int, subject_id: Optional[int] = None, db: Session = Depends(get_db)):
    subjects, subject_ids, _ = _get_subject_ids(db, teacher_id, subject_id)
    result = []
    for sub in subjects:
        modules = db.query(models.CourseModule).filter(
            models.CourseModule.subject_id == sub.id
        ).order_by(models.CourseModule.order_index).all()
        result.append({
            "subject_id": sub.id, "subject_name": sub.name,
            "class_no": sub.classroom.class_no,
            "modules": [{"id": m.id, "name": m.name, "order": m.order_index} for m in modules]
        })
    return result

# ─── 10. Quizzes (assessment management) ───
@router.get("/{teacher_id}/quizzes")
def get_quizzes(teacher_id: int, subject_id: Optional[int] = None, db: Session = Depends(get_db)):
    _, subject_ids, _ = _get_subject_ids(db, teacher_id, subject_id)
    quizzes = db.query(models.Quiz).filter(
        models.Quiz.subject_id.in_(subject_ids)
    ).order_by(models.Quiz.created_at.desc()).all()

    result = []
    for q in quizzes:
        question_count = db.query(models.QuizQuestion).filter(models.QuizQuestion.quiz_id == q.id).count()
        submission_count = db.query(models.QuizMark).filter(models.QuizMark.quiz_id == q.id).count()
        avg_score = db.query(func.avg(models.QuizMark.marks_obtained)).filter(
            models.QuizMark.quiz_id == q.id).scalar()

        is_active = q.submission_deadline and q.submission_deadline > datetime.utcnow()
        result.append({
            "id": q.id, "title": q.title, "subject": q.subject.name,
            "subject_id": q.subject_id,
            "questions": question_count, "submissions": submission_count,
            "avg_score": round(float(avg_score), 1) if avg_score else None,
            "total_questions": question_count,
            "passing_pct": q.passing_percentage,
            "deadline": q.submission_deadline.isoformat() if q.submission_deadline else None,
            "created_at": q.created_at.isoformat() if q.created_at else None,
            "is_active": is_active
        })
    return result

# ─── 10b. Quiz detail — all student scores + non-submitters ───
@router.get("/{teacher_id}/quizzes/{quiz_id}/detail")
def get_quiz_detail(teacher_id: int, quiz_id: int, db: Session = Depends(get_db)):
    quiz = db.query(models.Quiz).filter(models.Quiz.id == quiz_id).first()
    if not quiz:
        raise HTTPException(status_code=404, detail="Quiz not found")

    # Verify teacher owns this subject
    subject = db.query(models.Subject).filter(
        models.Subject.id == quiz.subject_id, models.Subject.teacher_id == teacher_id).first()
    if not subject:
        raise HTTPException(status_code=403, detail="Not authorized")

    questions = db.query(models.QuizQuestion).filter(models.QuizQuestion.quiz_id == quiz_id).all()
    total_q = len(questions)

    # Get all enrollments for this classroom
    enrollments = db.query(models.Enrollment).options(
        joinedload(models.Enrollment.student)
    ).filter(models.Enrollment.classroom_id == subject.classroom_id).all()

    # Get all submissions for this quiz
    submissions = db.query(models.QuizMark).filter(models.QuizMark.quiz_id == quiz_id).all()
    submission_map = {s.enrollment_id: s for s in submissions}

    submitted_students = []
    not_submitted_students = []

    for enrollment in enrollments:
        mark = submission_map.get(enrollment.id)
        if mark:
            pct = round((mark.marks_obtained / total_q * 100), 1) if total_q > 0 else 0
            submitted_students.append({
                "student_name": enrollment.student.name,
                "student_id": enrollment.student.id,
                "score": mark.marks_obtained,
                "total": total_q,
                "percentage": pct,
                "passed": pct >= quiz.passing_percentage,
                "submitted_at": mark.submitted_at.isoformat() if mark.submitted_at else None,
            })
        else:
            not_submitted_students.append({
                "student_name": enrollment.student.name,
                "student_id": enrollment.student.id,
            })

    submitted_students.sort(key=lambda x: x["percentage"], reverse=True)

    return {
        "quiz_id": quiz.id,
        "title": quiz.title,
        "subject": subject.name,
        "passing_pct": quiz.passing_percentage,
        "deadline": quiz.submission_deadline.isoformat() if quiz.submission_deadline else None,
        "total_questions": total_q,
        "questions": [{"id": q.id, "question": q.question_string, "correct_option": q.correct_option} for q in questions],
        "submitted": submitted_students,
        "not_submitted": not_submitted_students,
        "total_students": len(enrollments),
        "submission_count": len(submitted_students),
    }

# ─── 10c. Create quiz ───
class CreateQuizRequest(BaseModel):
    subject_id: int
    title: str
    passing_percentage: float = 50.0
    deadline_days: int = 7  # days from now
    questions: list  # list of {question_string, option_1..4, correct_option}

@router.post("/{teacher_id}/quizzes")
def create_quiz(teacher_id: int, req: CreateQuizRequest, db: Session = Depends(get_db)):
    # Verify teacher owns this subject
    subject = db.query(models.Subject).filter(
        models.Subject.id == req.subject_id, models.Subject.teacher_id == teacher_id).first()
    if not subject:
        raise HTTPException(status_code=403, detail="Not authorized for this subject")

    if not req.questions:
        raise HTTPException(status_code=400, detail="At least one question is required")

    quiz = models.Quiz(
        subject_id=req.subject_id,
        title=req.title,
        passing_percentage=req.passing_percentage,
        submission_deadline=datetime.utcnow() + td(days=req.deadline_days)
    )
    db.add(quiz)
    db.commit()
    db.refresh(quiz)

    for q_data in req.questions:
        question = models.QuizQuestion(
            quiz_id=quiz.id,
            question_string=q_data["question_string"],
            option_1=q_data["option_1"],
            option_2=q_data["option_2"],
            option_3=q_data["option_3"],
            option_4=q_data["option_4"],
            correct_option=q_data["correct_option"],
        )
        db.add(question)
    
    # Notify students
    enrollments = db.query(models.Enrollment).filter(
        models.Enrollment.classroom_id == subject.classroom_id
    ).all()
    for e in enrollments:
        notification = models.Notification(
            user_id=e.student.user_id,
            type=models.NotificationType.alert,
            title="New Quiz Assigned",
            message=f'"{quiz.title}" has been assigned in {subject.name}.'
        )
        db.add(notification)
        
    db.commit()

    return {"id": quiz.id, "title": quiz.title, "questions_added": len(req.questions)}

# ─── 11. Messages ───
@router.get("/{teacher_id}/messages")
def get_messages(teacher_id: int, subject_id: int, db: Session = Depends(get_db)):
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

@router.post("/{teacher_id}/messages")
def send_message(teacher_id: int, req: SendMessageRequest, db: Session = Depends(get_db)):
    teacher = db.query(models.Teacher).filter(models.Teacher.id == teacher_id).first()
    if not teacher:
        raise HTTPException(status_code=404, detail="Teacher not found")
    msg = models.Message(subject_id=req.subject_id, sender_id=teacher.user_id, content=req.content)
    db.add(msg)
    db.commit()
    db.refresh(msg)
    return {"id": msg.id, "content": msg.content, "timestamp": msg.timestamp.isoformat()}

# ─── 12. Analytics ───
@router.get("/{teacher_id}/analytics")
def get_analytics(teacher_id: int, subject_id: Optional[int] = None, db: Session = Depends(get_db)):
    _, subject_ids, classroom_ids = _get_subject_ids(db, teacher_id, subject_id)

    # Performance trend: average score per quiz over time
    quizzes = db.query(models.Quiz).filter(
        models.Quiz.subject_id.in_(subject_ids),
        models.Quiz.submission_deadline < datetime.utcnow()
    ).order_by(models.Quiz.submission_deadline).all()

    trend = []
    for quiz in quizzes:
        marks = db.query(models.QuizMark).filter(models.QuizMark.quiz_id == quiz.id).all()
        if not marks:
            continue
        total_q = db.query(models.QuizQuestion).filter(models.QuizQuestion.quiz_id == quiz.id).count() or 1
        avg = sum(m.marks_obtained for m in marks) / (len(marks) * total_q) * 100
        pass_count = sum(1 for m in marks if (m.marks_obtained / total_q * 100) >= quiz.passing_percentage)
        trend.append({
            "quiz": quiz.title, "date": quiz.submission_deadline.strftime("%b %d"),
            "avg_score": round(avg, 1), "pass_rate": round(pass_count / len(marks) * 100, 1),
            "submissions": len(marks)
        })

    # Subject-wise quiz counts
    subject_quiz_dist = []
    for sid in subject_ids:
        sub = db.query(models.Subject).filter(models.Subject.id == sid).first()
        count = db.query(models.Quiz).filter(models.Quiz.subject_id == sid).count()
        subject_quiz_dist.append({"subject": sub.name, "count": count})

    # Attendance trend per online class
    online_classes = db.query(models.OnlineClass).filter(
        models.OnlineClass.subject_id.in_(subject_ids),
        models.OnlineClass.scheduled_time < datetime.utcnow()
    ).order_by(models.OnlineClass.scheduled_time).all()

    total_students = db.query(models.Enrollment).filter(
        models.Enrollment.classroom_id.in_(classroom_ids)).count()

    attendance_trend = []
    for oc in online_classes:
        attended = db.query(models.OnlineClassAttendance).filter(
            models.OnlineClassAttendance.online_class_id == oc.id).count()
        attendance_trend.append({
            "date": oc.scheduled_time.strftime("%b %d"),
            "subject": oc.subject.name,
            "attended": attended, "total": total_students,
            "rate": round(attended / total_students * 100, 1) if total_students else 0
        })

    return {
        "performance_trend": trend,
        "subject_quiz_distribution": subject_quiz_dist,
        "attendance_trend": attendance_trend
    }

# ─── 13. Online classes (for live class management) ───
@router.get("/{teacher_id}/online-classes")
def get_online_classes(teacher_id: int, subject_id: Optional[int] = None, db: Session = Depends(get_db)):
    _, subject_ids, _ = _get_subject_ids(db, teacher_id, subject_id)
    classes = db.query(models.OnlineClass).filter(
        models.OnlineClass.subject_id.in_(subject_ids)
    ).order_by(models.OnlineClass.scheduled_time.desc()).all()

    result = []
    for oc in classes:
        att_count = db.query(models.OnlineClassAttendance).filter(
            models.OnlineClassAttendance.online_class_id == oc.id).count()
        is_upcoming = oc.scheduled_time > datetime.utcnow()
        result.append({
            "id": oc.id, "subject": oc.subject.name, "subject_id": oc.subject_id,
            "scheduled_time": oc.scheduled_time.isoformat(),
            "duration_minutes": oc.duration_minutes,
            "attendees": att_count, "is_upcoming": is_upcoming
        })
    return result

# ─── 14. Teacher profile ───
@router.get("/{teacher_id}/profile")
def get_teacher_profile(teacher_id: int, db: Session = Depends(get_db)):
    teacher = db.query(models.Teacher).options(
        joinedload(models.Teacher.user)
    ).filter(models.Teacher.id == teacher_id).first()
    if not teacher:
        raise HTTPException(status_code=404, detail="Teacher not found")
    return {
        "id": teacher.id, "name": teacher.name, "age": teacher.age,
        "email": teacher.user.email
    }
