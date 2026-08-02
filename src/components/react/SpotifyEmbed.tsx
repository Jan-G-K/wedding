export function SpotifyEmbed({ url, title }: { url: string; title: string }) {
  return (
    <iframe
      title={title}
      src={url}
      className="h-80 w-full rounded-xl border-0"
      allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
      loading="lazy"
    />
  )
}
