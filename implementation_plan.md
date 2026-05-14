# Eat It Before It Rots — Pantry Manager Application

This document outlines the architecture, database schema, API design, and step-by-step execution plan to build the **Eat It Before It Rots** full-stack web application.

The goal is to create a responsive, production-ready pantry management system that tracks food inventory, scans barcodes, provides expiration alerts via push notifications, and suggests recipes to prevent food waste.

## User Review Required

> [!IMPORTANT]  
> 1. **Workspace setup**: We will initialize this project inside `E:\project\eat-it-before-it-rots`.
> 2. **Database**: We will use a Dockerized PostgreSQL instance (`docker-compose.yml`) for easier local development.

## Proposed Architecture

### Backend (Node.js + Express + Prisma)
- **Framework**: Express.js (Node >= 18.17)
- **Database**: PostgreSQL (via Prisma ORM), running via Docker Compose (`postgres:16-alpine`, port 5432, DB `pantry_db`).
- **Authentication**: JWT (JSON Web Tokens). Access token stored in memory, refresh tokens stored in DB and passed via `httpOnly` cookie.
- **Background Jobs**: `node-cron` for daily expiry checks (with robust error handling and duplicate prevention).
- **Notifications**: `web-push` for browser notifications and `nodemailer` for email fallbacks.
- **External Services**: 
  - Open Food Facts / UPC Item DB for barcode lookups with caching in DB.
  - Spoonacular API for recipe suggestions with ingredient hash caching.

### Frontend (React 18 + Vite)
- **Framework**: React.js built with Vite.
- **Routing**: React Router v6.
- **Styling**: Tailwind CSS + `shadcn/ui` (Dialog, Dropdown, Toast, Badge, Table).
- **Data Fetching**: Axios + TanStack Query (React Query) for caching and server state.
- **State Management**: Zustand for global frontend state (Auth, Notifications).
- **Barcode Scanning**: `@zxing/library` for webcam integration (with proper cleanup and permission handling).
- **Charts**: Recharts for dashboard analytics.

## Database Schema Highlights
The database will be managed via Prisma with the following core models:
- **User**: Authentication, profile, and push subscription details. (bcrypt cost 12).
- **RefreshToken**: Stores valid refresh tokens.
- **PantryItem**: Tracks barcode, name, category, location, quantity, unit, expiry date, and consumption status.
- **Notification**: Stores in-app alerts (EXPIRY_WARNING, ITEM_EXPIRED, LOW_STOCK).
- **ProductCache**: Caches external barcode lookup results (30-day TTL) to reduce external API rate limits.

## Execution Plan

### Phase 1: Project Initialization & Setup
- Initialize pnpm workspace repository and root `package.json` for concurrent script execution.
- Scaffold backend (Express) and frontend (Vite+React).
- Create `compose.yml` for PostgreSQL.
- Set up Prisma with PostgreSQL and define the complete schema. Run `npx prisma migrate dev --name init`.
- Create `.env.example` and standard configurations (Tailwind, Vite, etc.).
- Initialize `shadcn/ui` using `npx shadcn-ui@latest init` and add required components.

### Phase 2: Backend Development
- **Auth & Users**: Implement register, login, token refresh, and auth middleware. Rate limit `/api/auth/*` to 10 req/min. Use `httpOnly` cookies for refresh tokens.
- **Pantry CRUD**: Build REST endpoints:
  - `POST /api/pantry`: Add item (validate inputs)
  - `GET /api/pantry`: List all (with filters like ?category, ?location, ?expiringSoon, ?consumed)
  - `PUT /api/pantry/:id`: Full edit (validate inputs)
  - `PATCH /api/pantry/:id/consume`: Mark consumed (sets `isConsumed: true`, sets `consumedAt`)
  - `PATCH /api/pantry/:id/restock`: Restock consumed item (resets `isConsumed: false`, clears `consumedAt`, updates qty/expiry)
  - `DELETE /api/pantry/:id`: Permanent delete
  *Note: Ensure ownership validation (userId) on all operations and return updated item.*
- **Barcode Integration**: Build the `/api/barcode/:code` endpoint. Cache in `ProductCache` (30-day TTL). Return 404 `{found: false}` if not found.
- **Recipes**: Implement Spoonacular API wrapper with ingredient hashing for caching.
- **Notifications**: Implement VAPID subscription and `node-cron` job. Handle errors per-user and prevent duplicate notifications within 24 hours. Provide public VAPID key via `/api/config`.

### Phase 3: Frontend Development (Core UI & Auth)
- Setup routing, base layout (Sidebar, Topbar).
- Implement Login and Register pages.
- Integrate Zustand for state and TanStack Query setup.

### Phase 4: Frontend Features
- **Dashboard**: Build Stats Cards, Expiry Timeline, Category Breakdown chart. (Use `staleTime: 60_000` for queries).
- **Pantry Manager**: Build the main table/grid, add/edit modals (shadcn/ui).
- **Barcode Scanner**: Integrate `@zxing/library` modal. Handle permissions and ensure `codeReader.stopContinuousDecode()` is called.
- **Recipes Page**: Display recipe cards based on expiring items.
- **Settings**: Profile configuration and Push notification opt-ins.

### Phase 5: Polish & Documentation
- Ensure full mobile responsiveness.
- Register Service Worker in `main.jsx` with `scope: '/'`.
- Write the comprehensive `README.md`.

## Verification Plan

### Automated Testing
- Will verify backend logic by writing simple test scripts or using Postman/Insomnia manually.
- Will verify the React components render without runtime errors.

### Manual Verification
- Test barcode scanning with actual barcodes (using webcam).
- Verify JWT auth flow (login, token expiry, refresh via cookie).
- Trigger a test web-push notification.
- Verify responsive layout changes.
