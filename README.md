# Mini CRM with AI Assistant

A full-stack MERN (MongoDB, Express, React, Node.js) Mini CRM with an integrated Google Gemini AI assistant, designed for single-service deployment on Render.

## Features

- **Authentication:** Sign up, log in, log out with `bcryptjs` password hashing and stateless JWT (`Authorization: Bearer <token>`). Every record is scoped to `userId` so users only see their own data.
- **Contacts Management:** Create, read, update, delete, and search contacts by name, email, company, or job title. Deleting a contact cascades cleanup to its deals, notes, and reminders.
- **Deal Pipeline (Kanban):** Manage deals across `Lead`, `Contacted`, `Negotiation`, `Won`, and `Lost` stages using drag-and-drop or stage dropdowns, with per-stage totals.
- **Contact Notes:** Timestamped notes per contact.
- **Follow-up Reminders:** Create reminders with due dates, toggle completion, and filter by **Overdue**, **Upcoming**, **Completed**, or **All** (with overdue count badges and alert banner).
- **AI Assistant (Google Gemini):**
  - **Summarize Notes:** Generates a concise bullet summary and recommended next step from a contact's notes.
  - **Draft Follow-up Email:** Generates a tailored `{ subject, body }` draft using the contact's profile, notes, deals, and optional goal/tone, with copy-to-clipboard and `mailto:` support.
- **Validation & Error Handling:** Client-side and server-side validation, loading states, clear error banners, and graceful error responses when `GEMINI_API_KEY` is missing or upstream rate limits occur.

## Tech Stack

- **Frontend:** React 19, Vite 8, React Router 7, Tailwind CSS v4
- **Backend:** Node.js, Express 5, Mongoose 9
- **Database:** MongoDB Atlas
- **Auth:** JWT (`jsonwebtoken`) + `bcryptjs`
- **AI:** `@google/genai` (default `gemini-2.5-flash`)
- **Testing:** `node:test` + `supertest`

## Architecture

```text
emergent/
├── client/                  # React + Vite + Tailwind CSS SPA
│   └── src/
│       ├── api/             # Fetch wrapper + domain API clients
│       ├── components/      # Shared UI components (Layout, ProtectedRoute, Modals)
│       ├── context/         # AuthContext (JWT session hydration)
│       └── pages/           # Login, Signup, Contacts, ContactDetail, Pipeline, Reminders
├── server/                  # Express + Mongoose API
│   ├── config/db.js         # MongoDB Atlas connection
│   ├── controllers/         # Route handlers
│   ├── middleware/          # JWT auth guard + central error handler
│   ├── models/              # User, Contact, Deal, Note, Reminder schemas
│   ├── routes/              # REST endpoints (/api/auth, contacts, deals, notes, reminders, ai)
│   ├── services/            # Gemini AI wrapper (@google/genai)
│   └── tests/               # Automated API test suite
├── .env.example
└── package.json             # Root build & start scripts for Render
```

- **Development:** Vite runs on `http://localhost:5173` and proxies `/api/*` to Express on `http://localhost:5000`.
- **Production:** Express serves `/api/*` routes first, returns JSON `404` for unknown `/api/*` paths, and serves `client/dist` statically with an SPA fallback to `index.html`.

## Local Setup

1. **Install dependencies:**
   ```bash
   npm run build
   ```
   *(Or install separately inside `server/` and `client/` with `npm install`.)*

2. **Configure environment variables:**
   Copy `.env.example` to `server/.env` and fill in your real values:
   - `PORT=5000`
   - `MONGODB_URI` — MongoDB Atlas connection string
   - `JWT_SECRET` — long random string for signing JWTs
   - `JWT_EXPIRES_IN=7d`
   - `GEMINI_API_KEY` — API key from Google AI Studio
   - `GEMINI_MODEL=gemini-2.5-flash`
   - `NODE_ENV=development`

3. **Run in development (two terminals):**
   ```bash
   # Terminal 1 (API server)
   cd server && npm run dev

   # Terminal 2 (React client)
   cd client && npm run dev
   ```

4. **Run automated tests:**
   ```bash
   npm test
   ```
   Tests automatically target an isolated `mini_crm_test` database so development data is untouched.

## Deployment (Single Render Web Service)

1. Push the repository to GitHub (`main` branch).
2. In Render, click **New → Web Service** and connect your GitHub repository.
3. Configure:
   - **Runtime:** Node
   - **Build Command:** `npm run build`
   - **Start Command:** `npm start`
4. Add Environment Variables in Render:
   - `NODE_ENV=production`
   - `MONGODB_URI=<your Atlas URI>`
   - `JWT_SECRET=<strong random secret>`
   - `JWT_EXPIRES_IN=7d`
   - `GEMINI_API_KEY=<your Gemini API key>`
   - `GEMINI_MODEL=gemini-2.5-flash`
5. Ensure MongoDB Atlas **Network Access** allows `0.0.0.0/0` so Render can connect.

## Known Limitations

- **Free-tier cold starts:** Render's free web service spins down after inactivity; the first request after idle may take ~30–50 seconds.
- **Stateless JWT logout:** Logging out removes the token from browser `localStorage`; there is no server-side token blocklist.
- **Gemini free-tier quotas:** Requests are subject to Google AI Studio free-tier rate limits and model availability (surfaced clearly in the UI if hit).
