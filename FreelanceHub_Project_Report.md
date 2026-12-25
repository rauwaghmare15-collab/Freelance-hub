# FreelanceHub (SB Works) — Freelancing Platform

---

## INTRODUCTION
**FreelanceHub (SB Works)** is a full-stack freelancing marketplace designed to connect clients with skilled freelancers seamlessly across creative and technical domains. Built on the decoupled **MERN stack**, it unifies project discovery, portfolio-backed bidding, real-time chat collaboration, file deliverable submissions, milestone-linked escrow payments, ratings and reviews, and administrative governance into one secure workspace.

- **Frontend:** React 18 (`18.3.1`) + Vite (`5.4.1`), Redux Toolkit (`2.2.7`), React Router DOM (`6.26.1`), Axios (`1.7.4`), Bootstrap 5 (`5.3.3`) + React-Bootstrap (`2.10.4`), Material UI (`5.16.7`), React-Toastify (`10.0.5`), Recharts (`2.12.7`), Socket.IO Client (`4.7.5`).
- **Backend:** Node.js (`v26.13.0`), Express (`4.19.2`), Mongoose (`8.5.1`), Socket.IO (`4.7.5`), Multer (`1.4.5-lts.1`), Compression (`1.7.4`), JWT (`9.0.2`), bcryptjs (`2.4.3`).
- **Database:** MongoDB (`freelancehub_db`) with 9 indexed collections (`User`, `Project`, `Bid`, `Chat`, `Message`, `Review`, `Transaction`, `Notification`, `Dispute`).

---

## SCENARIO-BASED CASE STUDY

### Background
Independent freelancers and growing businesses often operate across disconnected job boards, email attachments, and unprotected payment agreements—creating friction around trust, portfolio validation, revision feedback, and escrow safety.

### Illustrative User Scenario (Sarah & Sugar Rush Bakery)
1. **Finding the Perfect Project:** *Sarah Jenkins*, a graphic design graduate, browses FreelanceHub and discovers *"Logo Redesign for Sugar Rush Bakery"* (`$350–$600`, `10 days`) posted by *Elena Vance* of *Sugar Rush Bakery*.
2. **Bidding with Confidence:** Sarah inspects the bakery's uploaded brand reference file, prepares a `$450` proposal (`7 days`), and attaches stored samples from her FreelanceHub portfolio.
3. **Communication & Collaboration:** Elena shortlists Sarah's proposal and opens a real-time chat thread to align on warm coral and gold color tones.
4. **Delivery & Feedback:** Upon accepting the proposal, an escrow transaction (`10%` platform fee) is funded automatically. Sarah uploads final deliverables via Multer; Elena reviews, approves, and releases payment.
5. **Building a Thriving Career:** Elena leaves a 5-star review, updating Sarah's profile rating and verified track record.

---

## SYSTEM REQUIREMENTS

### Software Requirements
| Software / Package | Version | Purpose |
|---|---|---|
| **Node.js & npm** | `v26.13.0` / `v11.20.0` | Backend runtime and dependency/script management |
| **Express.js & Compression** | `4.19.2` / `1.7.4` | RESTful API gateway, middleware, and gzip compression |
| **MongoDB & Mongoose** | MongoDB Server / `8.5.1` | Document database, schema modeling, and text/compound indexes |
| **JWT & bcryptjs** | `9.0.2` / `2.4.3` | Stateless Bearer token auth and 10-round password hashing |
| **Multer & Socket.IO** | `1.4.5-lts.1` / `4.7.5` | File uploads (briefs, portfolios, deliverables) and real-time rooms |
| **React & Vite** | `18.3.1` / `5.4.1` | Responsive Single Page Application and production bundling |
| **Redux Toolkit & Axios** | `2.2.7` / `1.7.4` | Auth/notification state slices and cached HTTP client |
| **Bootstrap 5 & Material UI** | `5.3.3` / `5.16.7` | Hybrid responsive grid, forms, avatars, chips, ratings, modals |
| **Recharts & React-Toastify** | `2.12.7` / `10.0.5` | Admin/dashboard charts and live real-time toast alerts |

### Hardware Requirements
- **Minimum:** Dual-Core 2.0 GHz CPU, 4 GB RAM, 2 GB free disk space, 1280×720 display.
- **Recommended:** Quad-Core Intel Core i5 / Ryzen 5+, 8–16 GB RAM, 5 GB+ SSD, 1920×1080 display.

---

## TECHNICAL ARCHITECTURE

```
+-----------------------------------------------------------------------------------+
|                   PRESENTATION TIER: REACT 18 SPA (PORT 5173)                     |
|  Redux Toolkit | React Router v6 | Axios (JWT + Cache) | Bootstrap 5 + MUI v5     |
|  Recharts Analytics | React-Toastify | Socket.IO Client | ErrorBoundary           |
+-----------------------------------------+-----------------------------------------+
                                          | /api (REST) & /socket.io (WebSockets)
                                          v
+-----------------------------------------------------------------------------------+
|              APPLICATION TIER: NODE.JS + EXPRESS 4 + SOCKET.IO (PORT 5000)        |
|  Compression & CORS | protect / authorize RBAC | Multer Uploads | Moderation      |
|  Controllers: Auth, User, Project, Bid, Chat, Review, Notification, Dispute, Admin|
+-----------------------------------------+-----------------------------------------+
                                          | Mongoose ODM 8.5
                                          v
+-----------------------------------------------------------------------------------+
|                   DATA PERSISTENCE TIER: MONGODB (freelancehub_db)                |
|  Users | Projects | Bids | Chats | Messages | Reviews | Transactions | Disputes   |
|  Notifications (Indexed for project search, talent search & chat pagination)      |
+-----------------------------------------------------------------------------------+
```

---

## DATABASE ENTITIES AND DATA DICTIONARY

| Model (`Collection`) | Key Fields & Indexes | Purpose |
|---|---|---|
| **User** (`users`) | `name`, `email` (unique), `password` (hashed), `role` (`client`/`freelancer`/`admin`), `skills[]`, `portfolio[]`, `isVerified`, `verificationStatus`, `isSuspended`, `rating`, `reviewCount`; text & role/rating indexes | User accounts, portfolios, and onboarding status |
| **Project** (`projects`) | `title`, `description`, `category`, `skillsRequired[]`, `budgetMin`/`budgetMax`, `duration`, `client`, `selectedFreelancer`, `selectedBid`, `agreedAmount`, `status`, `referenceFiles[]`, `submissions[]`, `bidCount`; text & status/category indexes | Project briefs, reference files, and deliverable submissions |
| **Bid** (`bids`) | `project`, `freelancer`, `amount`, `deliveryDuration`, `coverLetter`, `attachedPortfolioItems[]`, `status`; unique `{ project, freelancer }` | Freelancer proposals and client shortlisting |
| **Chat & Message** (`chats`, `messages`) | `Chat`: `project`, `participants[]`, `lastMessage`. `Message`: `chat`, `sender`, `content`, `attachments[]`, `isFlagged`; `{ chat, createdAt: -1 }` | Real-time conversations and paginated chat history |
| **Review** (`reviews`) | `project`, `reviewer`, `reviewee`, `rating` (1–5), `comment`, `reviewerRole`; unique `{ project, reviewer }` | Post-completion ratings and testimonials |
| **Transaction** (`transactions`) | `project`, `client`, `freelancer`, `amount`, `platformFee`, `netAmount`, `type`, `status`, `referenceId` | Escrow holds, releases, refunds, and admin review |
| **Notification & Dispute** | `Notification`: `recipient`, `type`, `title`, `message`, `link`, `isRead`. `Dispute`: `project`, `raisedBy`, `againstUser`, `reason`, `status`, `adminResolution` | Live notifications and admin dispute arbitration |

---

## ROLES AND MODULES

- **Client Modules (`/post-project`, `/projects/:id`, `/dashboard`, `/freelancers`):** Post projects with reference files, browse verified freelancer portfolios, shortlist/reject/accept bids (auto-funding escrow and opening project chat), approve deliverables or request revisions, and rate collaborators.
- **Freelancer Modules (`/projects`, `/projects/:id`, `/profile`, `/dashboard`):** Filter paginated open projects, submit custom proposals attaching stored portfolio samples, manage personal profile/skills/portfolio items, and upload completed deliverables via Multer.
- **Shared Modules (`/chat`, `/notifications`):** Real-time Socket.IO chat inbox with paginated message loading and file attachments, real-time notifications bell + dedicated panel + Toastify alerts, mutual 5-star reviews, and formal dispute submission.
- **Admin Modules (`/admin`):** Recharts analytics (`Projects by Category`, `Project Lifecycle Distribution`, `Transaction Volume & Platform Revenue Timeline`), user verification & suspension moderation, dispute arbitration, transaction audits, content moderation queue, and server/client error logs.

---

## VERIFICATION & TESTING SUMMARY

- **Seed Script (`node seed.js`):** Populated `freelancehub_db` with 6 users, 6 projects, bids, 2 project chats, messages, 1 completed review, 3 escrow transactions, 1 open dispute, and notifications.
- **Backend Integration Suite (`node tests/api.test.js`):** `1/1` end-to-end test passed (`1097ms`) validating registration, login, RBAC 403 enforcement, admin verification, project posting, bidding/shortlisting/accepting, paginated chat, Multer file upload submission, client approval/escrow release, review submission, and dispute resolution.
- **Frontend Production Build (`npm run build`):** Vite compiled `dist/` cleanly in `14.17s` (`1,072.31 kB` JS / `321.60 kB` gzip).
- **Live Browser Verification (`http://localhost:5173`):** Zero console errors and zero HTTP `>= 400` network failures across `/`, `/projects`, `/login`, `/admin`, `/dashboard`, `/profile`, and `/chat`.

### Demo Credentials (Password: `Password123!`)
- **Admin:** `admin@freelancehub.com`
- **Client (Sugar Rush Bakery):** `sugarrush@freelancehub.com`
- **Client (NovaCloud Labs):** `client@freelancehub.com`
- **Freelancer (Sarah Jenkins):** `sarah@freelancehub.com`
- **Freelancer (Alex Rivera):** `alex@freelancehub.com`
- **Pending Verification (Priya Nair):** `priya@freelancehub.com`
