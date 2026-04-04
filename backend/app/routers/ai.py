from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload
from pydantic import BaseModel
import os
from groq import Groq

from ..database import get_db
from .. import models
from ..auth import get_current_user

router = APIRouter(prefix="/api/ai", tags=["ai"])

def get_groq_client():
    key = os.getenv("GROQ_API_KEY")
    if not key:
        raise HTTPException(status_code=503, detail="AI service not configured. Please set GROQ_API_KEY in backend/.env")
    return Groq(api_key=key)


class LearningPathRequest(BaseModel):
    module_id: int
    student_id: int


@router.post("/learning-path")
def generate_learning_path(
    req: LearningPathRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    # ── Load module + subject + student context ──
    module = db.query(models.CourseModule).options(
        joinedload(models.CourseModule.subject)
        .joinedload(models.Subject.classroom)
    ).filter(models.CourseModule.id == req.module_id).first()

    if not module:
        raise HTTPException(status_code=404, detail="Module not found")

    student = db.query(models.Student).filter(
        models.Student.id == req.student_id
    ).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    subject_name = module.subject.name
    class_no = module.subject.classroom.class_no if module.subject.classroom else "Unknown"
    module_name = module.name

    # ── Fetch all modules in this subject to give ordering context ──
    all_mods = db.query(models.CourseModule).filter(
        models.CourseModule.subject_id == module.subject_id
    ).order_by(models.CourseModule.order_index).all()

    module_list = "\n".join([f"  {i+1}. {m.name}" for i, m in enumerate(all_mods)])

    # ── Completion status ──
    enrollments = db.query(models.Enrollment).filter(
        models.Enrollment.student_id == req.student_id
    ).all()
    enrollment_ids = [e.id for e in enrollments]

    completions = db.query(models.StudentModuleCompletion).filter(
        models.StudentModuleCompletion.enrollment_id.in_(enrollment_ids)
    ).all()
    completed_ids = {c.module_id for c in completions}

    completed_count = sum(1 for m in all_mods if m.id in completed_ids)
    total_count = len(all_mods)
    is_completed = req.module_id in completed_ids

    # ── Build prompt ──
    prompt = f"""You are an expert educational curriculum designer and learning coach.

A student named **{student.name}** is studying **{subject_name}** in class **{class_no}** at a school.

**Curriculum Overview ({total_count} modules total, {completed_count} completed):**
{module_list}

**Target Module:** "{module_name}" ({"✅ Already completed" if is_completed else "🔄 In progress / not yet completed"})

Your task is to generate a **detailed, actionable learning roadmap** specifically for this module. Structure your response as follows:

## 📚 Module Overview
A 2-3 sentence explanation of what this module covers and why it is important for a class {class_no} student.

## 🎯 Learning Objectives
List 4–6 specific, measurable learning objectives using action verbs (e.g., "Understand", "Apply", "Analyse").

## 🗺️ Step-by-Step Learning Path
Break the module into 5–7 concrete learning steps. For each step:
- **Step title**
- Brief description (2-3 sentences)
- Estimated time (e.g., 45 minutes)

## 🌐 Curated Resources
Provide exactly 6 high-quality, real external resources. For EACH resource include:
- **Title**: The EXACT official title of the resource
- **URL**: A real, working URL (use Khan Academy, Wikipedia, YouTube, Brilliant.org, MIT OpenCourseWare, W3Schools, Coursera, etc.)
- **Type**: [Video / Article / Interactive / Course]
- **Why**: One sentence explaining why this resource is ideal for this module

## ✅ Self-Check Questions
5 questions the student can use to test their understanding after completing this module.

## 💡 Pro Tips
2-3 practical study strategies specific to mastering this module's content.

Be specific to the module topic "{module_name}" and appropriate for a class {class_no} level student. Use real URLs and resource names — do NOT make up fictional websites."""

    # ── Call Groq ──
    client = get_groq_client()
    try:
        response = client.chat.completions.create(
            model="meta-llama/llama-4-scout-17b-16e-instruct",
            messages=[
                {
                    "role": "system",
                    "content": "You are an expert educational coach. Generate clear, markdown-formatted learning roadmaps with real external resources."
                },
                {"role": "user", "content": prompt}
            ],
            temperature=0.65,
            max_tokens=2048,
        )
        content = response.choices[0].message.content
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI generation failed: {str(e)}")

    return {
        "module_name": module_name,
        "subject_name": subject_name,
        "class_no": class_no,
        "content": content,
    }
