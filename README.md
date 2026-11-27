# PitchPilot — Full-Stack Cold Outreach Platform

A multi-user SaaS outreach automation platform with a **React + Vite** dashboard, **Express + Prisma (PostgreSQL)** backend, and **Manifest V3 Chrome Extension** for capturing business/recruiter emails, generating personalized/templated drafts, reviewing them in an outbox, and sending sequentially via the Gmail API with anti-spam delays and warmup schedules.

---

## Tech Stack

- **Frontend**: React 19 (Vite) + TypeScript + Tailwind CSS v4 + Clerk Auth + React Router + GSAP
- **Backend**: Node.js + Express + TypeScript + Prisma ORM (PostgreSQL) + Clerk Express SDK
- **AI Drafting**: xAI Grok API (via OpenAI-compatible SDK, with local template fallback)
- **Email Delivery**: Google Gmail API via OAuth 2.0 (AES-256-CBC encrypted tokens)
- **Billing**: Razorpay (with built-in dev mock checkout when Razorpay keys are unset)
- **Chrome Extension**: Manifest V3 (React + Vite popup + esbuild background/content scripts)

---

## Project Structure

```text
├── backend/       # Express API, Prisma PostgreSQL schema, Gmail OAuth, SendingEngine
├── frontend/      # React dashboard, Clerk auth, Razorpay billing, outbox & settings UI
├── extension/     # MV3 Chrome Extension for extracting & syncing contacts
└── .github/       # CI/CD deploy & keep-alive workflows
```

---

## Local Setup Guide

### 1. Configure Environment Variables

#### Backend (`backend/.env`)
Copy [backend/.env.template](file:///c:/Users/Gagan/OneDrive/Desktop/Outreach-AI-main/backend/.env.template) to `backend/.env` and fill in your credentials:
- `DATABASE_URL`: Your PostgreSQL (e.g., Neon) connection string
- `ENCRYPTION_KEY` & `JWT_SECRET`: Generate fresh 64-char hex secrets with:
  ```bash
  node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
  ```
- `CLERK_PUBLISHABLE_KEY_TEST` & `CLERK_SECRET_KEY_TEST` (and `_LIVE` keys for production)
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI` (enable Gmail API in Google Cloud Console and add `http://localhost:5000/api/auth/google/callback` as an authorized redirect URI)
- `ADMIN_EMAILS`: Comma-separated list of your admin email addresses
- Optional: `GROK_API_KEY`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `SUPER_ADMIN_USERNAME`, `SUPER_ADMIN_PASSWORD`

#### Frontend (`frontend/.env`)
Copy [frontend/.env.template](file:///c:/Users/Gagan/OneDrive/Desktop/Outreach-AI-main/frontend/.env.template) to `frontend/.env` and set:
- `VITE_CLERK_PUBLISHABLE_KEY` (your Clerk publishable key)
- `VITE_APP_NAME`, `VITE_APP_URL`, `VITE_SUPPORT_EMAIL`
- `VITE_API_URL` (leave blank locally to use Vite's `/api` proxy, or set your deployed backend origin in production)

#### Chrome Extension (`extension/.env`)
Copy [extension/.env.template](file:///c:/Users/Gagan/OneDrive/Desktop/Outreach-AI-main/extension/.env.template) to `extension/.env` and set `VITE_APP_URL` and `VITE_API_URL`.

---

### 2. Install & Initialize Database

```bash
# Backend
cd backend
npm install
npx prisma generate
npx prisma db push

# Frontend
cd ../frontend
npm install

# Chrome Extension
cd ../extension
npm install
npm run build
```

---

### 3. Run Locally

```bash
# Terminal 1 — Backend (http://localhost:5000)
cd backend
npm run dev

# Terminal 2 — Frontend (http://localhost:5173)
cd frontend
npm run dev
```

To test the Chrome Extension locally:
1. Open `chrome://extensions` and enable **Developer mode**.
2. Click **Load unpacked** and select `extension/dist/`.

---

## Production Deployment

1. **Backend (VPS / Render / Railway)**:
   - Set all production environment variables (`NODE_ENV=production`, live Clerk keys, strong `JWT_SECRET` & `ENCRYPTION_KEY`, production `FRONTEND_URL`, `APP_URL`, `GOOGLE_REDIRECT_URI`).
   - Run `npm install && npx prisma generate && npx prisma db push && npm run build && npm start`.
   - If using GitHub Actions ([deploy-backend.yml](file:///c:/Users/Gagan/OneDrive/Desktop/Outreach-AI-main/.github/workflows/deploy-backend.yml)), configure `VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY`, `VPS_APP_DIR`, and `PM2_APP_NAME` repository secrets.
2. **Frontend (Vercel)**:
   - Set `Root Directory` to `frontend`, configure your `VITE_*` environment variables in Vercel, and update [frontend/vercel.json](file:///c:/Users/Gagan/OneDrive/Desktop/Outreach-AI-main/frontend/vercel.json) if proxying `/api/:path*`.
   - Update [frontend/public/robots.txt](file:///c:/Users/Gagan/OneDrive/Desktop/Outreach-AI-main/frontend/public/robots.txt) and [frontend/public/sitemap.xml](file:///c:/Users/Gagan/OneDrive/Desktop/Outreach-AI-main/frontend/public/sitemap.xml) with your production domain.
3. **Chrome Extension**:
   - Set production `VITE_APP_URL` and `VITE_API_URL` in `extension/.env` and run `npm run build` in `extension/` to generate `extension/dist/` and `extension/extension.zip`.
