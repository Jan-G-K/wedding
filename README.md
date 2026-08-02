# Wedding website

Astro + React + Tailwind CSS site for Jan & Sofía, with EN / DE / ES support.

## Features

- Hidden digital invitation (`/[lang]/invitation`) with CTA to the main site
- Landing page, our story, location & schedule, wedding party, FAQ, seating placeholder
- RSVP, guestbook, Spotify playlist, photo gallery (Supabase-backed)
- Deploy target: Vercel

## Development

```bash
npm install
cp .env.example .env
npm run dev
```

Open `/en/invitation` for the invite entry, or `/en/` for the main site.

## Supabase

1. Create a Supabase project
2. Run [`supabase/migrations/20260802000000_init.sql`](supabase/migrations/20260802000000_init.sql)
3. Set `PUBLIC_SUPABASE_URL` and `PUBLIC_SUPABASE_ANON_KEY` in `.env` / Vercel

Approve guestbook entries and photos in the Supabase table editor (`approved = true`).

## Deploy (Vercel)

Connect the GitHub repo to Vercel. Framework preset: Astro. Add the env vars above.
