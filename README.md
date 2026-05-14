# 🥦 Eat It Before It Rots - Pantry Manager

A full-stack web application designed to help you track your pantry inventory, prevent food waste, and discover new recipes based on ingredients that are expiring soon.

## 🌟 Features

- **Pantry Dashboard**: Visualize your inventory, including items that are expiring soon, already expired, or fully stocked.
- **Barcode Scanner**: Integrated webcam scanner (via `@zxing/library`) to quickly add items by scanning their barcode. Automatically looks up product names and categories using Open Food Facts and UPC Item DB.
- **Recipe Suggestions**: Recommends recipes using the Spoonacular API based on your top 10 items closest to their expiration date.
- **Push Notifications**: Web-Push notifications remind you 3 days before an item expires, on the day it expires, and when you run out of stock.
- **Secure Authentication**: Built with JWT access tokens in memory and secure `httpOnly` cookies for persistent refresh tokens.

## 🛠️ Tech Stack

### Frontend
- React 18 & Vite
- Tailwind CSS & shadcn/ui (UI framework)
- Zustand (Global State Management)
- React Query (Server State & Caching)
- Recharts (Dashboard Visualizations)
- React Router (Routing)
- Lucide React (Icons)

### Backend
- Node.js & Express
- PostgreSQL & Prisma ORM
- Bcryptjs & JSON Web Tokens (JWT)
- Web-Push & Nodemailer
- Axios (External API Fetching)
- Node-cron (Daily Expiry Checks)

## 🚀 Getting Started

### Prerequisites

You must have **Node.js** and **PostgreSQL** installed locally.

### 1. Database Setup

Ensure PostgreSQL is running locally on port 5432. Create a database named `postgres` (or modify your `DATABASE_URL` appropriately).

### 2. Environment Variables

Navigate to the `backend/` directory and create a `.env` file based on the provided `.env.example`. Make sure to fill in:
- `DATABASE_URL` (PostgreSQL connection string)
- `JWT_SECRET` and `JWT_REFRESH_SECRET`
- `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, and `VAPID_EMAIL` (for Push Notifications)
- `SPOONACULAR_API_KEY` (for Recipe Suggestions)

*Note: You can generate VAPID keys using `npx web-push generate-vapid-keys`.*

### 3. Installation

From the root directory, install dependencies for both the frontend and backend using `pnpm`:

```bash
pnpm install
```

### 4. Database Migration

Run the Prisma migration to create your database tables:

```bash
cd backend
npx prisma migrate dev --name init
```

### 5. Start the Application

You can start both the frontend and backend development servers concurrently from the root directory:

```bash
pnpm dev
```

Alternatively, you can run them separately:
- **Backend**: `cd backend && pnpm dev` (Runs on http://localhost:5000)
- **Frontend**: `cd frontend && pnpm dev` (Runs on http://localhost:5173)

## 📝 Usage

1. Open your browser and navigate to `http://localhost:5173`.
2. Register for a new account.
3. Once on the Dashboard, navigate to **Pantry** to add items.
4. Click **Add Item** -> **Scan Barcode** to use your webcam. Ensure you grant camera permissions.
5. In **Settings**, toggle **Browser Push Notifications** to receive expiry alerts.

## 🔒 Security Practices

- Passwords are hashed using `bcryptjs` with a cost factor of 12.
- The Express server relies on robust rate-limiting for all `/api/auth` endpoints (max 10 requests per minute per IP).
- Access tokens are injected safely into headers via Axios interceptors and stored securely in Zustand memory.
- Refresh tokens are safely stored inside `httpOnly` cookies to mitigate XSS attacks and persisted in PostgreSQL to allow secure revocation.
