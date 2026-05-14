# RecoverX

RecoverX is a full-stack rehab and personal training web application. It provides structured, phase-based injury recovery programs for 6 common injuries (ACL, knee replacement, shoulder surgery, spinal surgery, ankle sprain, and rotator cuff), along with a personal trainer mode covering 9 muscle groups with video-guided exercise tutorials, set/rep logging, and a built-in rest timer.

The app is designed to replace paper physiotherapy printouts and generic fitness apps with a single, focused tool. Every exercise includes step-by-step instructions, muscle group targeting, and difficulty ratings. Progress is tracked per session and stored locally in a SQLite database.

## Installation

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment**
   ```bash
   cp .env.example .env
   # Edit .env with your Gmail credentials (optional — app works without email)
   ```

3. **Run the app**
   ```bash
   # Development (auto-restart on changes)
   npm run dev

   # Production
   npm start
   ```

4. **Open in browser**
   ```
   http://localhost:3000
   ```

The SQLite database (`recoverx.db`) is created and seeded automatically on first run. No migrations needed.

## API Routes

| Method | Route | Description |
|--------|-------|-------------|
| GET | `/health` | Health check — returns `{ status: "ok", timestamp }` |
| GET | `/api/injuries` | All 6 injury programs |
| GET | `/api/injuries/:id` | Single injury with phases and exercises |
| GET | `/api/exercises` | All trainer exercises grouped by body part |
| GET | `/api/exercises?bodypart=legs` | Exercises filtered by body part |
| GET | `/api/exercises/:id` | Single exercise detail |
| POST | `/api/progress` | Log a completed session |
| GET | `/api/progress` | All progress logs |
| POST | `/api/contact` | Submit a contact form message |

### POST /api/progress body
```json
{
  "session_type": "rehab",
  "injury_id": "acl",
  "body_parts": ["legs", "core"],
  "exercises_completed": 5,
  "pain_score": 3,
  "notes": "Optional notes"
}
```

### POST /api/contact body
```json
{
  "name": "Jane Smith",
  "email": "jane@example.com",
  "subject": "Question",
  "message": "Hello..."
}
```

## Adding New Injuries or Exercises

Edit the seed data inside the `seedData()` function in [`backend/database.js`](backend/database.js), then delete `recoverx.db` to trigger a reseed on next startup:

```bash
rm recoverx.db
npm start
```

Injury IDs must be unique lowercase strings. Body parts for trainer exercises must match one of: `chest`, `back`, `legs`, `shoulders`, `arms`, `core`, `glutes`, `calves`, `warmup`.

## Tech Stack

- **Backend:** Node.js + Express
- **Database:** SQLite via `node:sqlite` (Node.js built-in, no native compilation required)
- **Frontend:** Plain HTML + CSS + Vanilla JavaScript (no framework, no bundler)
- **Email:** Nodemailer with Gmail SMTP
- **Security:** Helmet (headers), express-rate-limit (contact form), CORS

## Gmail Setup (Optional)

To enable contact form email notifications:
1. Enable 2-factor authentication on your Google account
2. Go to Google Account → Security → App Passwords
3. Create an app password for "Mail"
4. Set `EMAIL_USER` and `EMAIL_PASS` in your `.env` file

If credentials are not provided, contact form submissions are saved to the database but no email is sent.

## Roadmap

- User accounts with persistent profiles and progress history
- Video hosting for exercise tutorial videos (video_url field is already in the schema)
- Mobile app (React Native or PWA)
- Physiotherapist dashboard for monitoring patient recovery
- Pain score charting and recovery trend graphs
- Diet and nutrition guidance per injury phase
- Wearable device integration for automatic session logging
