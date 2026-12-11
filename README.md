# CampusPulse — College Event Management System (MERN Stack)

A full-stack, production-style College Event Management System built with **MongoDB, Express, React (Vite), Node.js**, and **Tailwind CSS**. Supports role-based portals for **Students**, **Organizers / Clubs**, and **Admins / Faculty**.

---

## Tech Stack

- **Backend**: Node.js, Express, Mongoose, JWT (`httpOnly` cookies), `bcryptjs`, `cookie-parser`, `cors`, `helmet`, `express-rate-limit`, `express-validator`, `multer`, `qrcode`, `pdfkit`, `nodemailer`, `dotenv`
- **Frontend**: React 18 (Vite), React Router v6, Tailwind CSS, Axios, FullCalendar, Recharts, `html5-qrcode`, `react-hot-toast`, `lucide-react`

---

## Project Structure

```text
CEM/
├── server/
│   ├── config/          # env, MongoDB connection (+ dev memory-db fallback), multer uploads
│   ├── controllers/     # auth, event, venue, registration, attendance, certificate, bus, accommodation, feedback, analytics
│   ├── middleware/      # auth (JWT cookie), role (RBAC), validate, error handler
│   ├── models/          # 11 Mongoose schemas
│   ├── routes/          # Express REST routers with express-validator
│   ├── tests/           # Node + Supertest integration test suite
│   ├── utils/           # QR HMAC signer, PDFKit certificate generator, Nodemailer helper
│   ├── app.js           # Express application
│   ├── server.js        # HTTP entrypoint
│   ├── seedData.js      # Idempotent demo data seeder
│   ├── seed.js          # CLI seed script
│   └── .env.example
└── client/
    ├── src/
    │   ├── api/         # Axios instance & typed endpoint services
    │   ├── components/  # Reusable UI primitives & FullCalendar view
    │   ├── context/     # AuthContext
    │   ├── layouts/     # Role-aware sidebar DashboardLayout
    │   ├── pages/       # auth/, student/, organizer/, admin/
    │   ├── routes/      # ProtectedRoute (RBAC)
    │   ├── App.jsx
    │   └── main.jsx
    └── .env.example
```

---

## Setup & Running Locally

### 1. Environment Variables

Copy `.env.example` to `.env` in both folders (default `.env` files are already included for local development):

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

> **MongoDB Note:** If you have a local MongoDB server running at `mongodb://127.0.0.1:27017/college_event_db`, the backend connects directly. If local `mongod` is not running and `FALLBACK_MEMORY_DB=true` in `server/.env`, the dev server automatically starts an in-memory MongoDB instance and seeds initial demo data on startup.

### 2. Install & Run Backend

```bash
cd server
npm install
npm run seed   # Optional when using persistent MongoDB (creates 1 admin, 2 organizers, 5 students, venues, events, routes, accommodations)
npm run dev    # Starts API server on http://localhost:5000
```

Run backend integration tests:
```bash
cd server
npm test
```

### 3. Install & Run Frontend

```bash
cd client
npm install
npm run dev    # Starts Vite dev server on http://localhost:5173
```

---

## Deploying to Render

This repository includes a [`render.yaml`](render.yaml) Blueprint for deploying both the **Backend Web Service** (`server/`) and **Frontend Static Site** (`client/`) on Render.

### Option A: Blueprint Deploy (`render.yaml`)
1. Go to [Render Dashboard](https://dashboard.render.com/) → **New +** → **Blueprint** and connect `AkhilaBevara/College_Event_Management`.
2. When prompted for unsynced environment variables:
   - **`cem-backend` → `MONGO_URI`**: Your MongoDB Atlas connection string (include database name, e.g. `.../college_event_db?retryWrites=true&w=majority`).
   - **`cem-backend` → `CLIENT_URL`**: Your deployed frontend URL (e.g. `https://cem-frontend.onrender.com`, no trailing slash).
   - **`cem-frontend` → `VITE_API_URL`**: Your deployed backend API URL (e.g. `https://cem-backend.onrender.com/api`).

### Option B: Manual Services on Render
- **Backend Web Service**:
  - Root Directory: `server`
  - Build Command: `npm install`
  - Start Command: `npm start`
  - Health Check Path: `/api/health`
  - Env Vars: `NODE_ENV=production`, `MONGO_URI`, `FALLBACK_MEMORY_DB=false`, `JWT_SECRET`, `QR_SECRET`, `CLIENT_URL=https://<your-frontend>.onrender.com`
- **Frontend Static Site**:
  - Root Directory: `client`
  - Build Command: `npm install && npm run build`
  - Publish Directory: `dist`
  - Rewrite Rule: `/*` → `/index.html` (also configured via `client/public/_redirects`)
  - Env Var: `VITE_API_URL=https://<your-backend>.onrender.com/api`

> **Production Notes:**
> - Ensure MongoDB Atlas **Network Access** allows `0.0.0.0/0` so Render servers can connect.
> - In production (`NODE_ENV=production`), auth cookies automatically use `SameSite=None; Secure` for cross-origin Render subdomains.
> - On Render's free tier, local disk (`server/uploads`) is ephemeral across service restarts.

---

## Seeded Demo Credentials

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin / Faculty** | `admin@college.edu` | `Password123!` |
| **Organizer 1 (ACM Tech Society)** | `organizer1@college.edu` | `Password123!` |
| **Organizer 2 (Cultural Arts)** | `organizer2@college.edu` | `Password123!` |
| **Students (1–5)** | `student1@college.edu` .. `student5@college.edu` | `Password123!` |

---

## Role-Wise Feature Summary

### 1. Student
- Self-register and log in via `httpOnly` JWT cookies.
- Browse **Approved** events with search, category filter, fee filter, and pagination.
- View FullCalendar event schedule color-coded by category.
- Register for events (enforces deadline, capacity, and duplicate prevention) and receive a signed QR code ticket.
- View and cancel tickets on **My Tickets**.
- Reserve shuttle/bus seats for linked events and view stop timings.
- Book campus accommodation for events with date-overlap overbooking prevention.
- Submit 1–5 star ratings and comments for attended events (once per event).
- Download auto-generated PDF participation certificates from **My Certificates**.

### 2. Organizer / Club
- Create and edit events (`Draft` → `Pending` → `Approved` / `Rejected` → `Completed`), upload banners, link bus routes, and check venue slot availability (overlap double-booking prevention).
- View registered student rosters per event.
- Scan student QR passes via webcam (`html5-qrcode`) or token input to mark attendance; rejects invalid, tampered, or duplicate scans.
- Mark approved events as `Completed` to auto-generate PDF certificates (`pdfkit`) for all attended students.
- View student feedback, average event ratings, and Recharts organizer analytics.

### 3. Admin / Faculty
- Review the **Pending Approval Queue** and approve or reject events with comments (triggers email notifications).
- Create `organizer`, `admin`, and `student` accounts and manage users.
- Full CRUD for **Venues**, **Bus Routes** (stops & timings), and **Accommodations** (room types & booking status management).
- View campus-wide **Analytics Dashboard** (Recharts powered by MongoDB aggregation pipelines): events by status, registrations over time, top events, bus occupancy, and accommodation occupancy.

---

## REST API Endpoints

### Auth (`/api/auth`)
- `POST /api/auth/register` — Student self-registration
- `POST /api/auth/login` — Login & set `httpOnly` cookie
- `POST /api/auth/logout` — Clear session cookie
- `GET /api/auth/me` — Get current authenticated user
- `POST /api/auth/users` — Admin creates organizer/admin/student account
- `GET /api/auth/users` — Admin lists users with filters & pagination

### Events (`/api/events`)
- `GET /api/events` — List events (students/public see `Approved` only; supports pagination, search, category, feeType, dates)
- `GET /api/events/calendar` — FullCalendar formatted `Approved` events
- `GET /api/events/pending` — Admin pending approval queue
- `GET /api/events/:id` — Get single event details
- `POST /api/events` — Organizer creates event (multipart banner upload + venue overlap check)
- `PATCH /api/events/:id` — Organizer edits Draft/Rejected event
- `PATCH /api/events/:id/submit` — Submit Draft/Rejected event to Pending
- `PATCH /api/events/:id/review` — Admin approves or rejects Pending event with comment & email
- `PATCH /api/events/:id/complete` — Mark Approved event Completed & auto-generate PDF certificates

### Venues (`/api/venues`)
- `GET /api/venues` — List venues
- `GET /api/venues/availability` — Check venue time-slot availability
- `POST /api/venues` — Admin creates venue
- `PATCH /api/venues/:id` — Admin updates venue
- `DELETE /api/venues/:id` — Admin deletes venue

### Registrations & QR Ticketing (`/api/registrations`)
- `POST /api/registrations/:eventId` — Student registers & receives signed QR ticket + email confirmation
- `GET /api/registrations/my` — Student's tickets
- `PATCH /api/registrations/:id/cancel` — Cancel registration
- `GET /api/registrations/event/:eventId` — Organizer/Admin views event roster

### Attendance & Certificates (`/api/attendance`, `/api/certificates`)
- `POST /api/attendance/scan` — Organizer/Admin scans & verifies signed QR token
- `GET /api/attendance/event/:eventId` — Event attendance list & counts
- `GET /api/certificates/my` — Student's earned certificates
- `GET /api/certificates/:id/download` — Download certificate PDF

### Bus Routes (`/api/buses`)
- `GET /api/buses` — List bus routes & stops
- `GET /api/buses/event/:eventId/availability` — Route seat availability for an event
- `POST /api/buses` / `PATCH /api/buses/:id` / `DELETE /api/buses/:id` — Admin route management
- `POST /api/buses/:routeId/book` — Student reserves shuttle seat
- `GET /api/buses/bookings/my` — Student's bus reservations
- `PATCH /api/buses/bookings/:id/cancel` — Cancel bus reservation

### Accommodations (`/api/accommodations`)
- `GET /api/accommodations` — List accommodations
- `POST /api/accommodations` / `PATCH /api/accommodations/:id` / `DELETE /api/accommodations/:id` — Admin property management
- `POST /api/accommodations/bookings` — Student books room (with date-overlap overbooking prevention)
- `GET /api/accommodations/bookings/my` — Student's bookings
- `GET /api/accommodations/bookings` — Admin lists all bookings
- `PATCH /api/accommodations/bookings/:id/status` — Confirm or cancel booking

### Feedback & Analytics (`/api/feedback`, `/api/analytics`)
- `POST /api/feedback/:eventId` — Attended student submits rating (1–5) & comment
- `GET /api/feedback/event/:eventId` — Event reviews & average rating
- `GET /api/feedback/organizer/my` — Organizer's event feedback summary
- `GET /api/analytics/organizer` — Organizer MongoDB aggregation metrics
- `GET /api/analytics/admin` — Admin MongoDB aggregation metrics
