import { useEffect, useId, useMemo, useRef, useState, type RefObject } from 'react'
import { BatteryDays, DeviceBars, EnergyChart, SystemDiagram } from '../components/charts'
import { CheckItem, ChoiceCards, Eyebrow, NumberStepper, Segmented } from '../components/ui'
import {
  DEVICES,
  DRIVING_OPTIONS,
  HOOKUP_OPTIONS,
  PROFILES,
  defaultDevices,
  type DeviceDef,
  type DrivingPattern,
  type HookupPattern,
} from '../data/devices'
import { IMAGES, type ImageCredit } from '../data/images'
import { affiliateLinksFor } from '../data/markets'
import { deviceText, drivingText, groupTitle, hookupText, profileText } from '../i18n/catalog'
import { configCopy } from '../i18n/configCopy'
import { joinList } from '../i18n/locale'
import { monthNames } from '../i18n/months'
import { calculate, INVERTER_EFFICIENCY, LIFEPO4_DOD, MAX_DROP, type Result } from '../lib/calc'
import { clearStored, decodeShare, encodeShare, initialState, loadStored, store, type ConfigState } from '../lib/configState'
import { useFormat } from '../lib/format'
import { usePageMeta } from '../lib/meta'
import { Link } from '../lib/router'
import { useRouter } from '../lib/useRouter'
import { NL_IRRADIATION, PERFORMANCE_RATIO } from '../lib/solar'

type Qid =
  | 'profile'
  | 'season'
  | 'reserve'
  | 'devices'
  | 'drive'
  | 'hookup'
  | 'roof'
  | 'battery'
  | 'ah'
  | 'ebl'
  | 'euro'
  | 'cable'

const FLOW: { id: Qid; step: number }[] = [
  { id: 'profile', step: 0 },
  { id: 'season', step: 0 },
  { id: 'reserve', step: 0 },
  { id: 'devices', step: 1 },
  { id: 'drive', step: 2 },
  { id: 'hookup', step: 2 },
  { id: 'roof', step: 2 },
  { id: 'battery', step: 3 },
  { id: 'ah', step: 3 },
  { id: 'ebl', step: 3 },
  { id: 'euro', step: 3 },
  { id: 'cable', step: 3 },
]

/** Month sets already used by the travel profiles. Unknown uses the tour months (May–September). */
const SEASON_MONTHS = {
  summer: [4, 5, 6, 7, 8],
  shoulder: [2, 3, 4, 5, 6, 7, 8, 9],
  year: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
} as const

const PROFILE_IMAGE: Record<string, ImageCredit> = {
  weekend: IMAGES.dyke,
  tour: IMAGES.forest,
  offgrid: IMAGES.night,
  work: IMAGES.interior,
}

type Assumed = {
  season: boolean
  reserve: boolean
  devices: boolean
  drive: boolean
  hookup: boolean
  roof: boolean
  ah: boolean
  cable: boolean
}

const ASSUMED_OFF: Assumed = {
  season: false,
  reserve: false,
  devices: false,
  drive: false,
  hookup: false,
  roof: false,
  ah: false,
  cable: false,
}

function visibleFlow(state: ConfigState) {
  return FLOW.filter((q) => q.id !== 'ah' || state.existingBattery !== 'none')
}

function sameMonths(a: readonly number[], b: readonly number[]) {
  return a.length === b.length && a.every((m, i) => m === b[i])
}

function profileById(id: string) {
  return PROFILES.find((p) => p.id === id) ?? PROFILES.find((p) => p.id === 'tour') ?? PROFILES[0]
}

export function ConfiguratorPage() {
  const { search, navigate, locale } = useRouter()
  const t = configCopy(locale)
  usePageMeta(t.metaTitle, t.meta)
  const shared = useMemo(() => {
    const code = new URLSearchParams(search).get('s')
    return code ? decodeShare(code) : null
  }, [search])

  const [state, setState] = useState<ConfigState>(() => shared ?? loadStored() ?? initialState())
  const [qid, setQid] = useState<Qid | 'result'>(() => (shared ? 'result' : 'profile'))
  const [visited, setVisited] = useState(() => (shared ? 4 : 0))
  const [assumed, setAssumed] = useState<Assumed>(ASSUMED_OFF)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const firstRender = useRef(true)

  const { kwh } = useFormat()
  const result = useMemo(() => calculate(state, locale), [state, locale])
  const flow = visibleFlow(state)
  const active = qid === 'result' ? null : (flow.find((q) => q.id === qid) ?? flow[0])

  useEffect(() => store(state), [state])

  const goTo = (nextId: Qid | 'result') => {
    setQid(nextId)
    if (nextId === 'result') setVisited(4)
    else {
      const q = FLOW.find((x) => x.id === nextId)
      if (q) setVisited((v) => Math.max(v, q.step))
    }
  }

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    headingRef.current?.focus({ preventScroll: true })
    document.getElementById('configurator')?.scrollIntoView({ block: 'start' })
  }, [qid])

  const update = (patch: Partial<ConfigState>) => {
    setState((s) => ({ ...s, ...patch }))
    if (search) navigate('/configurator', { replace: true })
  }
  const mark = (key: keyof Assumed, on: boolean) => setAssumed((a) => ({ ...a, [key]: on }))

  const goMacro = (i: number) => {
    if (i > visited) return
    if (i >= 4) {
      goTo('result')
      return
    }
    const first = visibleFlow(state).find((q) => q.step === i)
    if (first) goTo(first.id)
  }

  const next = () => {
    if (!active) return
    const i = flow.findIndex((q) => q.id === active.id)
    if (i < 0 || i >= flow.length - 1) goTo('result')
    else goTo(flow[i + 1].id)
  }

  const back = () => {
    if (!active) {
      goTo(flow[flow.length - 1].id)
      return
    }
    const i = flow.findIndex((q) => q.id === active.id)
    if (i > 0) goTo(flow[i - 1].id)
  }

  const inStep = active ? flow.filter((q) => q.step === active.step) : []
  const qNum = active ? inStep.findIndex((q) => q.id === active.id) + 1 : 0
  const progress = qid === 'result' ? 1 : Math.max(0.08, (flow.findIndex((q) => q.id === active?.id) + 1) / (flow.length + 1))

  return (
    <div className="configurator" id="configurator">
      <div className="wrap">
        {qid !== 'result' && (
          <nav aria-label={t.stepsNav} className="progress">
            <ol>
              {t.steps.map((s, i) => (
                <li key={s} className={active && i === active.step ? 'is-current' : i < (active?.step ?? 4) ? 'is-done' : ''}>
                  <button type="button" onClick={() => goMacro(i)} disabled={i > visited} aria-current={active && i === active.step ? 'step' : undefined}>
                    <span className="progress-num">{active && i < active.step ? '✓' : i + 1}</span>
                    <span className="progress-label">{s}</span>
                  </button>
                </li>
              ))}
            </ol>
          </nav>
        )}

        {active ? (
          <div className="wizard wizard-single">
            <section className="wizard-main" aria-labelledby="step-title">
              <p className="q-step">{t.questionLine(active.step + 1, t.steps[active.step], qNum, inStep.length)}</p>
              <div className="q-bar" aria-hidden="true">
                <i style={{ width: `${progress * 100}%` }} />
              </div>
              <h1 id="step-title" ref={headingRef} tabIndex={-1} className="step-title">
                {questionTitle(active.id, t)}
              </h1>
              <Question
                id={active.id}
                state={state}
                update={update}
                assumed={assumed}
                mark={mark}
                result={result}
              />
              <div className="q-foot">
                <p className="q-live">
                  <span>{t.provisional}</span>
                  <strong>{kwh(result.dailyWh)}</strong>
                </p>
                <div className="wizard-nav">
                  {flow.findIndex((q) => q.id === active.id) > 0 ? (
                    <button type="button" className="btn btn-ghost" onClick={back}>
                      {t.back}
                    </button>
                  ) : (
                    <span />
                  )}
                  <button type="button" className="btn btn-primary btn-lg" onClick={next}>
                    {flow.findIndex((q) => q.id === active.id) === flow.length - 1 ? t.show : t.next} →
                  </button>
                </div>
                {flow.findIndex((q) => q.id === active.id) < flow.length - 1 && (
                  <button type="button" className="text-link" onClick={() => goTo('result')}>
                    {t.toResult}
                  </button>
                )}
              </div>
            </section>
          </div>
        ) : (
          <ResultView
            state={state}
            result={result}
            headingRef={headingRef}
            onEdit={(step) => {
              const first = visibleFlow(state).find((q) => q.step === step)
              goTo(first?.id ?? 'profile')
            }}
            onReset={() => {
              clearStored()
              setState(initialState())
              setAssumed(ASSUMED_OFF)
              setVisited(0)
              goTo('profile')
            }}
          />
        )}
      </div>
    </div>
  )
}

function questionTitle(id: Qid, t: ReturnType<typeof configCopy>) {
  switch (id) {
    case 'profile':
      return t.qProfile
    case 'season':
      return t.qSeason
    case 'reserve':
      return t.qReserve
    case 'devices':
      return t.qDevices
    case 'drive':
      return t.qDrive
    case 'hookup':
      return t.qHookup
    case 'roof':
      return t.qRoof
    case 'battery':
      return t.batteryLegend
    case 'ah':
      return t.qAh
    case 'ebl':
      return t.eblLegend
    case 'euro':
      return t.euroLegend
    case 'cable':
      return t.qCable
  }
}

function Question({
  id,
  state,
  update,
  assumed,
  mark,
  result,
}: {
  id: Qid
  state: ConfigState
  update: (patch: Partial<ConfigState>) => void
  assumed: Assumed
  mark: (key: keyof Assumed, on: boolean) => void
  result: Result
}) {
  const { locale } = useRouter()
  const t = configCopy(locale)
  const profile = profileById(state.profile)
  const defaults = initialState()

  if (id === 'profile') {
    return (
      <>
        <p className="lead">{t.qProfileLead}</p>
        <PhotoChoices
          legend={t.qProfile}
          value={state.profile}
          options={PROFILES.map((p) => {
            const label = profileText(p.id, locale, p)
            return { value: p.id, label: label.name, detail: label.summary, image: PROFILE_IMAGE[p.id] }
          })}
          onChange={(id) => {
            const p = PROFILES.find((x) => x.id === id)
            if (!p) return
            mark('season', false)
            mark('reserve', false)
            mark('devices', false)
            mark('drive', false)
            mark('hookup', false)
            update({
              profile: p.id,
              devices: defaultDevices(p.devices),
              months: [...p.months],
              reserveDays: p.reserveDays,
              driving: p.driving,
              hookup: p.hookup,
            })
          }}
        />
      </>
    )
  }

  if (id === 'season') return <SeasonQuestion state={state} update={update} assumed={assumed.season} mark={(on) => mark('season', on)} />

  if (id === 'reserve') {
    const fallback = profile.reserveDays
    const unit = t.day(fallback)
    return (
      <>
        <p className="lead">{t.qReserveLead}</p>
        <div className="day-picks" role="group" aria-label={t.qReserve}>
          {[1, 2, 3, 4, 5].map((d) => (
            <button
              key={d}
              type="button"
              className={!assumed.reserve && state.reserveDays === d ? 'is-on' : ''}
              aria-pressed={!assumed.reserve && state.reserveDays === d}
              onClick={() => {
                mark('reserve', false)
                update({ reserveDays: d, profile: 'custom' })
              }}
            >
              {d}
            </button>
          ))}
        </div>
        <p className="muted">{t.day(2)}</p>
        <UnknownRow
          selected={assumed.reserve}
          title={t.unknown}
          detail={t.reserveUnknownDetail(`${fallback} ${unit}`)}
          onSelect={() => {
            mark('reserve', true)
            update({ reserveDays: fallback, profile: 'custom' })
          }}
        />
      </>
    )
  }

  if (id === 'devices') {
    return (
      <DevicesQuestion
        state={state}
        update={update}
        result={result}
        assumed={assumed.devices}
        onUnknown={() => {
          mark('devices', true)
          update({ devices: defaultDevices(profile.devices), profile: state.profile === 'custom' ? 'custom' : state.profile })
        }}
        onEdit={() => mark('devices', false)}
      />
    )
  }

  if (id === 'drive') {
    const fallback = profile.driving
    const label = drivingText(fallback, locale, DRIVING_OPTIONS[fallback]).label
    return (
      <>
        <p className="lead">{t.driveHint}</p>
        <ChoiceCards<DrivingPattern>
          legend={t.qDrive}
          legendHidden
          options={(Object.keys(DRIVING_OPTIONS) as DrivingPattern[]).map((k) => {
            const text = drivingText(k, locale, DRIVING_OPTIONS[k])
            return { value: k, label: text.label, detail: text.detail }
          })}
          value={assumed.drive ? ('unused' as DrivingPattern) : state.driving}
          onChange={(v) => {
            mark('drive', false)
            update({ driving: v, profile: 'custom' })
          }}
        />
        <UnknownRow
          selected={assumed.drive}
          title={t.unknown}
          detail={t.unknownDetail(label)}
          onSelect={() => {
            mark('drive', true)
            update({ driving: fallback, profile: 'custom' })
          }}
        />
      </>
    )
  }

  if (id === 'hookup') {
    const fallback = profile.hookup
    const label = hookupText(fallback, locale, HOOKUP_OPTIONS[fallback]).label
    return (
      <>
        <ChoiceCards<HookupPattern>
          legend={t.qHookup}
          legendHidden
          options={(Object.keys(HOOKUP_OPTIONS) as HookupPattern[]).map((k) => {
            const text = hookupText(k, locale, HOOKUP_OPTIONS[k])
            return { value: k, label: text.label, detail: text.detail }
          })}
          value={assumed.hookup ? ('unused' as HookupPattern) : state.hookup}
          onChange={(v) => {
            mark('hookup', false)
            update({ hookup: v, profile: 'custom' })
          }}
        />
        <UnknownRow
          selected={assumed.hookup}
          title={t.unknown}
          detail={t.unknownDetail(label)}
          onSelect={() => {
            mark('hookup', true)
            update({ hookup: fallback, profile: 'custom' })
          }}
        />
      </>
    )
  }

  if (id === 'roof') {
    return (
      <>
        <p className="lead">{t.roofHint}</p>
        <Segmented
          legend={t.qRoof}
          legendHidden
          options={[200, 300, 400, 600, 800].map((v) => ({ value: v, label: `${v} Wp` }))}
          value={assumed.roof ? -1 : state.roofWp}
          onChange={(v) => {
            mark('roof', false)
            update({ roofWp: v })
          }}
        />
        <UnknownRow
          selected={assumed.roof}
          title={t.unknown}
          detail={t.roofUnknownDetail(String(defaults.roofWp))}
          onSelect={() => {
            mark('roof', true)
            update({ roofWp: defaults.roofWp })
          }}
        />
      </>
    )
  }

  if (id === 'battery') {
    return (
      <ChoiceCards
        legend={t.batteryLegend}
        legendHidden
        options={t.batteries}
        value={state.existingBattery}
        onChange={(v) => update({ existingBattery: v })}
      />
    )
  }

  if (id === 'ah') {
    return (
      <>
        <NumberStepper
          label={t.capacity}
          value={state.existingAh}
          min={20}
          max={1000}
          step={5}
          unit="Ah"
          onChange={(v) => {
            mark('ah', false)
            update({ existingAh: v })
          }}
        />
        <UnknownRow
          selected={assumed.ah}
          title={t.unknown}
          detail={t.ahUnknownDetail(String(defaults.existingAh))}
          onSelect={() => {
            mark('ah', true)
            update({ existingAh: defaults.existingAh })
          }}
        />
      </>
    )
  }

  if (id === 'ebl' || id === 'euro') {
    const tri = [
      { value: 'yes' as const, label: t.yes },
      { value: 'no' as const, label: t.no },
      { value: 'unknown' as const, label: t.unknown },
    ]
    const isEbl = id === 'ebl'
    return (
      <>
        <Segmented
          legend={isEbl ? t.eblLegend : t.euroLegend}
          legendHidden
          hint={isEbl ? t.eblHint : t.euroHint}
          options={tri}
          value={isEbl ? state.ebl : state.euro6}
          onChange={(v) => update(isEbl ? { ebl: v } : { euro6: v })}
        />
        {(isEbl ? state.ebl : state.euro6) === 'unknown' && (
          <p className="field-hint">{isEbl ? t.eblUnknownNote : t.euroUnknownNote}</p>
        )}
      </>
    )
  }

  return (
    <>
      <NumberStepper
        label={t.cableLabel}
        value={state.starterCableM}
        min={0.5}
        max={15}
        step={0.5}
        unit="m"
        onChange={(v) => {
          mark('cable', false)
          update({ starterCableM: v })
        }}
      />
      <UnknownRow
        selected={assumed.cable}
        title={t.unknown}
        detail={t.cableUnknownDetail(String(defaults.starterCableM))}
        onSelect={() => {
          mark('cable', true)
          update({ starterCableM: defaults.starterCableM })
        }}
      />
    </>
  )
}

function SeasonQuestion({
  state,
  update,
  assumed,
  mark,
}: {
  state: ConfigState
  update: (patch: Partial<ConfigState>) => void
  assumed: boolean
  mark: (on: boolean) => void
}) {
  const { locale } = useRouter()
  const t = configCopy(locale)
  const months = monthNames(locale)
  const maxH = Math.max(...NL_IRRADIATION)
  const [custom, setCustom] = useState(
    () => !assumed && !Object.values(SEASON_MONTHS).some((set) => sameMonths(state.months, set)),
  )

  const pick = (id: keyof typeof SEASON_MONTHS) => {
    mark(false)
    setCustom(false)
    update({ months: [...SEASON_MONTHS[id]], profile: 'custom' })
  }

  const toggleMonth = (m: number) => {
    mark(false)
    const has = state.months.includes(m)
    if (has && state.months.length === 1) return
    update({
      months: has ? state.months.filter((x) => x !== m) : [...state.months, m].sort((a, b) => a - b),
      profile: 'custom',
    })
  }

  return (
    <>
      <p className="lead">{t.qSeasonLead}</p>
      <div className="choice-grid">
        {t.seasons.map((s) => {
          const on = !assumed && !custom && sameMonths(state.months, SEASON_MONTHS[s.id])
          return (
            <label key={s.id} className="choice">
              <input type="radio" name="season" checked={on} onChange={() => pick(s.id)} />
              <span className="choice-body">
                <span className="choice-title">{s.label}</span>
                {s.detail && <span className="choice-detail">{s.detail}</span>}
              </span>
            </label>
          )
        })}
        <label className="choice">
          <input
            type="radio"
            name="season"
            checked={assumed}
            onChange={() => {
              mark(true)
              setCustom(false)
              update({ months: [...SEASON_MONTHS.summer], profile: 'custom' })
            }}
          />
          <span className="choice-body">
            <span className="choice-title">{t.unknown}</span>
            <span className="choice-detail">{t.seasonUnknownDetail}</span>
          </span>
        </label>
      </div>
      <button
        type="button"
        className="text-link"
        onClick={() => {
          mark(false)
          setCustom(true)
        }}
      >
        {t.chooseMonths}
      </button>
      {custom && (
        <div className="months">
          {months.short.map((m, i) => (
            <label key={m} className="month-chip">
              <input type="checkbox" checked={state.months.includes(i)} onChange={() => toggleMonth(i)} />
              <span className="month-sun" aria-hidden="true">
                <span style={{ height: `${(NL_IRRADIATION[i] / maxH) * 100}%` }} />
              </span>
              <span className="month-name">
                <span aria-hidden="true">{m}</span>
                <span className="sr-only">{months.long[i]}</span>
              </span>
            </label>
          ))}
        </div>
      )}
    </>
  )
}

const GROUPS: DeviceDef['group'][] = ['basis', 'comfort', 'zwaar']

function DevicesQuestion({
  state,
  update,
  result,
  assumed,
  onUnknown,
  onEdit,
}: {
  state: ConfigState
  update: (patch: Partial<ConfigState>) => void
  result: Result
  assumed: boolean
  onUnknown: () => void
  onEdit: () => void
}) {
  const { locale } = useRouter()
  const t = configCopy(locale)
  const { fmt, hoursUnit } = useFormat()
  const setDevice = (id: string, patch: Partial<ConfigState['devices'][string]>) => {
    onEdit()
    update({ devices: { ...state.devices, [id]: { ...state.devices[id], ...patch } }, profile: 'custom' })
  }
  return (
    <>
      <p className="lead">{t.devicesLead}</p>
      <UnknownRow selected={assumed} title={t.unknown} detail={t.devicesUnknownDetail} onSelect={onUnknown} />
      {GROUPS.map((group) => (
        <fieldset key={group} className="field device-group">
          <legend className="field-label">{groupTitle(group, locale, t.groups[group])}</legend>
          <ul className="devices">
            {DEVICES.filter((d) => d.group === group).map((d) => {
              const u = state.devices[d.id]
              const label = deviceText(d.id, locale, d)
              const wh = u.watts * u.hours
              return (
                <li key={d.id} className={u.on ? 'device is-on' : 'device'}>
                  <label className="device-toggle">
                    <input type="checkbox" checked={u.on} onChange={(e) => setDevice(d.id, { on: e.target.checked })} />
                    <span className="device-name">
                      {label.name}
                      <span className={`tag tag-${d.supply}`}>{d.supply === 'dc' ? '12 V' : '230 V'}</span>
                    </span>
                    <span className="device-hint">{label.hint}</span>
                  </label>
                  {u.on && (
                    <div className="device-inputs">
                      <NumberStepper
                        compact
                        label={`${label.name}: ${t.watts}`}
                        value={u.watts}
                        min={1}
                        max={3000}
                        step={d.watts >= 500 ? 100 : 5}
                        unit="W"
                        onChange={(v) => setDevice(d.id, { watts: v })}
                      />
                      <span className="times" aria-hidden="true">×</span>
                      <NumberStepper
                        compact
                        label={`${label.name}: ${t.hours}`}
                        value={u.hours}
                        min={0}
                        max={24}
                        step={d.hours < 1 ? 0.05 : 0.5}
                        unit={hoursUnit}
                        onChange={(v) => setDevice(d.id, { hours: v })}
                      />
                      <span className="device-wh num">{fmt(wh)} Wh</span>
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        </fieldset>
      ))}
      <p className="total-line">
        {t.total} <strong className="num">{fmt(result.dailyWh)} Wh</strong>
      </p>
      {result.acWh > 0 && <p className="muted small">{t.inverterLoss(fmt(result.acWh - result.acWh * INVERTER_EFFICIENCY))}</p>}
    </>
  )
}

function PhotoChoices({
  legend,
  options,
  value,
  onChange,
}: {
  legend: string
  options: readonly { value: string; label: string; detail: string; image?: ImageCredit }[]
  value: string
  onChange: (v: string) => void
}) {
  const name = useId()
  return (
    <fieldset className="field">
      <legend className="sr-only">{legend}</legend>
      <div className="photo-choices">
        {options.map((o) => (
          <label key={o.value} className="photo-choice">
            <input type="radio" name={name} checked={value === o.value} onChange={() => onChange(o.value)} />
            {o.image && <img src={`${o.image.src}-800.webp`} alt="" width={72} height={72} />}
            <span className="photo-choice-text">
              <span className="choice-title">{o.label}</span>
              <span className="choice-detail">{o.detail}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

function UnknownRow({
  selected,
  title,
  detail,
  onSelect,
}: {
  selected: boolean
  title: string
  detail: string
  onSelect: () => void
}) {
  const name = useId()
  return (
    <label className="choice unknown-choice">
      <input type="radio" name={name} checked={selected} onChange={onSelect} />
      <span className="choice-body">
        <span className="choice-title">{title}</span>
        <span className="choice-detail">{detail}</span>
      </span>
    </label>
  )
}

function ResultView({
  state,
  result: r,
  headingRef,
  onEdit,
  onReset,
}: {
  state: ConfigState
  result: Result
  headingRef: RefObject<HTMLHeadingElement | null>
  onEdit: (step: number) => void
  onReset: () => void
}) {
  const { locale } = useRouter()
  const t = configCopy(locale)
  const { fmt, fmt1, kwh, euro } = useFormat()
  const months = monthNames(locale)
  const [copied, setCopied] = useState<'idle' | 'ok' | 'fail'>('idle')
  const [listOnScreen, setListOnScreen] = useState(false)
  useEffect(() => {
    const el = document.getElementById('boodschappenlijst')
    if (!el) return
    const observer = new IntersectionObserver(([entry]) => setListOnScreen(entry.isIntersecting), {
      rootMargin: '0px 0px -48px 0px',
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  const shareUrl = `${window.location.origin}${locale === 'en' ? '/en' : ''}/configurator?s=${encodeShare(state)}`
  const known = PROFILES.find((p) => p.id === state.profile)
  const profileName = known ? profileText(known.id, locale, known).name : null

  const travel = state.months
  const shortMonths = travel.filter((m) => {
    const b = r.monthly[m]
    return b.solar + b.drive + b.hookup < b.use
  })
  const worst = Math.max(0, ...travel.map((m) => r.monthly[m].use - (r.monthly[m].solar + r.monthly[m].drive + r.monthly[m].hookup)))
  const days = r.battery.daysWithoutCharging
  const finite = Number.isFinite(days)

  const share = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl)
      setCopied('ok')
    } catch {
      setCopied('fail')
    }
  }

  return (
    <div className={listOnScreen ? 'result list-sticky' : 'result'}>
      <div className="result-hero">
        <header className="result-answer">
          <Eyebrow>{profileName ? `${t.resultEyebrow} · ${profileName}` : t.resultEyebrow}</Eyebrow>
          <h1 ref={headingRef} tabIndex={-1}>
            {finite ? t.resultTitle(fmt1(days), t.day(days === 1 ? 1 : 2)) : t.resultNoUse}
          </h1>
          <p className="lead">
            {shortMonths.length === 0
              ? t.resultRefill
              : t.shortMonths(joinList(shortMonths.map((m) => months.long[m]), locale), fmt(worst))}{' '}
            {t.resultLead(kwh(r.dailyWh))}
          </p>
          <p className="result-primary">
            <a className="btn btn-primary btn-lg" href="#boodschappenlijst">
              {t.resultSee} ↓
            </a>
          </p>
          <p className="muted">
            {t.resultBudgetLine} {euro(r.budget.low)}–{euro(r.budget.high)}
            {t.resultBudgetAfter}
          </p>
          <div className="result-links no-print">
            <button type="button" onClick={share}>
              {t.share}
            </button>
            <button type="button" onClick={() => window.print()}>
              {t.print}
            </button>
            <button type="button" onClick={() => onEdit(0)}>
              {t.editAnswers}
            </button>
            <button type="button" onClick={onReset}>
              {t.reset}
            </button>
            <span className="share-status" role="status">
              {copied === 'ok' && t.copied}
              {copied === 'fail' && t.copyFail}
            </span>
          </div>
        </header>
        <aside className="tank-card">
          <p className="eyebrow">{t.tankEyebrow}</p>
          <BatteryDays usableWh={r.battery.usableWh} dailyWh={r.dailyWh} />
          <dl className="glossary">
            <div>
              <dt>{fmt(r.dailyWh)} Wh</dt>
              <dd>{t.glossUse}</dd>
            </div>
            <div>
              <dt>{fmt(r.battery.ah)} Ah</dt>
              <dd>{t.glossAh}</dd>
            </div>
            <div>
              <dt>{fmt(r.solar.wp)} Wp</dt>
              <dd>{t.glossWp}</dd>
            </div>
          </dl>
        </aside>
      </div>

      <details className="assumptions fold">
        <summary>
          <h2>{t.diagramTitle}</h2>
        </summary>
        <div className="fold-body">
          <p>{t.diagramBody}</p>
          <div className="panel">
            <SystemDiagram result={r} />
          </div>
        </div>
      </details>

      <details className="assumptions fold">
        <summary>
          <h2>{t.balanceTitle}</h2>
        </summary>
        <div className="fold-body">
          <p>{t.balanceBody(months.long[r.solar.designMonth])}</p>
          <div className="panel">
            <EnergyChart monthly={r.monthly} travel={travel} designMonth={r.solar.designMonth} />
          </div>
        </div>
      </details>

      <details className="assumptions fold">
        <summary>
          <h2>{t.devicesTitle}</h2>
        </summary>
        <div className="fold-body">
          <DeviceBars lines={r.lines} total={r.dailyWh} />
          <button type="button" className="text-link no-print" onClick={() => onEdit(1)}>
            {t.editDevices} →
          </button>
        </div>
      </details>

      <details className="assumptions fold">
        <summary>
          <h2>{t.cablesTitle}</h2>
        </summary>
        <div className="fold-body">
          <p>{t.cablesBody(fmt(MAX_DROP * 100))}</p>
          <div className="table-scroll panel">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">{t.colRun}</th>
                  <th scope="col">{t.colCurrent}</th>
                  <th scope="col">{t.colLength}</th>
                  <th scope="col">{t.colCable}</th>
                  <th scope="col">{t.colFuse}</th>
                  <th scope="col">{t.colDrop}</th>
                </tr>
              </thead>
              <tbody>
                {r.cables.map((c) => (
                  <tr key={c.id}>
                    <th scope="row">{c.label}</th>
                    <td className="num">{fmt(c.amps)} A</td>
                    <td className="num">{fmt1(c.lengthM)} m</td>
                    <td className="num">
                      <strong>{fmt1(c.mm2)} mm²</strong>
                    </td>
                    <td className="num">{fmt1(c.fuseA)} A</td>
                    <td className="num">{fmt1(c.dropPct)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="muted small">
            {t.cableGuide} <Link href="/gidsen/kabels-en-zekeringen">{t.cableGuideLabel}</Link>.
          </p>
        </div>
      </details>

      <details className="assumptions fold">
        <summary>
          <h2>{t.checksTitle}</h2>
        </summary>
        <div className="fold-body">
          <div className="checks">
            {r.checks.map((c) => (
              <CheckItem key={c.title} check={c} />
            ))}
          </div>
        </div>
      </details>

      <details className="assumptions">
        <summary>
          <h2>{t.assumptions}</h2>
        </summary>
        <ul>
          <li>{t.assumptionBattery(fmt(LIFEPO4_DOD * 100))}</li>
          <li>{t.assumptionInverter(fmt(INVERTER_EFFICIENCY * 100))}</li>
          <li>
            {t.assumptionSun(months.long[r.solar.designMonth], fmt1(NL_IRRADIATION[r.solar.designMonth]), fmt(PERFORMANCE_RATIO * 100))}
          </li>
          <li>{t.assumptionDrive(fmt1(DRIVING_OPTIONS[state.driving].hoursPerDay), r.dcdcA, fmt(r.driveWhPerDay))}</li>
          <li>{t.assumptionHookup(fmt(r.hookupShare * 100))}</li>
          <li>{t.assumptionCable}</li>
          <li>{t.assumptionSouth}</li>
        </ul>
        <Link href="/methode" className="text-link">
          {t.fullMethod} →
        </Link>
      </details>

      <section className="result-section" id="boodschappenlijst" aria-labelledby="h-bom">
        <div className="section-head">
          <Eyebrow>{t.bomEyebrow}</Eyebrow>
          <h2 id="h-bom">{t.bomTitle}</h2>
          <p>{t.bomBody}</p>
        </div>
        <ol className="bom">
          {r.components.map((c) => (
            <li key={c.kind} className={c.keep ? 'bom-item is-keep' : 'bom-item'}>
              <div className="bom-main">
                <h3>{c.title}</h3>
                <p className="bom-spec num">{c.spec}</p>
              </div>
              <div className="bom-why">
                <p>{c.why}</p>
                <details>
                  <summary>{t.watch}</summary>
                  <p>{t.tips[c.kind]}</p>
                </details>
              </div>
              <p className="bom-price num">
                {c.keep ? t.keep : `${euro(c.priceLow)}–${euro(c.priceHigh)}`}
                {affiliateLinksFor(locale, c.kind).map((offer) => (
                  <a key={offer.id} href={offer.url} className="text-link" target="_blank" rel="sponsored noopener noreferrer">
                    {t.shopLink(offer.merchant)}
                  </a>
                ))}
              </p>
            </li>
          ))}
        </ol>
        <div className="bom-buy">
          <div>
            <div className="muted">{t.bomTotal}</div>
            <p className="bom-buy-tot num">
              {euro(r.budget.low)}–{euro(r.budget.high)}
            </p>
          </div>
          <button type="button" className="btn btn-primary btn-lg no-print" onClick={() => window.print()}>
            {t.printList}
          </button>
        </div>
        <p className="muted small">
          {t.specsNote} {t.noShops} <Link href="/zo-verdienen-wij-geld">{t.money}</Link>.
        </p>
        <div className={listOnScreen ? 'bom-sticky is-on no-print' : 'bom-sticky no-print'}>
          <div>
            <div className="bom-sticky-tot num">
              {euro(r.budget.low)}–{euro(r.budget.high)}
            </div>
            <div className="muted">{t.bomStickyNote}</div>
          </div>
          <button type="button" className="btn btn-primary" onClick={() => window.print()}>
            {t.printList}
          </button>
        </div>
      </section>

      <section className="next-steps no-print" aria-labelledby="h-next">
        <h2 id="h-next">{t.nextTitle}</h2>
        <div className="card-grid cols-3">
          {t.further.map((item) => (
            <Link key={item.href} href={item.href} className="card card-link">
              <span className="card-title">{item.title}</span>
              <span className="card-text">{item.text}</span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  )
}
