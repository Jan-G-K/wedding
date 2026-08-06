import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react'
import { useRef, type ReactNode } from 'react'

type BrandCopy = {
  partner1: string
  partner2: string
  subtitle: string
  date: string
}

export function LandingHero({
  imageSrc,
  imageAlt,
  brand,
  children,
}: {
  imageSrc: string
  imageAlt: string
  brand: BrandCopy
  children?: ReactNode
}) {
  const ref = useRef<HTMLElement>(null)
  const reduceMotion = useReducedMotion()
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start start', 'end start'],
  })
  const y = useTransform(scrollYProgress, [0, 1], reduceMotion ? ['0%', '0%'] : ['0%', '10%'])

  return (
    <section
      ref={ref}
      className="landing-hero relative isolate -mt-16 overflow-hidden text-[#f7f1e8]"
      aria-label={imageAlt}
    >
      <motion.div className="landing-hero__media absolute inset-0 -z-30" style={{ y }}>
        <img
          src={imageSrc}
          alt=""
          className="landing-hero__img"
          fetchPriority="high"
          decoding="async"
          aria-hidden
        />
      </motion.div>

      <div className="landing-hero__veil absolute inset-0 -z-20" aria-hidden />
      <div className="landing-hero__grain pointer-events-none absolute inset-0 -z-10" aria-hidden />

      <div className="landing-hero__brand">
        <p className="landing-hero__name">{brand.partner1}</p>
        <p className="landing-hero__amp" aria-hidden="true">
          &
        </p>
        <p className="landing-hero__name">{brand.partner2}</p>
        <div className="landing-hero__rule" aria-hidden="true" />
        <p className="landing-hero__subtitle">{brand.subtitle}</p>
        <p className="landing-hero__date">{brand.date}</p>
      </div>

      {children ? (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 pb-20 pt-8">
          <div className="container-page mx-auto max-w-3xl px-4 text-center">{children}</div>
        </div>
      ) : null}

      <div className="landing-hero__cue pointer-events-none absolute bottom-7 left-1/2" aria-hidden>
        <span className="landing-hero__cue-line" />
      </div>

      <style>{`
        .landing-hero {
          min-height: 100svh;
          background: #15201c;
        }

        .landing-hero__media {
          background: #15201c;
        }

        .landing-hero__img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          /* Crop past baked landscape titles; mobile uses the stacked HTML brand instead */
          object-position: center 64%;
        }

        .landing-hero__veil {
          background:
            radial-gradient(ellipse 90% 55% at 50% 36%, rgba(255, 220, 160, 0.12), transparent 60%),
            linear-gradient(
              180deg,
              rgba(12, 22, 18, 0.55) 0%,
              rgba(12, 22, 18, 0.42) 28%,
              rgba(18, 30, 26, 0.45) 55%,
              rgba(250, 248, 245, 0.55) 86%,
              rgba(250, 248, 245, 1) 100%
            );
        }

        .landing-hero__grain {
          opacity: 0.22;
          background-image: radial-gradient(rgba(255, 255, 255, 0.1) 0.55px, transparent 0.55px);
          background-size: 3px 3px;
          mask-image: linear-gradient(180deg, black 0%, transparent 65%);
        }

        .landing-hero__brand {
          position: absolute;
          inset: 0;
          z-index: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 5.5rem 1.25rem 6.5rem;
          text-align: center;
          animation: landing-brand-in 0.95s cubic-bezier(0.22, 1, 0.36, 1) both;
        }

        .landing-hero__name {
          margin: 0;
          font-family: var(--font-display), Georgia, serif;
          font-size: clamp(2.75rem, 14vw, 4.25rem);
          font-weight: 500;
          line-height: 0.95;
          letter-spacing: -0.03em;
          color: #f7f1e8;
          text-shadow: 0 2px 24px rgba(0, 0, 0, 0.35);
        }

        .landing-hero__amp {
          margin: 0.15rem 0;
          font-family: var(--font-display), Georgia, serif;
          font-size: clamp(1.5rem, 7vw, 2.1rem);
          font-weight: 400;
          line-height: 1;
          color: #e8d5b5;
          opacity: 0.92;
        }

        .landing-hero__rule {
          width: 3.5rem;
          height: 1px;
          margin: 1.15rem 0 0.95rem;
          background: linear-gradient(90deg, transparent, rgba(232, 213, 181, 0.9), transparent);
        }

        .landing-hero__subtitle {
          margin: 0;
          max-width: 18rem;
          font-size: 0.78rem;
          font-weight: 600;
          letter-spacing: 0.16em;
          text-transform: uppercase;
          color: #e8d5b5;
        }

        .landing-hero__date {
          margin: 0.65rem 0 0;
          font-size: 0.9rem;
          letter-spacing: 0.08em;
          color: rgba(247, 241, 232, 0.88);
        }

        .landing-hero__cue {
          z-index: 2;
          transform: translateX(-50%);
          animation: landing-cue 2.4s ease-in-out 1.1s infinite;
          opacity: 0.55;
        }

        .landing-hero__cue-line {
          display: block;
          width: 1px;
          height: 2.25rem;
          background: linear-gradient(180deg, transparent, rgba(247, 241, 232, 0.85), transparent);
        }

        @keyframes landing-brand-in {
          from {
            opacity: 0;
            transform: translateY(1rem);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes landing-cue {
          0%,
          100% {
            transform: translate(-50%, 0);
          }
          50% {
            transform: translate(-50%, 7px);
          }
        }

        /* Tablet+: show the full landscape artwork with baked-in names */
        @media (min-width: 768px) {
          .landing-hero__img {
            object-fit: contain;
            object-position: center center;
          }

          .landing-hero__veil {
            background: linear-gradient(
              180deg,
              rgba(12, 22, 18, 0.22) 0%,
              rgba(12, 22, 18, 0.02) 24%,
              rgba(12, 22, 18, 0.04) 60%,
              rgba(250, 248, 245, 0.5) 88%,
              rgba(250, 248, 245, 1) 100%
            );
          }

          .landing-hero__brand {
            display: none;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .landing-hero__brand,
          .landing-hero__cue {
            animation: none;
          }
        }
      `}</style>
    </section>
  )
}
