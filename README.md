# BCS Rental

Responsive bilingual equipment-rental experience with user/admin views, cart, checkout, QR pickup code, and a Supabase-ready secure data model.

## Run locally

```bash
npm install
copy .env.example .env.local
npm run dev
```

Without environment values the app runs in demo mode. Use any email for a user account, or an email containing `admin` to preview the admin dashboard.

## Supabase

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in `.env.local`. The migration in `supabase/migrations` creates the rental schema and RLS policies. Admin authorization uses trusted `app_metadata.role = admin`; never place authorization roles in user-editable metadata.
