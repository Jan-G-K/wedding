import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react'
import { useRef, type ReactNode } from 'react'

export function LandingHero({
  imageSrc,
  imageAlt,
  children,
  imageFit = 'cover',
}: {
  imageSrc: string
  imageAlt: string
  children: ReactNode
  /** Prefer contain when the asset has important centered text (e.g. og cover). */
  imageFit?: 'cover' | 'contain'
}) {
  const ref = useRef<HTMLElement>(null)
  const reduceMotion = useReducedMotion()
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start start', 'end start'],
  })
  const y = useTransform(scrollYProgress, [0, 1], reduceMotion ? ['0%', '0%'] : ['0%', '18%'])
  const contentOpacity = useTransform(
    scrollYProgress,
    [0, 0.75],
    reduceMotion ? [1, 1] : [1, 0.25],
  )
  const contentY = useTransform(scrollYProgress, [0, 1], reduceMotion ? ['0%', '0%'] : ['0%', '10%'])

  return (
    <section
      ref={ref}
      className="landing-hero relative isolate -mt-16 min-h-[100svh] overflow-hidden text-[#f7f1e8]"
      aria-label={imageAlt}
    >
      <motion.div
        className="absolute inset-0 -z-30"
        style={{ y, backgroundColor: imageFit === 'contain' ? '#1a1814' : undefined }}
      >
        <img
          src={imageSrc}
          alt=""
          className={
            imageFit === 'contain'
              ? 'h-full w-full object-contain object-center'
              : 'h-[118%] w-full object-cover'
          }
          fetchPriority="high"
          aria-hidden
        />
      </motion.div>

      <div
        className="absolute inset-0 -z-20"
        style={{
          background:
            imageFit === 'contain'
              ? 'linear-gradient(180deg, rgba(12, 22, 18, 0.15) 0%, rgba(18, 30, 26, 0.05) 40%, rgba(250, 248, 245, 0.35) 78%, rgba(250, 248, 245, 1) 100%)'
              : 'radial-gradient(ellipse 70% 50% at 70% 40%, rgba(255, 220, 160, 0.22), transparent 55%), linear-gradient(180deg, rgba(12, 22, 18, 0.45) 0%, rgba(18, 30, 26, 0.22) 38%, rgba(22, 34, 30, 0.35) 62%, rgba(250, 248, 245, 0.55) 82%, rgba(250, 248, 245, 1) 100%)',
        }}
      />
      <div
        className="pointer-events-none absolute inset-0 -z-10 opacity-35"
        style={{
          backgroundImage:
            'radial-gradient(rgba(255,255,255,0.09) 0.6px, transparent 0.6px)',
          backgroundSize: '3px 3px',
          maskImage: 'linear-gradient(180deg, black 0%, transparent 68%)',
        }}
      />

      <div
        className="landing-hero__glow pointer-events-none absolute -z-10 size-[42vw] max-w-[520px] rounded-full blur-3xl"
        style={{
          top: '18%',
          right: '12%',
          background:
            'radial-gradient(circle, rgba(255, 214, 150, 0.38) 0%, transparent 70%)',
        }}
        aria-hidden
      />

      <motion.div
        className={
          imageFit === 'contain'
            ? 'container-page relative flex min-h-[100svh] flex-col items-center justify-end px-4 pb-24 pt-28 text-center'
            : 'container-page relative flex min-h-[100svh] flex-col items-center justify-center px-4 pb-28 pt-28 text-center'
        }
        style={{ opacity: contentOpacity, y: contentY }}
      >
        <div className="landing-hero__content max-w-3xl">{children}</div>
      </motion.div>

      <div className="landing-hero__cue pointer-events-none absolute bottom-8 left-1/2 -translate-x-1/2" aria-hidden>
        <div className="h-8 w-px bg-gradient-to-b from-transparent via-[#f7f1e8]/80 to-transparent" />
      </div>

      <style>{`
        .landing-hero__content {
          animation: landing-hero-in 0.95s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .landing-hero__glow {
          animation: landing-glow 10s ease-in-out infinite;
        }
        .landing-hero__cue {
          animation: landing-cue 2.2s ease-in-out 1.1s infinite;
          opacity: 0.7;
        }
        @keyframes landing-hero-in {
          from { opacity: 0; transform: translateY(1.5rem); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes landing-glow {
          0%, 100% { opacity: 0.45; transform: scale(1); }
          50% { opacity: 0.8; transform: scale(1.06); }
        }
        @keyframes landing-cue {
          0%, 100% { transform: translate(-50%, 0); }
          50% { transform: translate(-50%, 6px); }
        }
        @media (prefers-reduced-motion: reduce) {
          .landing-hero__content,
          .landing-hero__glow,
          .landing-hero__cue {
            animation: none;
          }
        }
      `}</style>
    </section>
  )
}
