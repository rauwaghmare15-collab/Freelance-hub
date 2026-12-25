# FreelanceHub (SB Works) — MERN Freelancing Platform

A full-stack MERN freelancing marketplace connecting clients and skilled freelancers with real-time chat, project bidding, portfolio management, file submissions, escrow payments, and admin governance analytics.

## Tech Stack
- **Backend:** Node.js, Express.js, MongoDB + Mongoose (optimized indexes), JWT (`jsonwebtoken`), `bcryptjs`, `multer` (file uploads), `socket.io` (real-time chat & notifications), `compression`, `cors`, `dotenv`
- **Frontend:** React 18 (Vite), Redux Toolkit (`@reduxjs/toolkit`), React Router (`react-router-dom`), Axios, Bootstrap 5 + React-Bootstrap, Material UI (`@mui/material`, `@mui/icons-material`), `react-toastify`, Recharts, `socket.io-client`

## Environment Variables (`backend/.env`)
- `PORT=5000`
- `MONGO_URI=mongodb://127.0.0.1:27017/freelancehub_db`
- `JWT_SECRET=your_jwt_secret`
- `CLIENT_URL=http://localhost:5173`
- Optional cloud storage keys (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`)

## Quick Start
```bash
# 1. Install dependencies
npm run install-all

# 2. Seed sample data (Sarah, Sugar Rush Bakery, NovaCloud, Admin, Projects, Chats, Disputes)
npm run seed

# 3. Start backend server (http://localhost:5000)
npm run server

# 4. Start frontend dev server (http://localhost:5173)
npm run client

# 5. Run end-to-end backend integration tests
npm run test:backend
```

## Demo Credentials

Demo accounts are available for testing.
Run the seed command to create sample users locally.

For security reasons, passwords are not published in this repository.
- **Admin:** `admin@freelancehub.com`
- **Client (Sugar Rush Bakery):** `sugarrush@freelancehub.com`
- **Client (NovaCloud Labs):** `client@freelancehub.com`
- **Freelancer (Sarah Jenkins):** `sarah@freelancehub.com`
- **Freelancer (Alex Rivera):** `alex@freelancehub.com`
