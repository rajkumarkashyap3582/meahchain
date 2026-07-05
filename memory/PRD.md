# LearnStack — Premium Online Course Selling Platform (PRD)

## Original Problem Statement
Build a complete online course selling platform with authentication (OTP), landing page, student dashboard, course details, Razorpay payments, video library, admin panel, and full CRUD management. Original request was Laravel 12 + Blade + MySQL; that stack is not supported by Emergent so the same platform was built with **React + FastAPI + MongoDB** (design inspired by buildwithhemant.com — dark premium theme + yellow accents + glassmorphism).

## Architecture
- **Frontend**: React 19 + Tailwind + Framer Motion + Shadcn UI + Sonner toasts
- **Backend**: FastAPI (single `server.py`) + Motor (async Mongo) + bcrypt + PyJWT + razorpay SDK
- **DB**: MongoDB (collections: users, admins, courses, videos, enrollments, payments, transactions, progress_tracking, otp_verifications, settings, testimonials, faqs, course_categories)
- **Auth**: JWT (student + admin, separate tokens). Axios interceptor auto-selects token based on `/admin` URL prefix.

## What's Implemented (Feb 2026)
### Landing (public)
- Sticky glass navbar, Hero with animated CTAs, "Why LearnStack" features (6), courses grid (4 seeded), benefits split, stats card, testimonials, 3-tier pricing, FAQ accordion, final CTA, footer.

### Auth
- Register: full_name + mobile + email + password + confirm_password → returns OTPs in dev mode.
- OTP verify: email + mobile OTPs (auto-filled from URL params in dev mode).
- Login: identifier (email OR mobile) + password + Remember Me.
- Forgot password + reset via OTP.

### Student
- Dashboard: welcome card + enrolled courses ("Continue Learning") + explore all 4 courses.
- Course details: banner, description, demo video (embed), curriculum list, benefits, instructor card, sticky Buy Now (mock or real Razorpay).
- Video library: sticky top bar with progress, main video player (iframe), playlist sidebar with search, prev/next/mark-complete buttons, download link (admin-gated per video).

### Admin (default: `admin@example.com` / `Admin@123`)
- Dashboard: totals (users, courses, sales, revenue) + recent purchases + recent registrations.
- Courses CRUD with modal form.
- Videos CRUD per selected course.
- Users list with search, block/unblock, delete.
- Payments list + CSV export.
- Settings: general, contact, SEO, SMTP, Razorpay, theme.

### Payments (Razorpay)
- Real Razorpay checkout when `RAZORPAY_KEY_ID` + `RAZORPAY_KEY_SECRET` set in `.env`.
- Automatic **mock mode** when keys are empty: frontend skips checkout modal and directly calls `/payments/verify` to enroll.
- HMAC-SHA256 signature verification in real mode.

## Test Results (iteration_1)
- Backend: **36/36 pytest tests passed** (100%).
- Frontend: 100% of critical flows verified via Playwright.

## Roadmap
### P0 (production must-haves)
- Real Twilio/SendGrid OTP delivery (currently returned in API response for dev).
- Real Razorpay keys (currently mock-mode).
- Rate-limiting on auth endpoints.
- Video streaming via signed URLs (currently raw embed URLs).

### P1 (nice-to-have)
- Certificate PDF generation on 100% completion.
- Coupon codes / discounts.
- Email notifications on purchase.
- Categories filter on landing/dashboard.
- Refund flow.
- Video upload via object storage (currently URL-only).

### P2
- Instructor role (revenue split with linked Razorpay accounts).
- Course reviews & ratings.
- Referral system.
- Live cohorts / scheduled lessons.
