import { Photo } from '../components/Photo'
import { Eyebrow } from '../components/ui'
import { useGuides } from '../data/guides'
import type { Locale } from '../i18n/locale'
import { usePageMeta } from '../lib/meta'
import { Link } from '../lib/router'
import { useRouter } from '../lib/useRouter'
import { NotFoundPage } from './Info'

const PAGE = {
  nl: {
    metaTitle: 'Gidsen over stroom in je camper',
    meta: 'Korte, heldere gidsen over accu’s, zonnepanelen, DC-DC-laders, kabels en veilig installeren in je camper.',
    eyebrow: 'Gidsen',
    title: 'Begrijp wat je koopt',
    lead: 'Korte gidsen zonder jargon, met de getallen erbij.',
    minutes: (n: number) => `${n} min lezen`,
    read: 'Lees de gids',
    startHere: 'Begin hier',
    short: 'Kort antwoord',
    crumbs: 'Kruimelpad',
    nextLabel: 'Volgende gids',
    asideTitle: 'Reken het uit voor jouw camper',
    asideBody: 'Van je verbruik tot de dikte van je kabels: alles op basis van jouw situatie.',
    missingTitle: 'Gids niet gevonden',
    topics: [
      {
        title: 'Daarna',
        text: '',
        slugs: ['zonnepanelen-op-je-camper', 'lifepo4-of-agm', 'powerstation-of-vaste-installatie'],
      },
      {
        title: 'Laden en overstappen',
        text: '',
        slugs: ['dc-dc-lader', 'lithium-op-oude-ebl'],
      },
      {
        title: 'Installeren',
        text: '',
        slugs: ['kabels-en-zekeringen', 'veilig-installeren'],
      },
    ],
  },
  en: {
    metaTitle: 'Guides to camper electrics',
    meta: 'Short, plain guides to batteries, solar, DC-DC chargers, cables and installing a camper system safely.',
    eyebrow: 'Guides',
    title: 'Understand what you are buying',
    lead: 'Short guides, no jargon, with the numbers alongside.',
    minutes: (n: number) => `${n} min read`,
    read: 'Read the guide',
    startHere: 'Start here',
    short: 'Short answer',
    crumbs: 'Breadcrumb',
    nextLabel: 'Next guide',
    asideTitle: 'Run the numbers for your camper',
    asideBody: 'From daily use to cable thickness, based on how you travel.',
    missingTitle: 'Guide not found',
    topics: [
      {
        title: 'Then',
        text: '',
        slugs: ['zonnepanelen-op-je-camper', 'lifepo4-of-agm', 'powerstation-of-vaste-installatie'],
      },
      {
        title: 'Charging and switching',
        text: '',
        slugs: ['dc-dc-lader', 'lithium-op-oude-ebl'],
      },
      {
        title: 'Installing',
        text: '',
        slugs: ['kabels-en-zekeringen', 'veilig-installeren'],
      },
    ],
  },
} satisfies Record<Locale, unknown>

export function GuidesPage() {
  const { locale } = useRouter()
  const t = PAGE[locale]
  const guides = useGuides()
  usePageMeta(t.metaTitle, t.meta)
  const featured = guides.find((g) => g.slug === 'verbruik-berekenen')
  return (
    <div className="wrap page">
      <header className="page-head">
        <Eyebrow>{t.eyebrow}</Eyebrow>
        <h1>{t.title}</h1>
        <p className="lead">{t.lead}</p>
      </header>
      {featured && (
        <Link href={`/gidsen/${featured.slug}`} className="guide-feature">
          {featured.image && <Photo image={featured.image} sizes="(min-width: 900px) 50vw, 100vw" className="guide-feature-photo" />}
          <span className="guide-feature-text">
            <span className="eyebrow">
              {t.startHere} · {t.minutes(featured.minutes)}
            </span>
            <span className="guide-feature-title">{featured.title}</span>
            <span className="card-text">{featured.summary}</span>
            <span className="card-cta">{t.read} →</span>
          </span>
        </Link>
      )}
      {t.topics.map((topic) => (
        <section key={topic.title} className="guide-topic" aria-labelledby={`topic-${topic.slugs[0]}`}>
          <h2 id={`topic-${topic.slugs[0]}`} className="guide-group">
            {topic.title}
          </h2>
          <div className="guide-photo-grid">
            {topic.slugs.map((slug) => {
              const g = guides.find((x) => x.slug === slug)
              if (!g) return null
              return (
                <Link key={g.slug} href={`/gidsen/${g.slug}`} className="guide-photo-card">
                  {g.image && <Photo image={g.image} sizes="(min-width: 900px) 30vw, 50vw" className="guide-photo-card-img" />}
                  <span>
                    <b>{g.title}</b>
                    <span>{t.minutes(g.minutes)}</span>
                  </span>
                </Link>
              )
            })}
          </div>
        </section>
      ))}
    </div>
  )
}

export function GuidePage({ slug }: { slug: string }) {
  const { locale } = useRouter()
  const t = PAGE[locale]
  const guides = useGuides()
  const idx = guides.findIndex((g) => g.slug === slug)
  const guide = guides[idx]
  usePageMeta(guide?.title ?? t.missingTitle, guide?.summary ?? '')
  if (!guide) return <NotFoundPage />
  const next = guides[(idx + 1) % guides.length]
  const Body = guide.body

  return (
    <div className="wrap page">
      <article className="article">
        <nav className="crumbs" aria-label={t.crumbs}>
          <Link href="/gidsen">{t.eyebrow}</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{guide.title}</span>
        </nav>
        <header className="guide-top">
          <div>
            <p className="card-meta">{t.minutes(guide.minutes)}</p>
            <h1>{guide.title}</h1>
            <p className="lead">{guide.summary}</p>
          </div>
          {guide.image && <Photo image={guide.image} sizes="(min-width: 900px) 42vw, 100vw" className="guide-top-photo" />}
        </header>
        <p className="guide-answer">
          <b>{t.short}</b>
          {guide.answer}
        </p>
        <div className="prose">
          <Body />
        </div>
        <nav className="article-next" aria-label={t.nextLabel}>
          <span className="muted small">{t.nextLabel}</span>
          <Link href={`/gidsen/${next.slug}`} className="text-link">
            {next.title} →
          </Link>
        </nav>
      </article>
    </div>
  )
}
