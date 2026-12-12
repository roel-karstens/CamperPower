import { useMemo } from 'react'
import { homeCopy } from '../i18n/homeCopy'
import { BatteryDays } from './charts'
import { initialState } from '../lib/configState'
import { calculate } from '../lib/calc'
import { useFormat } from '../lib/format'
import { useRouter } from '../lib/useRouter'

/** Live example of the result, labelled as an example. Figures come from the tour profile. */
export function ExampleOutcome() {
  const { locale } = useRouter()
  const t = homeCopy(locale)
  const { fmt, fmt1 } = useFormat()
  const result = useMemo(() => calculate(initialState('tour'), locale), [locale])
  const days = result.battery.daysWithoutCharging
  const unit = t.day(days === 1 ? 1 : 2)
  const shown = Number.isFinite(days) ? fmt1(days) : '–'

  return (
    <figure className="example-shot">
      <div className="example-shot-card">
        <p className="eyebrow">{t.exampleEyebrow}</p>
        <p className="example-shot-title">{t.exampleHeadline(shown, unit)}</p>
        <BatteryDays usableWh={result.battery.usableWh} dailyWh={result.dailyWh} />
        <dl className="glossary">
          <div>
            <dt>{fmt(result.dailyWh)} Wh</dt>
            <dd>{t.glossUse}</dd>
          </div>
          <div>
            <dt>{fmt(result.battery.ah)} Ah</dt>
            <dd>{t.glossBattery}</dd>
          </div>
          <div>
            <dt>{fmt(result.solar.wp)} Wp</dt>
            <dd>{t.glossSolar}</dd>
          </div>
        </dl>
      </div>
      <figcaption>
        {t.exampleCaption}
        <span className="source-line">{t.exampleSource}</span>
      </figcaption>
    </figure>
  )
}
