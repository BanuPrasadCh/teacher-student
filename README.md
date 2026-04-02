# Teacher and Student Dashboard

Database-backed school management platform using FastAPI, PostgreSQL, Vite, React, and Tailwind.

## Backend stack

- FastAPI
- SQLAlchemy 2.0
- PostgreSQL via Neon
- Uvicorn

## Frontend stack

- Vite
- React
- TypeScript
- Tailwind CSS

## Implemented database schema

- `academic_years`
- `user_roles`
- `students`
- `teachers`
- `admins`
- `classrooms`
- `class_teachers`
- `class_students`
- `subjects`
- `quizzes`
- `quiz_marks`
- `online_classes`
- `online_class_attendance`
- `course_chapters`
- `student_chapter_progress`
- `achievements`
- `student_achievements`
- `learning_paths`
- `learning_path_steps`
- `notifications`
- `live_chat_messages`

## Notes on the schema

- `classrooms` uses a generated `id` plus a unique constraint on `(class_no, section, academic_year)`.
- `class_students` and `class_teachers` have their own IDs so attendance and quiz attempts stay easy to reference.
- Passwords are stored as `hashed_password`.
- Login is role-aware. The bearer token carries the resolved role, and the frontend redirects to the matching dashboard after sign-in.
- Dashboard responses are assembled from database queries and seeded relational data, not fixed mock payloads.

## Seeded logins

- Student: `banu@student.school.edu` / `Student@123`
- Teacher: `priya.raman@school.edu` / `Teacher@123`
- Admin: `admin@school.edu` / `Admin@123`

## Run the backend

1. Create and activate a virtual environment.
2. Install dependencies:

```bash
pip install -r backend/requirements.txt
```

3. Copy `.env.example` to `.env` and add your Neon connection string.
4. Start the API from the project root:

```bash
uvicorn backend.app.main:app --reload
```

If you want to use the included backend virtual environment on Windows:

```powershell
backend\.venv\Scripts\python -m uvicorn backend.app.main:app --reload
```

The API exposes:

- `GET /`
- `GET /health`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `GET /api/student/overview`
- `GET /api/student/search`
- `GET /api/teacher/overview`
- `GET /api/teacher/search`
- `POST /api/teacher/quizzes`
- `POST /api/teacher/live-classes/{online_class_id}/start`

## Run the frontend

1. Install dependencies:

```bash
cd frontend
npm install
```

2. Copy `frontend/.env.example` to `frontend/.env` if needed.
3. Start the frontend:

```bash
npm run dev
```

The frontend runs on `http://localhost:5173` and uses the login token for all protected API requests.
