import {
  CalendarHeart,
  Camera,
  HeartHandshake,
  MapPinned,
  MessageCircleHeart,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { FadeIn } from './FadeIn'

const icons: Record<string, LucideIcon> = {
  rsvp: CalendarHeart,
  location: MapPinned,
  story: HeartHandshake,
  guestbook: MessageCircleHeart,
  party: Users,
  gallery: Camera,
}

type Card = {
  key: keyof typeof icons
  href: string
  title: string
  body: string
}

export function QuickLinks({ title, cards }: { title: string; cards: Card[] }) {
  return (
    <section className="container-page py-12">
      <h2 className="mb-8 text-center font-display text-3xl">{title}</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card, index) => {
          const Icon = icons[card.key]
          return (
            <FadeIn key={card.key} delay={index * 0.05}>
              <a
                href={card.href}
                className="block h-full rounded-2xl border border-line bg-white p-6 transition hover:-translate-y-0.5 hover:border-sage/40 hover:shadow-md"
              >
                <Icon className="mb-4 size-6 text-sage" aria-hidden />
                <h3 className="font-display text-2xl">{card.title}</h3>
                <p className="mt-2 text-ink-muted">{card.body}</p>
              </a>
            </FadeIn>
          )
        })}
      </div>
    </section>
  )
}
