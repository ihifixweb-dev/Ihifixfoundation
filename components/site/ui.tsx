import Image from 'next/image'
import Link from 'next/link'
import { ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'

export function Container({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn('wrap', className)}>{children}</div>
}

/** Wraps each word for the headline rise. Keeps the spaces so text reads and wraps normally. */
export function Words({ text, start = 0 }: { text: string; start?: number }) {
  const words = text.split(' ')
  return (
    <>
      {words.map((word, i) => (
        <span key={`${word}-${i}`}>
          <span className="w" style={{ '--d': Math.min(start + i, 15) } as React.CSSProperties}>
            <span>{word}</span>
          </span>
          {i < words.length - 1 ? ' ' : null}
        </span>
      ))}
    </>
  )
}

export function Eyebrow({ children, className }: { children: React.ReactNode; className?: string }) {
  return <p className={cn('eyebrow', className)}>{children}</p>
}

/** Section head: eyebrow and h2 on the left, lead (and an optional link) on the right from 900px. */
export function SectionHead({
  eyebrow,
  title,
  intro,
  action,
  id,
  className,
}: {
  eyebrow?: string
  title: string
  intro?: string
  action?: React.ReactNode
  id?: string
  className?: string
}) {
  return (
    <div className={cn('head-row', className)}>
      <div>
        {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
        <h2 id={id}>
          <Words text={title} />
        </h2>
      </div>
      {(intro || action) && (
        <div className="head-aside">
          {intro && <p className="lead">{intro}</p>}
          {action}
        </div>
      )}
    </div>
  )
}

/** Stacked heading for narrow columns (forms, two-column layouts). */
export function SectionHeading({
  eyebrow,
  title,
  intro,
  className,
}: {
  eyebrow?: string
  title: string
  intro?: string
  className?: string
}) {
  return (
    <div className={cn('flex max-w-2xl flex-col', className)}>
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      <h2>
        <Words text={title} />
      </h2>
      {intro && <p className="lead">{intro}</p>}
    </div>
  )
}

export function PageHero({
  title,
  accent,
  intro,
  crumbs,
  art,
  motif = 'growth',
  children,
}: {
  title: string
  /** Optional second headline line, set in brand orange on its own line. */
  accent?: string
  intro?: string
  crumbs: { label: string; href?: string }[]
  art?: {
    src: string
    alt: string
    position?: string
    inset?: { src: string; alt: string; position?: string }
  }
  /** Report chart shown beside the title on wide screens when there is no photo. Pass false to hide. */
  motif?: MotifKind | false
  children?: React.ReactNode
}) {
  const titleWords = title.split(' ').length
  const showMotif = !art && motif !== false
  return (
    <section className="page-hero has-pattern pattern-light">
      <div className={cn('wrap page-hero-grid', art && 'has-art', showMotif && 'has-motif')}>
        <div>
          <nav aria-label="Breadcrumb">
            <ol className="loc">
              <li>
                <Link href="/">Home</Link>
              </li>
              {crumbs.map((c) => (
                <li key={c.label} className="flex items-center gap-2">
                  <ChevronRight aria-hidden="true" />
                  {c.href ? <Link href={c.href}>{c.label}</Link> : <span aria-current="page">{c.label}</span>}
                </li>
              ))}
            </ol>
          </nav>
          <h1 className="max-w-[16em]">
            <Words text={title} />
            {accent && (
              <>
                {' '}
                <em>
                  <Words text={accent} start={titleWords} />
                </em>
              </>
            )}
          </h1>
          {intro && <p className="lead">{intro}</p>}
          {children && <div className="btn-row">{children}</div>}
        </div>
        {art && (
          <div className={cn('page-hero-media', art.inset && 'has-inset')}>
            <div className="page-hero-art" data-parallax="0.1">
              <Image
                src={art.src}
                alt={art.alt}
                fill
                priority
                sizes="(min-width: 900px) 40vw, 100vw"
                className={cn('object-cover', art.position)}
              />
            </div>
            {art.inset && (
              <div className="page-hero-inset">
                <Image
                  src={art.inset.src}
                  alt={art.inset.alt}
                  fill
                  sizes="(min-width: 900px) 18vw, 45vw"
                  className={cn('object-cover', art.inset.position)}
                />
              </div>
            )}
          </div>
        )}
        {showMotif && (
          <div className="page-hero-motif" aria-hidden="true">
            <InsightMotif kind={motif} />
          </div>
        )}
      </div>
    </section>
  )
}

/** Curve shapes for the header chart, one value per year (0 = baseline, 1 = top). Pages pick one so they differ. */
const MOTIF_SERIES = {
  growth: [0.16, 0.25, 0.31, 0.29, 0.46, 0.57, 0.68, 0.81, 0.94],
  surge: [0.12, 0.15, 0.2, 0.26, 0.34, 0.46, 0.61, 0.78, 0.95],
  steady: [0.2, 0.28, 0.35, 0.43, 0.5, 0.58, 0.67, 0.78, 0.92],
  wave: [0.18, 0.33, 0.29, 0.44, 0.4, 0.58, 0.54, 0.74, 0.93],
  climb: [0.14, 0.19, 0.34, 0.36, 0.5, 0.53, 0.7, 0.75, 0.94],
}
export type MotifKind = keyof typeof MOTIF_SERIES
const MOTIF_YEARS = [2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025]
/** The line draws over 2.2 s from 0.45 s on cubic-bezier(0.45, 0, 0.25, 1); these must match globals.css. */
const DRAW = { delay: 450, duration: 2200, ease: [0.45, 0, 0.25, 1] as const }

/** Time (0–1) at which the draw easing reaches `progress`, so each point can land exactly as the line arrives. */
function drawTimeFor(progress: number) {
  const [x1, y1, x2, y2] = DRAW.ease
  const bez = (t: number, a: number, b: number) => 3 * a * t * (1 - t) ** 2 + 3 * b * t ** 2 * (1 - t) + t ** 3
  let lo = 0
  let hi = 1
  for (let k = 0; k < 24; k++) {
    const t = (lo + hi) / 2
    if (bez(t, y1, y2) < progress) lo = t
    else hi = t
  }
  return bez((lo + hi) / 2, x1, x2)
}

/**
 * Header chart from the design flow: gridlines settle, the line draws left to right over 2 s with its shaded area
 * following, each year's point lands as the line reaches it, the red end point arrives last, then it holds still.
 * Decorative only (no real data), so it is hidden from assistive tech.
 */
export function InsightMotif({ kind = 'growth', className }: { kind?: MotifKind; className?: string }) {
  const values = MOTIF_SERIES[kind]
  const x = (i: number) => 24 + i * 52
  const y = (v: number) => 318 - v * 280
  const pts = values.map((v, i) => [x(i), y(v)] as const)
  const line = `M${pts.map(([px, py]) => `${px} ${py.toFixed(1)}`).join('L')}`
  const area = `${line}L${x(values.length - 1)} 318L${x(0)} 318Z`
  const last = pts.length - 1
  const fill = `motif-fill-${kind}`
  // Distance along the line to each point, as a share of the whole, turned into the moment the line reaches it.
  const run = pts.map((_, i) =>
    pts.slice(1, i + 1).reduce((sum, [px, py], k) => sum + Math.hypot(px - pts[k][0], py - pts[k][1]), 0),
  )
  const at = (i: number) => `${Math.round(DRAW.delay + DRAW.duration * drawTimeFor(run[i] / run[last]) - 60)}ms`
  return (
    <svg className={cn('motif', className)} viewBox="0 0 464 360" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={fill} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--navy)" stopOpacity="0.16" />
          <stop offset="1" stopColor="var(--navy)" stopOpacity="0.02" />
        </linearGradient>
      </defs>
      <path className="g" d="M0 38H464M0 118H464M0 198H464M0 278H464" />
      <path className="g base" d="M0 318H464" />
      <path className="area" d={area} fill={`url(#${fill})`} />
      <path className="ln" pathLength={1} d={line} />
      {pts.map(([px, py], i) =>
        i === last ? (
          <g key={i} className="pt-end" transform={`translate(${px} ${py.toFixed(1)})`}>
            <circle className="halo" r="13" />
            <circle className="pt end" r="7" style={{ '--at': at(i) } as React.CSSProperties} />
          </g>
        ) : (
          <circle
            key={i}
            className="pt"
            cx={px}
            cy={py.toFixed(1)}
            r="4.5"
            style={{ '--at': at(i) } as React.CSSProperties}
          />
        ),
      )}
      {MOTIF_YEARS.map((yr, i) =>
        i % 2 === 0 ? (
          <text
            key={yr}
            className="yr"
            x={x(i)}
            y="348"
            textAnchor={i === 0 ? 'start' : i === last ? 'end' : 'middle'}
            style={{ '--i': i / 2 } as React.CSSProperties}
          >
            {yr}
          </text>
        ) : null,
      )}
    </svg>
  )
}

type ButtonVariant = 'primary' | 'ghost' | 'ink' | 'light' | 'outline-light'

export function ButtonLink({
  href,
  children,
  variant = 'primary',
  size,
  className,
}: {
  href: string
  children: React.ReactNode
  variant?: ButtonVariant
  size?: 'sm'
  className?: string
}) {
  return (
    <Link href={href} className={cn('btn', `btn-${variant}`, size === 'sm' && 'btn-sm', className)}>
      {children}
    </Link>
  )
}

export function TextLink({
  href,
  children,
  className,
}: {
  href: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <Link href={href} className={cn('link-arrow', className)}>
      {children}
    </Link>
  )
}

export function Initials({
  initials,
  name,
  size = 'md',
  photo,
}: {
  initials: string
  name: string
  size?: 'md' | 'lg'
  /** Portrait image; falls back to initials when absent. */
  photo?: string
}) {
  if (photo) {
    return (
      <span className={cn('avatar', size === 'lg' ? 'size-24' : 'size-16')}>
        <Image src={photo} alt={`Portrait of ${name}`} fill sizes="96px" className="object-cover object-[50%_18%]" />
      </span>
    )
  }
  return (
    <span
      role="img"
      aria-label={`Portrait placeholder for ${name}`}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full font-bold tracking-tight',
        size === 'lg'
          ? 'size-20 bg-primary text-lg text-primary-foreground'
          : 'size-12 bg-background text-base text-foreground',
      )}
    >
      {initials}
    </span>
  )
}

export function CtaBand({
  title,
  body,
  primary,
  secondary,
  spaced = false,
}: {
  title: string
  body: string
  primary: { label: string; href: string }
  secondary?: { label: string; href: string }
  /** Adds top spacing when the band follows a tinted or dark section. */
  spaced?: boolean
}) {
  return (
    <section className={cn('pb-20 md:pb-32', spaced && 'pt-20 md:pt-32')}>
      <div className="wrap">
        <div className="cta reveal-scale has-pattern spotlight">
          <div>
            <h2>
              <Words text={title} />
            </h2>
            <p>{body}</p>
          </div>
          <div className="btn-row">
            <ButtonLink href={primary.href} variant="light">
              {primary.label}
            </ButtonLink>
            {secondary && (
              <ButtonLink href={secondary.href} variant="outline-light">
                {secondary.label}
              </ButtonLink>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
