import { useMemo } from 'react'
import { initialState } from '../lib/configState'
import { calculate } from '../lib/calc'
import { useFormat } from '../lib/format'
import { useRouter } from '../lib/useRouter'

const COPY = {
  nl: {
    title: (total: string) => `Zo ziet ${total} eruit`,
    source: 'Voorbeeld: rondreis door Europa, uit de configurator. Geen los verzonnen cijfers.',
  },
  en: {
    title: (total: string) => `What ${total} looks like`,
    source: 'Example: touring Europe, from the configurator. These figures are calculated, not invented.',
  },
}

/** Device bars for the daily-use guide. Numbers come from the tour profile. */
export function TourUseBars() {
  const { locale } = useRouter()
  const { fmt } = useFormat()
  const t = COPY[locale]
  const lines = useMemo(() => {
    const result = calculate(initialState('tour'), locale)
    return {
      total: result.dailyWh,
      rows: [...result.lines].sort((a, b) => b.wh - a.wh),
    }
  }, [locale])
  const max = lines.rows[0]?.wh || 1
  const total = `${fmt(lines.total)} Wh`

  return (
    <figure className="example-bars">
      <h3>{t.title(total)}</h3>
      <p className="source-line">{t.source}</p>
      {lines.rows.map((row) => (
        <div className="example-bar" key={row.id}>
          <span>{row.name}</span>
          <span className="example-bar-track" aria-hidden="true">
            <i style={{ width: `${(row.wh / max) * 100}%` }} />
          </span>
          <em>
            {fmt(row.wh)} Wh
          </em>
        </div>
      ))}
    </figure>
  )
}
