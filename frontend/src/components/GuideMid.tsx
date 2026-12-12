import { Link } from '../lib/router'
import { useRouter } from '../lib/useRouter'

const COPY = {
  nl: {
    title: 'Reken het uit voor jouw camper',
    body: 'Je apparaten, jouw reismaanden, één uitkomst.',
  },
  en: {
    title: 'Run the numbers for your camper',
    body: 'Your appliances, your travel months, one result.',
  },
}

/** Mid-article card. The button label is the guide’s own next step. */
export function GuideMid({ href, label }: { href: string; label: string }) {
  const { locale } = useRouter()
  const t = COPY[locale]
  return (
    <aside className="guide-mid">
      <div>
        <b>{t.title}</b>
        <span>{t.body}</span>
      </div>
      <Link href={href} className="btn btn-primary">
        {label}
      </Link>
    </aside>
  )
}
