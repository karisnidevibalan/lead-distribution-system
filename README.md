# Prowider — Lead Generation & Automatic Distribution System

Full-stack Next.js (App Router, JavaScript) and MongoDB Atlas application for customer service enquiry intake, atomic lead distribution across service providers, live dashboard updates, and payment webhook processing.

> **Status:** Phase 2 skeleton (Next.js App Router, Mongoose models, unique/compound indexes, idempotent seed, and `/api/health`). Full setup, API docs, architecture notes, and concurrency details will be completed in Phase 8.

## Quick Start (Local)

1. Copy `.env.example` to `.env.local` and configure `MONGODB_URI`, `ADMIN_PASSWORD`, `SESSION_SECRET`, and `WEBHOOK_SECRET`.
2. Install dependencies: `npm install`
3. Seed services, providers, eligibility rules, and indexes: `npm run seed`
4. Run dev server: `npm run dev`
5. Verify health check: `GET http://localhost:3000/api/health`
