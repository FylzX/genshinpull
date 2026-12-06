"use client"

import { useEffect, useState, type CSSProperties, type ReactNode } from "react"
import { Bar, BarChart, CartesianGrid, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { ChartColumn, Check, ListOrdered, RefreshCw, Sparkles, TriangleAlert } from "lucide-react"
import type { SimulationReport } from "./simulator-session"
import { themeConfig, type SimulatorTheme } from "./theme-config"

const QUANTILES = [0.1, 0.3, 0.5, 0.7, 0.9, 0.99]

const VERDICTS = [
  { min: 0.9, label: "十拿九稳", color: "#059669", badge: "bg-emerald-100 text-emerald-800" },
  { min: 0.6, label: "希望很大", color: "#16a34a", badge: "bg-green-100 text-green-800" },
  { min: 0.4, label: "五五开", color: "#d97706", badge: "bg-amber-100 text-amber-800" },
  { min: 0.15, label: "有点悬", color: "#ea580c", badge: "bg-orange-100 text-orange-800" },
  { min: 0, label: "还得再攒攒", color: "#e11d48", badge: "bg-rose-100 text-rose-800" },
]

export const PANEL = "glass-panel p-5 sm:p-6"

function useCountUp(value: number, duration = 800) {
  const [display, setDisplay] = useState(0)
  useEffect(() => {
    let start: number | null = null
    let frame = 0
    const step = (timestamp: number) => {
      start ??= timestamp
      const progress = Math.min((timestamp - start) / duration, 1)
      setDisplay(value * (1 - Math.pow(1 - progress, 4)))
      if (progress < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [value, duration])
  return display
}

function PanelTitle({ icon, children, aside }: { icon: ReactNode; children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <h3 className="flex items-center gap-2 text-base font-bold text-zinc-900 dark:text-zinc-50">
        <span className="grid size-7 place-items-center rounded-lg bg-theme-accent/25 text-theme-ink">{icon}</span>
        {children}
      </h3>
      {aside}
    </div>
  )
}

function ProbabilityRing({ value, color }: { value: number; color: string }) {
  const shown = useCountUp(value * 100)
  const radius = 54
  const circumference = 2 * Math.PI * radius
  return (
    <div className="relative grid size-36 shrink-0 place-items-center sm:size-40">
      <svg viewBox="0 0 128 128" className="absolute inset-0 size-full -rotate-90" aria-hidden="true">
        <circle cx="64" cy="64" r={radius} fill="none" stroke="currentColor" strokeWidth="11" className="text-zinc-200/80 dark:text-zinc-800" />
        <circle
          cx="64" cy="64" r={radius} fill="none" stroke={color} strokeWidth="11" strokeLinecap="round"
          strokeDasharray={circumference} strokeDashoffset={circumference * (1 - shown / 100)}
        />
      </svg>
      <div className="text-center">
        <p className="text-[2rem] leading-none font-black tracking-tight tabular-nums sm:text-4xl" style={{ color }}>
          {shown.toFixed(2)}<span className="text-xl">%</span>
        </p>
        <p className="mt-1 text-xs font-medium text-zinc-500">预计成功率</p>
      </div>
    </div>
  )
}

function ChartTooltip({ active, payload, simCount }: { active?: boolean; payload?: { value: number; payload: { 范围: string } }[]; simCount: number }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-xl border border-zinc-200 bg-white/95 p-3 shadow-xl dark:border-zinc-700 dark:bg-zinc-900">
      <p className="font-bold text-zinc-800 dark:text-zinc-100">{payload[0].payload.范围}</p>
      <p className="text-lg font-black text-theme-ink">{payload[0].value.toLocaleString()} 次</p>
      <p className="text-sm text-zinc-500">占比 {(payload[0].value / simCount * 100).toFixed(2)}%</p>
    </div>
  )
}

type Props = {
  report: SimulationReport
  theme: SimulatorTheme
  simCount: number
  isStale: boolean
  loading: boolean
  onRecalculate: () => void
}

export function SimulatorResults({ report, theme, simCount, isStale, loading, onRecalculate }: Props) {
  const appearance = themeConfig[theme]
  const { names, targets, useStarglitter } = report.input
  const verdict = VERDICTS.find(item => report.prob >= item.min) ?? VERDICTS[VERDICTS.length - 1]
  const includesReturn = useStarglitter && report.estimatedReturn !== null
  // Same budget the chart marker uses: gross pulls, plus the estimated refund when starglitter is on.
  const budget = report.effectiveFates + (includesReturn ? report.estimatedReturn ?? 0 : 0)
  const quantile = (p: number) => report.pulls[Math.max(0, Math.floor(report.pulls.length * p) - 1)]
  const minPull = report.pulls[0]
  const maxPull = report.pulls[report.pulls.length - 1]
  const binSize = Math.max(1, Math.ceil((maxPull - minPull + 1) / report.histData.length))
  const featured = (key: keyof typeof names) =>
    names[key] === (key.startsWith("c") ? appearance.featuredCharacter : appearance.featuredWeapon)

  const goals = ([["cA", "charA"], ["cB", "charB"], ["wA", "weapA"], ["wB", "weapB"]] as const)
    .filter(([, field]) => targets[field] > 0)

  const gap = (pulls: number) => pulls <= budget
    ? <span className="inline-flex items-center gap-1 text-emerald-700"><Check size={13} aria-hidden="true" />预算内</span>
    : <span className="text-rose-700">还差 {pulls - budget} 抽</span>

  const stats = [
    { label: "50% 概率抽齐需要", value: quantile(0.5), note: gap(quantile(0.5)) },
    { label: "90% 概率抽齐需要", value: quantile(0.9), note: gap(quantile(0.9)) },
    { label: "平均总消耗", value: report.avgPulls.toFixed(1), note: <span className="text-zinc-500">理论 {report.theoryAvg.toFixed(1)}</span> },
    { label: "平均净消耗", value: report.netCost.toFixed(1), note: <span className="text-zinc-500">扣除星辉返还</span> },
  ]

  return (
    <div className="space-y-5">
      <section aria-labelledby="result-heading" className={`${PANEL} motion-enter motion-burst overflow-hidden`} style={{ "--motion-i": 0 } as CSSProperties}>
        <h2 id="result-heading" className="sr-only">计算结果</h2>
        <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center sm:gap-7">
          <ProbabilityRing value={report.prob} color={verdict.color} />
          <div className="min-w-0 flex-1 text-center sm:text-left">
            <span className={`inline-flex rounded-full px-3 py-1 text-sm font-bold ${verdict.badge}`}>{verdict.label}</span>
            <p className="mt-3 text-[15px] leading-relaxed text-zinc-700 dark:text-zinc-300">
              用 <b className="text-zinc-900 dark:text-zinc-50">{report.effectiveFates}</b> 抽
              {includesReturn && <>(含星辉返还约 <b className="text-zinc-900 dark:text-zinc-50">{budget}</b> 抽)</>}
              抽齐目标的概率
            </p>
            <ul className="mt-2.5 flex flex-wrap justify-center gap-1.5 sm:justify-start">
              {goals.map(([key, field]) => (
                <li key={key} className={`rounded-full border px-2.5 py-0.5 text-sm ${featured(key) ? "border-theme-accent bg-theme-accent/20 font-bold text-theme-ink" : "border-zinc-200 bg-white/70 text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"}`}>
                  {names[key]} ×{targets[field]}
                </li>
              ))}
            </ul>
            {targets.weapA > 0 && targets.weapB > 0 && (
              <p className="mt-2 text-xs text-zinc-500">
                {(targets.sameWeaponBanner ?? true) ? "双武器按同池计算" : "双武器分期计算, 先抽齐 A, 再抽齐 B"}
              </p>
            )}
          </div>
        </div>
        {isStale && (
          <div role="status" className="mt-5 flex flex-wrap items-center gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <TriangleAlert size={18} aria-hidden="true" className="shrink-0" />
            <span className="flex-1">条件已修改, 下方仍是上次的结果</span>
            <button type="button" onClick={onRecalculate} disabled={loading}
              className="inline-flex h-8 items-center gap-1.5 rounded-full bg-amber-900 px-3.5 font-medium text-white transition-colors hover:bg-amber-800 disabled:opacity-60">
              <RefreshCw size={14} aria-hidden="true" className={loading ? "animate-spin" : ""} />重新计算
            </button>
          </div>
        )}
      </section>

      <dl className="grid grid-cols-2 gap-3 motion-enter xl:grid-cols-4" style={{ "--motion-i": 1 } as CSSProperties}>
        {stats.map(stat => (
          <div key={stat.label} className="glass-panel px-4 py-3.5">
            <dt className="text-xs font-medium text-zinc-500">{stat.label}</dt>
            <dd className="mt-1 text-2xl font-black tracking-tight text-zinc-900 tabular-nums dark:text-zinc-50">
              {stat.value}<span className="ml-0.5 text-sm font-semibold text-zinc-500">抽</span>
            </dd>
            <dd className="mt-0.5 text-xs font-medium">{stat.note}</dd>
          </div>
        ))}
      </dl>

      <section className={`${PANEL} motion-enter`} style={{ "--motion-i": 2 } as CSSProperties}>
        <PanelTitle
          icon={<ChartColumn size={16} aria-hidden="true" />}
          aside={
            <div className="flex items-center gap-3 text-xs text-zinc-600 dark:text-zinc-400">
              <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm" style={{ background: appearance.colors.chartStart }} />预算内</span>
              <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-zinc-300" />超出预算</span>
              <span className="tabular-nums">样本 {minPull}–{maxPull} 抽</span>
            </div>
          }
        >
          抽卡消耗分布
        </PanelTitle>
        <div className="-ml-2 h-[300px] sm:h-[340px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={report.histData} margin={{ top: 24, right: 12, left: 0, bottom: 8 }}>
              <defs>
                <linearGradient id={`${theme}-clash`} x1="1" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={appearance.colors.chartStart} stopOpacity={0.95} />
                  <stop offset="40%" stopColor={appearance.colors.chartMiddle} stopOpacity={0.95} />
                  <stop offset="100%" stopColor={appearance.colors.chartEnd} stopOpacity={0.95} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e4e4e7" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#52525b" }} angle={-35} textAnchor="end" height={56} interval="preserveStartEnd" minTickGap={8} />
              <YAxis tick={{ fontSize: 11, fill: "#52525b" }} width={44} />
              <Tooltip content={<ChartTooltip simCount={simCount} />} cursor={{ fill: appearance.colors.chartCursor, opacity: 0.15 }} />
              <Bar dataKey="发生次数" radius={[4, 4, 0, 0]} animationDuration={900}>
                {report.histData.map((_, index) => (
                  <Cell key={index} fill={minPull + (index + 1) * binSize - 1 <= budget ? `url(#${theme}-clash)` : "#d4d4d8"} />
                ))}
              </Bar>
              {report.budgetMarker && (
                <ReferenceLine
                  x={report.budgetMarker.bin}
                  stroke="#3f3f46"
                  strokeWidth={2}
                  strokeDasharray="6 4"
                  label={{
                    value: report.budgetMarker.includesEstimatedReturn ? `含星辉约 ${report.budgetMarker.pulls} 抽` : `你的 ${report.budgetMarker.pulls} 抽`,
                    position: "top",
                    textAnchor: report.budgetMarker.labelAnchor,
                    fill: "#3f3f46",
                    fontSize: 12,
                    fontWeight: 700,
                  }}
                />
              )}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <div className="grid gap-5 motion-enter 2xl:grid-cols-2" style={{ "--motion-i": 3 } as CSSProperties}>
        <section className={PANEL}>
          <PanelTitle icon={<ListOrdered size={16} aria-hidden="true" />}>抽数分位点</PanelTitle>
          <table className="w-full text-sm">
            <caption className="sr-only">不同比例的玩家抽齐目标所需抽数</caption>
            <thead>
              <tr className="text-left text-xs text-zinc-500">
                <th scope="col" className="pb-2 font-medium">运气排位</th>
                <th scope="col" className="pb-2 font-medium">所需抽数</th>
                <th scope="col" className="pb-2 text-right font-medium">对比预算</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200/70 dark:divide-zinc-800">
              {QUANTILES.map(p => {
                const pulls = quantile(p)
                return (
                  <tr key={p}>
                    <th scope="row" className="py-2 pr-3 text-left font-medium text-zinc-600 dark:text-zinc-400">前 {p * 100}%</th>
                    <td className="py-2 pr-3">
                      <div className="flex items-center gap-2">
                        <span className="w-14 font-bold tabular-nums text-zinc-900 dark:text-zinc-100">{pulls} 抽</span>
                        <span className="hidden h-1.5 flex-1 overflow-hidden rounded-full bg-zinc-200/80 sm:block dark:bg-zinc-800" aria-hidden="true">
                          <span className="block h-full rounded-full" style={{ width: `${(pulls / maxPull) * 100}%`, background: pulls <= budget ? appearance.colors.chartStart : "#a1a1aa" }} />
                        </span>
                      </div>
                    </td>
                    <td className="py-2 text-right text-xs font-medium">{gap(pulls)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          <p className="mt-3 text-xs text-zinc-500">样本最少 {minPull} 抽, 最多 {maxPull} 抽</p>
        </section>

        <section className={PANEL}>
          <PanelTitle icon={<Sparkles size={16} aria-hidden="true" />}>期望报告</PanelTitle>
          <dl className="space-y-2.5 text-sm">
            {[
              ["模拟平均总消耗", `${report.avgPulls.toFixed(1)} 抽`],
              ["白板理论总期望", `${report.theoryAvg.toFixed(1)} 抽`, "0 垫 0 保底, 对比参考"],
              ["每金平均成本", `${(report.avgPulls / report.totalTargets).toFixed(1)} 抽`],
              ["平均星辉返还", report.avgDust.toFixed(1)],
              ["平均粉球返还", `${report.avgBallsBack.toFixed(1)} 抽`, "约计"],
            ].map(([label, value, hint]) => (
              <div key={label} className="flex items-baseline justify-between gap-3">
                <dt className="text-zinc-600 dark:text-zinc-400">{label}{hint && <span className="ml-1.5 text-xs text-zinc-400">{hint}</span>}</dt>
                <dd className="font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">{value}</dd>
              </div>
            ))}
            <div className="!mt-4 flex items-baseline justify-between gap-3 rounded-xl bg-theme-accent/15 px-3.5 py-3">
              <dt className="font-semibold text-zinc-800 dark:text-zinc-200">平均净消耗 <span className="text-xs font-normal text-zinc-500">近似</span></dt>
              <dd className="text-xl font-black tabular-nums text-theme-ink">{report.netCost.toFixed(1)} 抽</dd>
            </div>
          </dl>
        </section>
      </div>

      <section className={`${PANEL} motion-enter`} style={{ "--motion-i": 4 } as CSSProperties}>
        <PanelTitle icon={<Sparkles size={16} aria-hidden="true" />}>详细收获组合分布</PanelTitle>
        <ul className="space-y-2.5">
          {report.topCombos.map(([key, count]) => {
            const share = count / simCount * 100
            const parts = key === "none" ? [] : key.split("|").map(part => {
              const [field, copies] = part.split(":") as [keyof typeof names, string]
              return { field, name: names[field], copies }
            })
            return (
              <li key={key}>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="min-w-0 text-zinc-800 dark:text-zinc-200">
                    {parts.length === 0 ? "未获得任何目标" : parts.map((part, index) => (
                      <span key={part.field}>
                        {index > 0 && <span className="text-zinc-400"> + </span>}
                        <span className={featured(part.field) ? "font-bold text-theme-ink" : ""}>{part.name}</span>
                        <span className="text-zinc-500"> ×{part.copies}</span>
                      </span>
                    ))}
                  </span>
                  <span className="shrink-0 font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">{share.toFixed(2)}%</span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-zinc-200/80 dark:bg-zinc-800" aria-hidden="true">
                  <div className="h-full rounded-full bg-theme-accent" style={{ width: `${share}%` }} />
                </div>
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}
