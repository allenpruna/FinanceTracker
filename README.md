# Personal Finance & Expense Tracker

## Tech Stack
- **Frontend:** Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS
- **Backend:** Supabase (PostgreSQL, Auth, Row Level Security)
- **Charts:** Recharts
- **Icons:** Lucide React
- **Forms:** React Hook Form + Zod

## Quick Start
1. Create a Supabase project and run `database/schema.sql` in the SQL editor.
2. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in `.env.local`.
3. Run `npm install` and `npm run dev`.
4. Open http://localhost:3000 and register an account.

## Scripts
- `npm run dev` - start dev server
- `npm run build` - production build
- `npm run typecheck` - TypeScript check
- `npm run lint` - ESLint

## Project Structure
- `src/app/` - Pages and routes
- `src/components/` - UI and feature components
- `src/lib/supabase/` - Supabase clients
- `src/contexts/` - Auth context
- `src/types/` - TypeScript types
- `database/schema.sql` - Database schema with RLS

## Notes
- All amounts are stored as integer cents to avoid floating-point precision errors.
- RLS policies ensure users can only access their own data.
- Currency is PHP (₱) by default; supported currencies are configured in settings.
