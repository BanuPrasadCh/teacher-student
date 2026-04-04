from datetime import datetime, timedelta
import random
import bcrypt
from .database import SessionLocal, engine, Base
from . import models

def get_password_hash(password: str) -> str:
    pwd_bytes = password.encode('utf-8')
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(pwd_bytes, salt).decode('utf-8')

def seed_database():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    if db.query(models.User).first():
        print("Database already seeded.")
        db.close()
        return

    print("Seeding database...")

    # ── 1. Users ──
    admin_user = models.User(email="admin@school.com", hashed_password=get_password_hash("admin123"), role=models.UserRole.admin)
    teacher_user1 = models.User(email="teacher1@school.com", hashed_password=get_password_hash("teacher123"), role=models.UserRole.teacher)
    teacher_user2 = models.User(email="teacher2@school.com", hashed_password=get_password_hash("teacher123"), role=models.UserRole.teacher)

    student_names = [
        "Alice Brown", "Bob Davis", "Charlie Evans", "Diana Foster",
        "Edward Garcia", "Fiona Harris", "George Irving", "Hannah Jones",
        "Isaac King", "Julia Lewis", "Kevin Miller", "Laura Nelson",
        "Michael Owen", "Nancy Parker", "Oscar Quinn"
    ]
    student_users = []
    for i, name in enumerate(student_names, 1):
        u = models.User(
            email=f"student{i}@school.com",
            hashed_password=get_password_hash("student123"),
            role=models.UserRole.student
        )
        student_users.append(u)

    db.add_all([admin_user, teacher_user1, teacher_user2] + student_users)
    db.commit()

    # ── 2. Profiles ──
    admin = models.Admin(user_id=admin_user.id, name="Super Admin")
    teacher1 = models.Teacher(user_id=teacher_user1.id, name="Mr. Smith", age=45)
    teacher2 = models.Teacher(user_id=teacher_user2.id, name="Ms. Johnson", age=38)

    students = []
    for i, (u, name) in enumerate(zip(student_users, student_names)):
        s = models.Student(user_id=u.id, name=name, age=random.randint(14, 17))
        students.append(s)

    db.add_all([admin, teacher1, teacher2] + students)
    db.commit()

    # ── 3. Academic Year ──
    year = models.AcademicYear(year="2024-2025")
    db.add(year)
    db.commit()

    # ── 4. ClassRooms ──
    class_10a = models.ClassRoom(class_no="10A", academic_year_id=year.id, class_teacher_id=teacher1.id)
    class_10b = models.ClassRoom(class_no="10B", academic_year_id=year.id, class_teacher_id=teacher2.id)
    db.add_all([class_10a, class_10b])
    db.commit()

    # ── 5. Enrollments — all 15 students into 10A ──
    enrollments = []
    for s in students:
        e = models.Enrollment(student_id=s.id, classroom_id=class_10a.id)
        enrollments.append(e)
    db.add_all(enrollments)
    db.commit()

    # ── 6. Subjects — teacher1 teaches 2 subjects in 10A ──
    math = models.Subject(name="Mathematics", classroom_id=class_10a.id, teacher_id=teacher1.id)
    physics = models.Subject(name="Physics", classroom_id=class_10a.id, teacher_id=teacher1.id)
    science = models.Subject(name="Science", classroom_id=class_10b.id, teacher_id=teacher2.id)
    db.add_all([math, physics, science])
    db.commit()

    # ── 7. Course Modules ──
    math_modules = [
        ("Algebra Fundamentals", 1), ("Linear Equations", 2), ("Quadratic Equations", 3),
        ("Trigonometry Basics", 4), ("Statistics & Probability", 5)
    ]
    physics_modules = [
        ("Mechanics", 1), ("Thermodynamics", 2), ("Waves & Sound", 3),
        ("Optics", 4), ("Electricity", 5)
    ]
    for name, idx in math_modules:
        db.add(models.CourseModule(subject_id=math.id, name=name, order_index=idx))
    for name, idx in physics_modules:
        db.add(models.CourseModule(subject_id=physics.id, name=name, order_index=idx))
    db.commit()

    # ── 8. Timetable — realistic weekly schedule ──
    timetable_entries = [
        (class_10a.id, math.id, teacher1.id, "Monday", "09:00", "10:00"),
        (class_10a.id, physics.id, teacher1.id, "Monday", "11:00", "12:00"),
        (class_10a.id, math.id, teacher1.id, "Tuesday", "10:00", "11:00"),
        (class_10a.id, physics.id, teacher1.id, "Wednesday", "09:00", "10:00"),
        (class_10a.id, math.id, teacher1.id, "Wednesday", "14:00", "15:00"),
        (class_10a.id, physics.id, teacher1.id, "Thursday", "11:00", "12:00"),
        (class_10a.id, math.id, teacher1.id, "Friday", "09:00", "10:00"),
        (class_10a.id, physics.id, teacher1.id, "Friday", "14:00", "15:00"),
    ]
    for cr, sub, t, day, start, end in timetable_entries:
        db.add(models.TimeTable(classroom_id=cr, subject_id=sub, teacher_id=t, day_of_week=day, start_time=start, end_time=end))
    db.commit()

    # ── 9. Quizzes — 3 for math, 2 for physics, with questions ──
    now = datetime.utcnow()

    math_quizzes_data = [
        ("Algebra Quiz", now - timedelta(days=14), 50.0),
        ("Linear Equations Test", now - timedelta(days=7), 60.0),
        ("Trigonometry Quiz", now + timedelta(days=3), 50.0),  # future deadline
    ]
    physics_quizzes_data = [
        ("Mechanics Quiz", now - timedelta(days=10), 50.0),
        ("Thermodynamics Test", now - timedelta(days=3), 55.0),
    ]

    math_quizzes = []
    for title, deadline, passing in math_quizzes_data:
        q = models.Quiz(subject_id=math.id, title=title, submission_deadline=deadline, passing_percentage=passing)
        math_quizzes.append(q)
    
    physics_quizzes = []
    for title, deadline, passing in physics_quizzes_data:
        q = models.Quiz(subject_id=physics.id, title=title, submission_deadline=deadline, passing_percentage=passing)
        physics_quizzes.append(q)

    db.add_all(math_quizzes + physics_quizzes)
    db.commit()

    # Quiz Questions — 4 questions each
    question_templates = [
        ("What is the value of x in 2x + 4 = 10?", "2", "3", "4", "5", 2),
        ("Simplify: 3(x + 2) - x", "2x + 6", "3x + 6", "2x + 2", "4x + 6", 1),
        ("What is the slope of y = 3x + 1?", "1", "3", "-3", "0", 2),
        ("Solve: x² = 16", "x=2", "x=4 or x=-4", "x=8", "x=4", 2),
    ]
    for quiz in math_quizzes + physics_quizzes:
        for q_str, o1, o2, o3, o4, correct in question_templates:
            db.add(models.QuizQuestion(
                quiz_id=quiz.id, question_string=q_str,
                option_1=o1, option_2=o2, option_3=o3, option_4=o4,
                correct_option=correct
            ))
    db.commit()

    # ── 10. Quiz Marks — varied performance per student ──
    performance_profiles = [
        # (mean_pct, std) — simulates different student abilities
        (95, 5), (88, 8), (82, 10), (75, 12), (70, 15),
        (65, 10), (60, 12), (55, 15), (50, 18), (45, 20),
        (40, 15), (78, 10), (85, 8), (72, 12), (30, 20),
    ]

    for quiz in math_quizzes[:2] + physics_quizzes[:1]:  # only past quizzes have marks
        total_q = 4
        for enrollment, (mean_pct, std) in zip(enrollments, performance_profiles):
            score_pct = max(0, min(100, random.gauss(mean_pct, std)))
            marks = round(score_pct / 100 * total_q)
            marks = max(0, min(total_q, marks))
            answers = {f"q{i+1}": random.randint(1, 4) for i in range(total_q)}
            db.add(models.QuizMark(
                quiz_id=quiz.id, enrollment_id=enrollment.id,
                marks_obtained=marks, student_answers=answers,
                submitted_at=quiz.submission_deadline - timedelta(hours=random.randint(1, 48))
            ))
    db.commit()

    # ── 11. Online Classes — past and upcoming ──
    online_classes_data = [
        (math.id, now - timedelta(days=5), 60),
        (math.id, now - timedelta(days=2), 45),
        (physics.id, now - timedelta(days=4), 60),
        (physics.id, now - timedelta(days=1), 50),
        (math.id, now + timedelta(hours=2), 60),      # upcoming
        (physics.id, now + timedelta(days=1), 60),     # tomorrow
    ]
    online_classes = []
    for sub_id, sched, dur in online_classes_data:
        oc = models.OnlineClass(subject_id=sub_id, scheduled_time=sched, duration_minutes=dur)
        online_classes.append(oc)
    db.add_all(online_classes)
    db.commit()

    # Attendance for past online classes — some students miss classes
    for oc in online_classes[:4]:  # past classes only
        attending_count = random.randint(8, 15)
        attending = random.sample(enrollments, attending_count)
        for enrollment in attending:
            db.add(models.OnlineClassAttendance(
                online_class_id=oc.id, enrollment_id=enrollment.id,
                joined_at=oc.scheduled_time + timedelta(minutes=random.randint(0, 10))
            ))
    db.commit()

    # ── 12. Messages — conversation in math subject ──
    math_messages = [
        (teacher_user1.id, "Welcome to Mathematics! Please complete the Algebra quiz by Friday.", now - timedelta(days=10)),
        (student_users[0].id, "Thank you sir! Is there any reference material for Chapter 2?", now - timedelta(days=10, hours=-1)),
        (teacher_user1.id, "Yes, check the course modules section. I've uploaded notes for Linear Equations.", now - timedelta(days=10, hours=-2)),
        (student_users[2].id, "Sir, I'm having trouble with quadratic equations. Can we have an extra session?", now - timedelta(days=7)),
        (teacher_user1.id, "Sure Charlie, I'll schedule an extra class on Thursday.", now - timedelta(days=7, hours=-1)),
        (student_users[4].id, "When is the next quiz?", now - timedelta(days=5)),
        (teacher_user1.id, "The Trigonometry Quiz is due next week. Start preparing!", now - timedelta(days=5, hours=-1)),
        (student_users[1].id, "Got it, thanks sir!", now - timedelta(days=5, hours=-2)),
        (student_users[6].id, "Can we get the solutions for the Algebra Quiz?", now - timedelta(days=3)),
        (teacher_user1.id, "I'll post them after everyone submits. Keep working on your revisions.", now - timedelta(days=3, hours=-1)),
    ]
    physics_messages = [
        (teacher_user1.id, "Welcome to Physics! Our first topic is Mechanics.", now - timedelta(days=9)),
        (student_users[3].id, "Looking forward to the practicals!", now - timedelta(days=9, hours=-1)),
        (student_users[7].id, "Sir, will we cover projectile motion this week?", now - timedelta(days=6)),
        (teacher_user1.id, "Yes Hannah, it's part of our Mechanics module.", now - timedelta(days=6, hours=-1)),
    ]

    for sender_id, content, ts in math_messages:
        db.add(models.Message(subject_id=math.id, sender_id=sender_id, content=content, timestamp=ts))
    for sender_id, content, ts in physics_messages:
        db.add(models.Message(subject_id=physics.id, sender_id=sender_id, content=content, timestamp=ts))
    db.commit()

    # ── 13. Badges — Student achievements ──
    badge_templates = [
        {"name": "Quiz Master", "description": "Scored 100% on a quiz", "icon_name": "Trophy"},
        {"name": "Perfect Attendance", "description": "Attended all online classes this month", "icon_name": "CalendarCheck"},
        {"name": "Math Whiz", "description": "Top performer in Mathematics", "icon_name": "BrainCircuit"},
        {"name": "Early Bird", "description": "Submitted an assignment before the deadline", "icon_name": "Clock"},
        {"name": "Team Player", "description": "Helped peers in the discussion forum", "icon_name": "Users"}
    ]
    
    badges_added = 0
    # Assign some random badges to students 0 to 5
    for enrollment in enrollments[:6]:
        b_count = random.randint(1, 3)
        chosen_badges = random.sample(badge_templates, b_count)
        for b in chosen_badges:
            db.add(models.Badge(
                enrollment_id=enrollment.id, 
                name=b["name"], 
                description=b["description"], 
                icon_name=b["icon_name"],
                earned_at=now - timedelta(days=random.randint(1, 14))
            ))
            badges_added += 1
    db.commit()

    # ── 14. Module Completions ──
    # Assign module completions dynamically
    all_modules = db.query(models.CourseModule).all()
    completions_added = 0
    for enrollment in enrollments:
        student_id = enrollment.student_id
        for module in all_modules:
            # Pseudo-random completion probability
            if (student_id * module.id) % 100 < 60:  # 60% completion rate essentially
                db.add(models.StudentModuleCompletion(
                    enrollment_id=enrollment.id,
                    module_id=module.id,
                    completed_at=now - timedelta(days=random.randint(1, 10))
                ))
                completions_added += 1
    db.commit()

    print("Database seeding completed successfully!")
    print(f"  - {len(student_names)} students enrolled in Class 10A")
    print(f"  - 2 subjects for Teacher 1 (Math + Physics)")
    print(f"  - {len(math_quizzes) + len(physics_quizzes)} quizzes with questions & marks")
    print(f"  - {len(online_classes)} online classes with attendance")
    print(f"  - {len(math_messages) + len(physics_messages)} messages")
    print(f"  - {badges_added} badges awarded to top students")
    print(f"  - {completions_added} module completions recorded")
    db.close()

if __name__ == "__main__":
    seed_database()
