import { useColorScheme } from '@mui/material/styles'
import { animate, useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Area, AreaChart, CartesianGrid, Cell, Line, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

// Series colors, validated (lightness band, CVD separation, 3:1 contrast) against each surface.
// SVG attributes cannot read CSS variables reliably, so the hex values live here per scheme.
const SERIES = {
  light: { borrowed: '#6366f1', returned: '#0e9467', grid: '#eaecf0', axis: '#667085', surface: '#ffffff' },
  dark: { borrowed: '#7c83ee', returned: '#199e70', grid: '#1f2430', axis: '#94a3b8', surface: '#12151c' },
}

function useSeriesColors() {
  const { mode, systemMode } = useColorScheme()
  return SERIES[(mode === 'system' ? systemMode : mode) === 'dark' ? 'dark' : 'light']
}

// animated number; `format` turns the running value into text (e.g. money)
export function CountUp({ value, format = (n) => n.toLocaleString('vi-VN') }) {
  const reduce = useReducedMotion()
  const [shown, setShown] = useState(reduce ? value : 0)

  useEffect(() => {
    if (reduce) return undefined
    const controls = animate(0, value, { duration: 0.9, ease: 'easeOut', onUpdate: (v) => setShown(Math.round(v)) })
    return () => controls.stop()
  }, [value, reduce])

  return <>{format(reduce ? value : shown)}</>
}

export function ChartCard({ title, description, actions, children, className = '' }) {
  return (
    <section className={`card flex flex-col p-5 sm:p-6 ${className}`}>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold">{title}</h2>
          {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
        </div>
        {actions}
      </div>
      {children}
    </section>
  )
}

const shortDay = (iso) => iso.slice(8, 10) + '/' + iso.slice(5, 7)
// '2026-11' -> 'T11/26'
const shortMonth = (key) => `T${Number(key.slice(5, 7))}/${key.slice(2, 4)}`

function TrendTooltip({ active, payload, label, format }) {
  if (!active || !payload?.length) return null
  const day = payload[0].payload
  return (
    <div className="rounded-control border border-line bg-surface px-3 py-2 text-xs shadow-lift">
      <p className="mb-1 font-semibold">{format(label)}</p>
      <p className="tabular text-fg">Mượn: {day.borrowed}</p>
      <p className="tabular text-fg">Trả: {day.returned}</p>
    </div>
  )
}

function LegendItem({ color, dashed, children }) {
  return (
    <span className="inline-flex items-center gap-2 text-xs text-muted">
      <svg width="18" height="8" aria-hidden="true">
        <line x1="1" y1="4" x2="17" y2="4" stroke={color} strokeWidth="2" strokeLinecap="round" strokeDasharray={dashed ? '4 3' : undefined} />
      </svg>
      {children}
    </span>
  )
}

// borrowed = filled area, returned = dashed line (dash + legend, so the two never rely on color alone).
// days: [{ date, borrowed, returned }]; monthly: date is "yyyy-mm" (one point per month)
export function TrendChart({ days, monthly = false }) {
  const c = useSeriesColors()
  const format = monthly ? shortMonth : shortDay
  return (
    <div>
      <div className="mb-3 flex gap-5">
        <LegendItem color={c.borrowed}>Lượt mượn</LegendItem>
        <LegendItem color={c.returned} dashed>
          Lượt trả
        </LegendItem>
      </div>
      <div className="h-64" role="img" aria-label={`Biểu đồ lượt mượn và lượt trả theo ${monthly ? "tháng" : "ngày"}`}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={days} margin={{ top: 6, right: 6, bottom: 0, left: -12 }}>
            <defs>
              <linearGradient id="borrowedFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={c.borrowed} stopOpacity={0.28} />
                <stop offset="100%" stopColor={c.borrowed} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke={c.grid} />
            <XAxis
              dataKey="date"
              tickFormatter={format}
              tick={{ fill: c.axis, fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              minTickGap={24}
              tickMargin={8}
            />
            <YAxis allowDecimals={false} tick={{ fill: c.axis, fontSize: 12 }} axisLine={false} tickLine={false} width={40} />
            <Tooltip content={<TrendTooltip format={format} />} cursor={{ stroke: c.axis, strokeWidth: 1, strokeDasharray: '3 3' }} />
            <Area
              type="monotone"
              dataKey="borrowed"
              stroke={c.borrowed}
              strokeWidth={2}
              fill="url(#borrowedFill)"
              activeDot={{ r: 5, stroke: c.surface, strokeWidth: 2 }}
              isAnimationActive
            />
            <Line
              type="monotone"
              dataKey="returned"
              stroke={c.returned}
              strokeWidth={2}
              strokeDasharray="5 4"
              dot={false}
              activeDot={{ r: 5, stroke: c.surface, strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      {/* the same numbers for screen readers */}
      <table className="sr-only">
        <caption>Lượt mượn và trả theo {monthly ? "tháng" : "ngày"}</caption>
        <thead>
          <tr>
            <th>{monthly ? "Tháng" : "Ngày"}</th>
            <th>Mượn</th>
            <th>Trả</th>
          </tr>
        </thead>
        <tbody>
          {days.map((day) => (
            <tr key={day.date}>
              <td>{day.date}</td>
              <td>{day.borrowed}</td>
              <td>{day.returned}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// ranked rows with the count written out, so the values never depend on reading bar length alone
export function RankedBars({ rows, linkTo, empty }) {
  const c = useSeriesColors()
  if (rows.length === 0) return <p className="py-8 text-center text-sm text-muted">{empty}</p>
  const max = Math.max(...rows.map((row) => row.count))

  return (
    <ol className="flex flex-col gap-3.5">
      {rows.map((row, index) => (
        <li key={row.id} className="group grid grid-cols-[1.5rem_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5" title={`${row.label}: ${row.count} lượt`}>
          <span className="tabular text-xs font-semibold text-muted">{index + 1}</span>
          {linkTo ? (
            <Link to={linkTo(row)} className="truncate text-sm font-medium transition-colors hover:text-accent">
              {row.label}
            </Link>
          ) : (
            <span className="truncate text-sm font-medium">{row.label}</span>
          )}
          <span className="tabular text-sm font-semibold">{row.count}</span>
          <span className="col-start-2 col-end-4 h-2 overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
            <span
              className="block h-full rounded-full transition-[filter] group-hover:brightness-110"
              style={{ width: `${(row.count / max) * 100}%`, backgroundColor: c.borrowed }}
            />
          </span>
        </li>
      ))}
    </ol>
  )
}

// categorical slots, light/dark stepped and validated (dataviz validate_palette.js against #ffffff / #12151c);
// light contrast is below 3:1 for some, so the donut always ships with a labelled legend
const CATEGORICAL = {
  light: ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17'],
  dark: ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b', '#0aac23'],
}
const OTHER = { light: '#98a2b3', dark: '#667085' }

function useScheme() {
  const { mode, systemMode } = useColorScheme()
  return (mode === 'system' ? systemMode : mode) === 'dark' ? 'dark' : 'light'
}

// tiny trend line inside a KPI card; decorative (the card states the value and the change in text)
export function Sparkline({ values }) {
  const c = useSeriesColors()
  if (values.length < 2) return null
  const max = Math.max(...values)
  const min = Math.min(...values)
  const span = max - min || 1
  const points = values.map((v, i) => `${(i / (values.length - 1)) * 100},${28 - ((v - min) / span) * 24}`).join(' ')
  return (
    <svg viewBox="0 0 100 30" preserveAspectRatio="none" className="h-8 w-full" aria-hidden="true">
      <polyline points={points} fill="none" stroke={c.borrowed} strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
    </svg>
  )
}

// change vs the previous period; for "bad when up" figures (overdue) a rise is shown red
export function TrendPill({ value, previous, upIsGood = true }) {
  if (previous === 0 && value === 0) return <span className="text-xs text-muted">Không đổi</span>
  const percent = previous === 0 ? 100 : Math.round(((value - previous) / previous) * 100)
  if (percent === 0) return <span className="text-xs text-muted">Không đổi</span>
  const up = percent > 0
  const good = up === upIsGood
  return (
    <span
      className={`tabular inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-semibold ${
        good ? 'bg-[#079455]/10 text-[#079455] dark:text-[#47cd89]' : 'bg-[#d92d20]/10 text-[#d92d20] dark:text-[#f97066]'
      }`}
    >
      {up ? '↑' : '↓'} {Math.abs(percent)}%<span className="sr-only"> so với kỳ trước</span>
    </span>
  )
}

export function KpiCard({ label, kpi, format, icon: Icon, tint, upIsGood = true }) {
  return (
    <div className="card flex flex-col p-5">
      <div className="flex items-start justify-between gap-2">
        <span className={`flex size-10 items-center justify-center rounded-xl ${tint}`}>
          <Icon size={19} aria-hidden="true" />
        </span>
        <TrendPill value={kpi.value} previous={kpi.previous} upIsGood={upIsGood} />
      </div>
      <p className="tabular mt-4 text-[26px] leading-none font-extrabold tracking-[-0.02em] sm:text-[30px]">
        <CountUp value={kpi.value} format={format} />
      </p>
      <p className="mt-1.5 text-sm text-muted">{label}</p>
      <div className="mt-3">
        <Sparkline values={kpi.series} />
      </div>
    </div>
  )
}

// slices: [{ id, label, value }] largest first; the 6th slice on becomes "Khác" so hues never cycle
export function DonutChart({ slices, total, totalLabel }) {
  const scheme = useScheme()
  const c = useSeriesColors()
  const top = slices.slice(0, 5)
  const rest = slices.slice(5).reduce((sum, s) => sum + s.value, 0)
  const data = [
    ...top.map((s, i) => ({ ...s, color: CATEGORICAL[scheme][i] })),
    ...(rest > 0 ? [{ id: 'other', label: 'Khác', value: rest, color: OTHER[scheme] }] : []),
  ]
  return (
    <div className="flex flex-col items-center gap-5">
      <div className="relative size-48">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="label" innerRadius="64%" outerRadius="100%" stroke={c.surface} strokeWidth={2} isAnimationActive>
              {data.map((d) => (
                <Cell key={d.id} fill={d.color} />
              ))}
            </Pie>
            <Tooltip content={<DonutTooltip />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="tabular text-2xl font-extrabold">{total.toLocaleString('vi-VN')}</span>
          <span className="text-xs text-muted">{totalLabel}</span>
        </div>
      </div>
      <ul className="grid w-full grid-cols-2 gap-x-4 gap-y-2 text-sm">
        {data.map((d) => (
          <li key={d.id} className="flex min-w-0 items-center gap-2">
            <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: d.color }} aria-hidden="true" />
            <span className="min-w-0 flex-1 truncate">{d.label}</span>
            <span className="tabular text-muted">{d.value}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function DonutTooltip({ active, payload }) {
  if (!active || !payload?.length) return null
  const slice = payload[0].payload
  return (
    <div className="rounded-control border border-line bg-surface px-3 py-2 text-xs shadow-lift">
      <p className="font-semibold">{slice.label}</p>
      <p className="tabular text-fg">{slice.value} đầu sách</p>
    </div>
  )
}
