# FocusFlow – Smart Pomodoro Timer (Full-Stack)

A complete full-stack productivity application with authentication, smart task management, and real-time productivity tracking.

## Tech Stack

**Backend:**
- Node.js + Express
- SQLite (file-based database)
- bcryptjs (password hashing)
- jsonwebtoken (JWT auth)
- CORS enabled

**Frontend:**
- React 18
- React Router DOM
- Tailwind CSS
- Axios
- Recharts (weekly activity chart)
- Lucide React (icons)

## Project Structure

```
focusflow/
├── backend/
│   ├── package.json
│   └── server.js          # Main Express server + SQLite
├── frontend/
│   ├── package.json
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   ├── public/
│   │   └── index.html
│   └── src/
│       ├── index.js
│       ├── index.css
│       ├── App.js
│       ├── api.js
│       ├── context/
│       │   └── AuthContext.js
│       ├── components/
│       │   ├── Navbar.js
│       │   ├── Timer.js
│       │   ├── TaskList.js
│       │   ├── ProductivityInsight.js
│       │   └── StatsChart.js
│       └── pages/
│           ├── Login.js
│           └── Dashboard.js
```

## Features

### Authentication
- User registration with username, email, password
- JWT-based login/logout
- Protected routes
- Password hashing with bcrypt

### Pomodoro Timer
- 25-minute focus sessions
- 5-minute breaks
- Auto-switch between modes
- Circular progress visualization
- Start / Pause / Reset controls

### Smart Task Management
- Add tasks with difficulty flag
- AI-powered session suggestions based on:
  - Task name length (short=1, medium=2, long=3-4 sessions)
  - Difficulty flag (+1 session for hard tasks)
- Select active task
- Mark tasks complete
- Delete tasks
- All persisted per-user in database

### Productivity Tracking
- Sessions logged per user per day
- Weekly activity bar chart
- Productivity score (0-100)
- Level system: Beginner → Regular → Pro → Expert
- Total focus hours tracked
- Daily goal progress bar
- Dynamic motivational messages

### Data Persistence
- SQLite database (focusflow.db)
- All tasks, sessions, and stats stored server-side
- Daily stats auto-calculated
- New day = fresh session counter

## Setup & Run

### 1. Backend
```bash
cd backend
npm install
npm start
# Server runs on http://localhost:3001
```

### 2. Frontend
```bash
cd frontend
npm install
npm start
# App runs on http://localhost:3000
```

### 3. Build for Production
```bash
cd frontend
npm run build
# Backend serves static files from ../frontend/build automatically
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/register | Create new account |
| POST | /api/auth/login | Login |
| GET | /api/auth/me | Get current user |
| GET | /api/tasks | Get all tasks |
| POST | /api/tasks | Create task |
| PUT | /api/tasks/:id | Update task |
| DELETE | /api/tasks/:id | Delete task |
| POST | /api/tasks/:id/activate | Set active task |
| POST | /api/sessions | Log completed session |
| GET | /api/sessions | Get session history |
| GET | /api/stats/today | Get today's stats |
| GET | /api/stats/weekly | Get weekly stats |
| GET | /api/stats/score | Get productivity score |

## Smart Feature: Session Suggestions

The app analyzes each task and suggests optimal Pomodoro sessions:

```javascript
function suggestSessions(taskName, isHard) {
  let base = 1;
  if (taskName.length > 40) base = 4;
  else if (taskName.length > 25) base = 3;
  else if (taskName.length > 12) base = 2;
  if (isHard) base += 1;
  return Math.min(base, 6);
}
```

Example: "Write comprehensive research paper on machine learning" → 4 sessions (long) + 1 (if hard) = 5 sessions

## Environment Variables

```bash
# backend/.env (optional)
PORT=3001
JWT_SECRET=your-secret-key
```

## Database Schema

- **users**: id, username, email, password, created_at
- **tasks**: id, user_id, name, is_hard, suggested_sessions, completed, active, created_at
- **sessions**: id, user_id, task_id, mode, duration, completed_at
- **daily_stats**: id, user_id, date, sessions_count, tasks_completed, total_focus_minutes
