# Wedding website

Astro + React + Tailwind CSS site for Jan & Maria, with EN / DE / ES support.

## Features

- Hidden digital invitation (`/[lang]/invitation`) with CTA to the main site
- Landing page, our story, location & schedule, wedding party, FAQ, seating placeholder
- RSVP, guestbook, Spotify playlist, photo gallery via Astro API routes + Supabase
- Deploy target: Vercel

## Development

```bash
npm install
cp .env.example .env
npm run dev
```

Open `/en/invitation` for the invite entry, or `/en/` for the main site.

Localized invite shortcuts: `/de/einladung`, `/es/invitacion`.

## Supabase setup

1. Create a Supabase project
2. Run [`supabase/migrations/20260802000000_init.sql`](supabase/migrations/20260802000000_init.sql)
3. Set in `.env` / Vercel:
   - `PUBLIC_SUPABASE_URL`
   - `PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (server API routes)

### Admin moderation

There is no custom admin UI yet. In the Supabase Table Editor:

1. Open `guestbook_entries` or `photos`
2. Set `approved = true` for items that should appear publicly
3. Leave others as `false` until reviewed

Wedding day (countdown + Hochzeitsfotos unlock) is edited in Admin → Zeiten & Daten and stored in `site_settings.wedding_at`.

## API routes

- `POST /api/rsvp`
- `GET|POST /api/guestbook`
- `GET|POST /api/photos`

## Deploy (Vercel)

Connect the GitHub repo to Vercel. Framework preset: Astro. Add the env vars above.
