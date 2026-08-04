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

### Create an administrator

1. Register the administrator through the app first.
2. In the Supabase SQL Editor, replace the email below and run:

```sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb)
  || '{"role":"admin"}'::jsonb
where email = 'admin@example.com';

update public.profiles
set role = 'admin', updated_at = now()
where id = (select id from auth.users where email = 'admin@example.com');
```

3. Sign out and sign in again so the refreshed JWT contains the administrator role. The **Admin** button will then appear in the navigation.

In demo mode (without Supabase environment variables), sign in with any email containing `admin`, such as `admin@example.com`, to preview the dashboard.
