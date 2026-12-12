import { useMemo } from 'react'
import { ExampleOutcome } from '../components/ExampleOutcome'
import { GuideReel } from '../components/GuideReel'
import { CoverPhoto, Photo } from '../components/Photo'
import { Eyebrow } from '../components/ui'
import { useGuides } from '../data/guides'
import { IMAGES } from '../data/images'
import { homeCopy } from '../i18n/homeCopy'
import { monthNames } from '../i18n/months'
import { calculate } from '../lib/calc'
import { initialState } from '../lib/configState'
import { useFormat } from '../lib/format'
import { usePageMeta } from '../lib/meta'
import { Link } from '../lib/router'
import { useRouter } from '../lib/useRouter'
import { NL_IRRADIATION, PERFORMANCE_RATIO } from '../lib/solar'

export function HomePage() {
  const { locale } = useRouter()
  const t = homeCopy(locale)
  const { fmt, fmt1 } = useFormat()
  const guides = useGuides()
  const months = monthNames(locale)
  usePageMeta(t.metaTitle, t.meta)
  const example = useMemo(() => calculate(initialState('tour'), locale), [locale])
  const maxH = Math.max(...NL_IRRADIATION)
  const july = 100 * NL_IRRADIATION[6] * PERFORMANCE_RATIO
  const december = 100 * NL_IRRADIATION[11] * PERFORMANCE_RATIO

  return (
    <>
      <section className="hero-bleed">
        <CoverPhoto image={IMAGES.hero} className="hero-media" priority sizes="100vw" />
        <div className="hero-scrim" aria-hidden="true" />
        <div className="hero-copy">
          <Eyebrow>{t.eyebrow}</Eyebrow>
          <h1>{t.h1}</h1>
          <p className="lead">{t.lead}</p>
          <div className="hero-actions">
            <Link href="/configurator" className="btn btn-primary btn-lg">
              {t.cta}
            </Link>
          </div>
          <p className="hero-begin">
            <span>{t.beginQ}</span> <Link href="/gidsen/verbruik-berekenen">{t.beginA}</Link>
          </p>
          <ul className="hero-proof">
            {t.proof.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section" aria-labelledby="h-get">
        <div className="wrap home-split">
          <div>
            <Eyebrow>{t.getEyebrow}</Eyebrow>
            <h2 id="h-get">{t.getTitle}</h2>
            <ol className="get-list">
              {t.gets.map((item) => (
                <li key={item.h}>
                  <b>{item.h}</b>
                  <span>{item.p}</span>
                </li>
              ))}
            </ol>
          </div>
          <ExampleOutcome />
        </div>
      </section>

      <section className="section section-tint" aria-labelledby="h-routes">
        <div className="wrap route-wrap">
          <Eyebrow>{t.routesEyebrow}</Eyebrow>
          <h2 id="h-routes" className="sr-only">
            {t.startTitle}
          </h2>
          <div className="route-list">
            {t.entries.map((e) => (
              <Link key={e.href} href={e.href} className="route">
                <b>{e.q}</b>
                <span>{e.a}</span>
                <i>
                  {e.cta} →
                </i>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="band" aria-labelledby="h-days">
        <CoverPhoto image={IMAGES.night} className="band-media" sizes="100vw" />
        <div className="band-scrim" aria-hidden="true" />
        <div className="wrap band-copy">
          <Eyebrow>{t.offgrid}</Eyebrow>
          <p className="band-stat" id="h-days">
            {fmt1(example.battery.daysWithoutCharging)} {t.daysAfter}
          </p>
          <p>{t.daysBody}</p>
        </div>
      </section>

      <section className="section" aria-labelledby="h-sun">
        <div className="wrap split">
          <div>
            <Eyebrow>{t.sunEyebrow}</Eyebrow>
            <h2 id="h-sun">{t.sunTitle}</h2>
            <dl className="stats">
              <div className="is-mark">
                <dt>{t.july}</dt>
                <dd>{fmt(july)} Wh</dd>
              </div>
              <div>
                <dt>{t.december}</dt>
                <dd>{fmt(december)} Wh</dd>
              </div>
            </dl>
            <p>{t.sunBody}</p>
            <p className="source-line">
              {t.sunSource} <Link href="/methode">{t.method}</Link>.
            </p>
          </div>
          <Photo image={IMAGES.solarRoof} sizes="(min-width: 960px) 46vw, 100vw" />
        </div>
        <div className="wrap">
          <figure className="sun-bars" aria-label={t.sunChart}>
            {NL_IRRADIATION.map((h, i) => (
              <div key={i} className="sun-row">
                <span className="sun-month">{months.short[i]}</span>
                <span className="sun-track">
                  <span className="sun-fill" style={{ width: `${(h / maxH) * 100}%` }} />
                </span>
                <span className="sun-val num">{fmt(100 * h * PERFORMANCE_RATIO)} Wh</span>
              </div>
            ))}
          </figure>
        </div>
      </section>

      <section className="section section-tint" aria-labelledby="h-how">
        <div className="wrap split split-photo">
          <Photo image={IMAGES.interior} sizes="(min-width: 960px) 40vw, 100vw" />
          <div>
            <Eyebrow>{t.howEyebrow}</Eyebrow>
            <h2 id="h-how">{t.howTitle}</h2>
            <ol className="steps">
              {t.steps.map((step) => (
                <li key={step.h}>
                  <h3>{step.h}</h3>
                  <p>{step.p}</p>
                </li>
              ))}
            </ol>
            <Link href="/methode" className="text-link">
              {t.howLink} →
            </Link>
          </div>
        </div>
      </section>

      <section className="band" aria-labelledby="h-nl">
        <CoverPhoto image={IMAGES.forest} className="band-media" sizes="100vw" />
        <div className="band-scrim" aria-hidden="true" />
        <div className="wrap band-copy">
          <p className="band-title" id="h-nl">
            {t.placeTitle}
          </p>
          <p>{t.placeBody}</p>
          <Link href="/methode" className="text-link">
            {t.placeLink} →
          </Link>
        </div>
      </section>

      <section className="section" aria-labelledby="h-guides">
        <div className="wrap">
          <div className="section-head row">
            <div>
              <h2 id="h-guides">{t.guidesTitle}</h2>
              <p>{t.guidesLead}</p>
            </div>
            <Link href="/gidsen" className="text-link">
              {t.allGuides} →
            </Link>
          </div>
          <GuideReel
            guides={guides}
            minutes={t.minutes}
            label={t.reelLabel}
            prevLabel={t.reelPrev}
            nextLabel={t.reelNext}
          />
        </div>
      </section>

      <section className="band" aria-labelledby="h-cta">
        <CoverPhoto image={IMAGES.vintage} className="band-media" sizes="100vw" />
        <div className="band-scrim" aria-hidden="true" />
        <div className="wrap band-copy">
          <h2 id="h-cta">{t.ctaTitle}</h2>
          <p>{t.ctaBody}</p>
          <Link href="/configurator" className="btn btn-primary btn-lg">
            {t.cta}
          </Link>
        </div>
      </section>
    </>
  )
}
