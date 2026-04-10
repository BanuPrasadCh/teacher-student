import enum
from datetime import datetime
from sqlalchemy import Column, Integer, String, Boolean, ForeignKey, DateTime, Enum, Float, JSON
from sqlalchemy.orm import relationship
from .database import Base

class UserRole(enum.Enum):
    admin = "admin"
    teacher = "teacher"
    student = "student"

class NotificationType(enum.Enum):
    achievement = "achievement"
    course = "course"
    alert = "alert"

class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    role = Column(Enum(UserRole), nullable=False)
    
    admin_profile = relationship("Admin", back_populates="user", uselist=False)
    teacher_profile = relationship("Teacher", back_populates="user", uselist=False)
    student_profile = relationship("Student", back_populates="user", uselist=False)
    messages = relationship("Message", back_populates="sender")
    notifications = relationship("Notification", back_populates="user")

class Admin(Base):
    __tablename__ = "admins"
    
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False)
    name = Column(String, nullable=False)
    
    user = relationship("User", back_populates="admin_profile")

class Teacher(Base):
    __tablename__ = "teachers"
    
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False)
    name = Column(String, nullable=False)
    age = Column(Integer)
    
    user = relationship("User", back_populates="teacher_profile")
    classrooms_managed = relationship("ClassRoom", back_populates="class_teacher")
    subjects = relationship("Subject", back_populates="teacher")
    time_tables = relationship("TimeTable", back_populates="teacher")

class Student(Base):
    __tablename__ = "students"
    
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False)
    name = Column(String, nullable=False)
    age = Column(Integer)
    
    user = relationship("User", back_populates="student_profile")
    enrollments = relationship("Enrollment", back_populates="student")

class AcademicYear(Base):
    __tablename__ = "academic_years"
    
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    year = Column(String, unique=True, nullable=False) # e.g. "2023-2024"
    
    classrooms = relationship("ClassRoom", back_populates="academic_year")

class ClassRoom(Base):
    __tablename__ = "classrooms"
    
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    class_no = Column(String, nullable=False) # e.g. "10A"
    academic_year_id = Column(Integer, ForeignKey("academic_years.id"), nullable=False)
    class_teacher_id = Column(Integer, ForeignKey("teachers.id"))
    
    academic_year = relationship("AcademicYear", back_populates="classrooms")
    class_teacher = relationship("Teacher", back_populates="classrooms_managed")
    enrollments = relationship("Enrollment", back_populates="classroom")
    subjects = relationship("Subject", back_populates="classroom")
    time_tables = relationship("TimeTable", back_populates="classroom")

class Enrollment(Base):
    """Represents a student enrolled in a specific class for an academic year."""
    __tablename__ = "enrollments"
    
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    student_id = Column(Integer, ForeignKey("students.id"), nullable=False)
    classroom_id = Column(Integer, ForeignKey("classrooms.id"), nullable=False)
    
    student = relationship("Student", back_populates="enrollments")
    classroom = relationship("ClassRoom", back_populates="enrollments")
    quiz_marks = relationship("QuizMark", back_populates="enrollment")
    online_class_attendance = relationship("OnlineClassAttendance", back_populates="enrollment")
    badges = relationship("Badge", back_populates="enrollment")
    module_completions = relationship("StudentModuleCompletion", back_populates="enrollment")

class Subject(Base):
    __tablename__ = "subjects"
    
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    name = Column(String, nullable=False)
    classroom_id = Column(Integer, ForeignKey("classrooms.id"), nullable=False)
    teacher_id = Column(Integer, ForeignKey("teachers.id"), nullable=False)
    
    classroom = relationship("ClassRoom", back_populates="subjects")
    teacher = relationship("Teacher", back_populates="subjects")
    quizzes = relationship("Quiz", back_populates="subject")
    online_classes = relationship("OnlineClass", back_populates="subject")
    modules = relationship("CourseModule", back_populates="subject")
    messages = relationship("Message", back_populates="subject")
    time_tables = relationship("TimeTable", back_populates="subject")

class Quiz(Base):
    __tablename__ = "quizzes"
    
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    subject_id = Column(Integer, ForeignKey("subjects.id"), nullable=False)
    title = Column(String, nullable=False, default="Untitled Quiz")
    submission_deadline = Column(DateTime)
    created_at = Column(DateTime, default=datetime.utcnow)
    passing_percentage = Column(Float, default=50.0)
    
    subject = relationship("Subject", back_populates="quizzes")
    questions = relationship("QuizQuestion", back_populates="quiz")
    marks = relationship("QuizMark", back_populates="quiz")

class QuizQuestion(Base):
    __tablename__ = "quiz_questions"
    
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    quiz_id = Column(Integer, ForeignKey("quizzes.id"), nullable=False)
    question_string = Column(String, nullable=False)
    option_1 = Column(String, nullable=False)
    option_2 = Column(String, nullable=False)
    option_3 = Column(String, nullable=False)
    option_4 = Column(String, nullable=False)
    correct_option = Column(Integer, nullable=False) # 1, 2, 3, or 4
    
    quiz = relationship("Quiz", back_populates="questions")

class QuizMark(Base):
    __tablename__ = "quiz_marks"
    
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    quiz_id = Column(Integer, ForeignKey("quizzes.id"), nullable=False)
    enrollment_id = Column(Integer, ForeignKey("enrollments.id"), nullable=False)
    marks_obtained = Column(Integer)
    student_answers = Column(JSON)
    submitted_at = Column(DateTime, default=datetime.utcnow)
    
    quiz = relationship("Quiz", back_populates="marks")
    enrollment = relationship("Enrollment", back_populates="quiz_marks")

class OnlineClass(Base):
    __tablename__ = "online_classes"
    
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    subject_id = Column(Integer, ForeignKey("subjects.id"), nullable=False)
    scheduled_time = Column(DateTime, nullable=False)
    duration_minutes = Column(Integer, nullable=False)
    meeting_id = Column(String, nullable=True, unique=True, index=True)  # WebRTC room UUID
    is_live = Column(Boolean, default=False, nullable=True)  # Currently broadcasting
    
    subject = relationship("Subject", back_populates="online_classes")
    attendances = relationship("OnlineClassAttendance", back_populates="online_class")

class OnlineClassAttendance(Base):
    __tablename__ = "online_class_attendance"
    
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    online_class_id = Column(Integer, ForeignKey("online_classes.id"), nullable=False)
    enrollment_id = Column(Integer, ForeignKey("enrollments.id"), nullable=False)
    joined_at = Column(DateTime, default=datetime.utcnow)
    
    online_class = relationship("OnlineClass", back_populates="attendances")
    enrollment = relationship("Enrollment", back_populates="online_class_attendance")

class TimeTable(Base):
    __tablename__ = "time_tables"
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    classroom_id = Column(Integer, ForeignKey("classrooms.id"), nullable=False)
    subject_id = Column(Integer, ForeignKey("subjects.id"), nullable=False)
    teacher_id = Column(Integer, ForeignKey("teachers.id"), nullable=False)
    day_of_week = Column(String, nullable=False) # e.g., "Monday"
    start_time = Column(String, nullable=False) # Store as HH:MM
    end_time = Column(String, nullable=False)
    
    classroom = relationship("ClassRoom", back_populates="time_tables")
    subject = relationship("Subject", back_populates="time_tables")
    teacher = relationship("Teacher", back_populates="time_tables")

class CourseModule(Base):
    __tablename__ = "course_modules"
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    subject_id = Column(Integer, ForeignKey("subjects.id"), nullable=False)
    name = Column(String, nullable=False)
    order_index = Column(Integer, default=0)
    
    subject = relationship("Subject", back_populates="modules")
    student_completions = relationship("StudentModuleCompletion", back_populates="module")

class Message(Base):
    __tablename__ = "messages"
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    subject_id = Column(Integer, ForeignKey("subjects.id"), nullable=False)
    sender_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    content = Column(String, nullable=False)
    timestamp = Column(DateTime, default=datetime.utcnow)
    
    subject = relationship("Subject", back_populates="messages")
    sender = relationship("User", back_populates="messages")

class Badge(Base):
    __tablename__ = "badges"
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    enrollment_id = Column(Integer, ForeignKey("enrollments.id"), nullable=False)
    name = Column(String, nullable=False)
    description = Column(String)
    icon_name = Column(String, default="Award")
    earned_at = Column(DateTime, default=datetime.utcnow)
    
    enrollment = relationship("Enrollment", back_populates="badges")

class StudentModuleCompletion(Base):
    __tablename__ = "student_module_completions"
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    enrollment_id = Column(Integer, ForeignKey("enrollments.id"), nullable=False)
    module_id = Column(Integer, ForeignKey("course_modules.id"), nullable=False)
    completed_at = Column(DateTime, default=datetime.utcnow)
    
    enrollment = relationship("Enrollment", back_populates="module_completions")
    module = relationship("CourseModule", back_populates="student_completions")

class Notification(Base):
    __tablename__ = "notifications"
    
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    type = Column(Enum(NotificationType), nullable=False)
    title = Column(String, nullable=False)
    message = Column(String, nullable=False)
    read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    user = relationship("User", back_populates="notifications")
