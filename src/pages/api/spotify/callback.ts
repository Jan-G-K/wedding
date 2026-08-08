import type { APIRoute } from 'astro'
import {
  exchangeAuthorizationCode,
  findPlaylistByName,
  getCurrentSpotifyUser,
  getPreferredPlaylistName,
  saveSpotifyConnection,
} from '@/lib/spotify'

function page(html: string, status = 200) {
  return new Response(html, {
    status,
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  })
}

function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

export const GET: APIRoute = async ({ url }) => {
  const error = String(url.searchParams.get('error') || '').trim()
  const errorDescription = String(url.searchParams.get('error_description') || '').trim()
  const code = String(url.searchParams.get('code') || '').trim()

  let failed = Boolean(error)
  let authorized = false
  let detail =
    'Diese URL ist die Redirect-URI der Spotify-App. Verbindet Spotify über den Admin-Bereich, damit Gäste Songs zur Wedding-Playlist hinzufügen können.'
  let playlistLabel = ''

  if (failed) {
    detail = errorDescription || error || 'Die Autorisierung wurde abgebrochen oder ist fehlgeschlagen.'
  } else if (code) {
    const tokens = await exchangeAuthorizationCode(code, url)
    if (!tokens?.access_token || !tokens.refresh_token) {
      failed = true
      detail =
        'Autorisierungscode konnte nicht eingetauscht werden. Prüft Client-ID/Secret und Redirect-URI.'
    } else {
      const user = await getCurrentSpotifyUser(tokens.access_token)
      const preferred = getPreferredPlaylistName()
      const playlist = await findPlaylistByName(tokens.access_token, preferred, user?.id)

      if (!playlist) {
        failed = true
        detail = `Keine Playlist „${preferred}“, die diesem Spotify-Konto gehört, gefunden. Die Playlist muss von dir erstellt/besessen sein (nicht nur gefolgt). Bitte umbenennen oder neu anlegen und erneut verbinden.`
      } else {
        const saved = await saveSpotifyConnection({
          refresh_token: tokens.refresh_token,
          access_token: tokens.access_token,
          expires_in: tokens.expires_in,
          playlist_id: playlist.id,
          playlist_name: playlist.name,
          playlist_uri: playlist.uri,
          spotify_user_id: user?.id || null,
        })

        if (!saved.ok) {
          failed = true
          detail =
            saved.error === 'supabase_unavailable'
              ? 'Supabase ist nicht konfiguriert — Verbindung konnte nicht gespeichert werden.'
              : `Speichern fehlgeschlagen: ${saved.error}. Bitte Migration spotify_connection ausführen.`
        } else {
          authorized = true
          playlistLabel = playlist.name
          detail = `Verbunden. Gäste können Songs zur Playlist „${playlist.name}“ hinzufügen (keine Löschungen).`
        }
      }
    }
  }

  const title = failed
    ? 'Spotify connection failed'
    : authorized
      ? 'Spotify connected'
      : 'Spotify callback'

  const headline = failed
    ? 'Spotify konnte nicht verbunden werden'
    : authorized
      ? 'Spotify ist verbunden'
      : 'Spotify-Rückkehrseite'

  return page(`<!doctype html>
<html lang="de" style="color-scheme: only light; background-color: #f7f1e8">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="color-scheme" content="light only" />
    <meta name="supported-color-schemes" content="light" />
    <meta name="nightmode" content="disable" />
    <meta name="theme-color" content="#f7f1e8" />
    <meta name="robots" content="noindex, nofollow" />
    <title>${escapeHtml(title)}</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@500;600&family=Source+Sans+3:wght@400;500;600&display=swap" rel="stylesheet" />
    <style>
      :root {
        color-scheme: only light;
        color-scheme: light only;
        --paper: #f7f1e8;
        --ink: #2a241c;
        --muted: #6b6258;
        --line: #d9cfc0;
        --sage: #4f6b57;
        --card: #fffaf3;
      }
      * { box-sizing: border-box; }
      body {
        margin: 0;
        min-height: 100vh;
        display: grid;
        place-items: center;
        padding: 2rem 1.25rem;
        font-family: "Source Sans 3", system-ui, sans-serif;
        color: var(--ink);
        background:
          radial-gradient(circle at top left, rgba(79, 107, 87, 0.12), transparent 40%),
          radial-gradient(circle at bottom right, rgba(192, 38, 94, 0.08), transparent 35%),
          var(--paper);
      }
      .card {
        width: min(100%, 34rem);
        background: var(--card);
        border: 1px solid var(--line);
        border-radius: 1.25rem;
        padding: 2rem 1.75rem;
        box-shadow: 0 18px 50px rgba(42, 36, 28, 0.08);
      }
      .eyebrow {
        margin: 0 0 0.75rem;
        font-size: 0.75rem;
        letter-spacing: 0.22em;
        text-transform: uppercase;
        color: var(--sage);
        font-weight: 600;
      }
      h1 {
        margin: 0;
        font-family: "Playfair Display", Georgia, serif;
        font-size: clamp(1.75rem, 4vw, 2.25rem);
        line-height: 1.15;
      }
      p {
        margin: 1rem 0 0;
        color: var(--muted);
        line-height: 1.6;
      }
      .actions {
        display: flex;
        flex-wrap: wrap;
        gap: 0.75rem;
        margin-top: 1.75rem;
      }
      a {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-height: 2.75rem;
        padding: 0 1.1rem;
        border-radius: 999px;
        text-decoration: none;
        font-weight: 600;
        font-size: 0.95rem;
      }
      .primary {
        background: var(--sage);
        color: white;
      }
      .secondary {
        border: 1px solid var(--line);
        color: var(--ink);
        background: transparent;
      }
      .status {
        display: inline-flex;
        align-items: center;
        gap: 0.4rem;
        margin-top: 1.25rem;
        padding: 0.45rem 0.75rem;
        border-radius: 999px;
        font-size: 0.85rem;
        font-weight: 600;
        background: ${failed ? 'rgba(185, 28, 28, 0.08)' : 'rgba(79, 107, 87, 0.12)'};
        color: ${failed ? '#991b1b' : 'var(--sage)'};
      }
    </style>
  </head>
  <body>
    <main class="card">
      <p class="eyebrow">J &amp; M · Spotify</p>
      <h1>${escapeHtml(headline)}</h1>
      <div class="status">${failed ? 'Fehler' : authorized ? 'Erfolgreich' : 'Bereit'}</div>
      <p>${escapeHtml(detail)}</p>
      ${playlistLabel ? `<p><strong>Playlist:</strong> ${escapeHtml(playlistLabel)}</p>` : ''}
      <div class="actions">
        <a class="primary" href="/de/song-wishes">Zu den Songwünschen</a>
        <a class="secondary" href="/admin?tab=spotify">Admin</a>
      </div>
    </main>
  </body>
</html>`)
}
