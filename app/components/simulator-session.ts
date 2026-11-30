import type { SimulationTargets } from "@/lib/simulator"
import { getBaselineTheoryAverage } from "@/lib/simulator"
import avatarData from "../avatar.json"
import weapons from "../weapon.json"
import { themeConfig, type SimulatorTheme } from "./theme-config"
import { defaultTheme, enabledThemes } from "./theme-registry"

export type Names = { cA: string; cB: string; wA: string; wB: string }

export type SimulationInput = {
  fates: number
  primos: number
  useStarglitter: boolean
  targets: SimulationTargets
  names: Names
}

export type HistogramBin = { name: string; 范围: string; 发生次数: number }
export type BudgetMarker = {
  bin: string
  pulls: number
  includesEstimatedReturn: boolean
  labelAnchor: "start" | "end"
}

export type SimulationReport = {
  input: SimulationInput
  runId: number
  effectiveFates: number
  estimatedReturn: number | null
  budgetMarker: BudgetMarker | null
  totalTargets: number
  prob: number
  pulls: number[]
  avgPulls: number
  avgDust: number
  avgBallsBack: number
  theoryAvg: number
  netCost: number
  topCombos: [string, number][]
  histData: HistogramBin[]
}

export type ThemeBackground = { images: [string, string]; active: 0 | 1 }
export type SimulatorSession = {
  input: SimulationInput
  report: SimulationReport | null
  reportNeedsRecalculation: boolean
  theme: SimulatorTheme
  backgrounds: Partial<Record<SimulatorTheme, ThemeBackground>>
}

type InputUpdate = {
  [Field in keyof SimulationInput]: {
    type: "input"
    field: Field
    value: SimulationInput[Field] | ((previous: SimulationInput[Field]) => SimulationInput[Field])
  }
}[keyof SimulationInput]

export type SessionAction = InputUpdate |
  { type: "restore"; session: SimulatorSession } |
  { type: "theme"; theme: SimulatorTheme } |
  { type: "background"; theme: SimulatorTheme; image: string } |
  { type: "report"; report: SimulationReport }

export const sessionStorageKey = "genshinSimulatorSession"
let saveFailed = false
const saveListeners = new Set<() => void>()

export function subscribeToSaveStatus(onChange: () => void) {
  saveListeners.add(onChange)
  return () => { saveListeners.delete(onChange) }
}

export function getSaveFailed() {
  return saveFailed
}

export function getServerSaveFailed() {
  return false
}

export function saveSession(session: SimulatorSession) {
  let failed = false
  try {
    localStorage.setItem(sessionStorageKey, serializeSession(session))
  } catch {
    failed = true
  }
  if (failed !== saveFailed) {
    saveFailed = failed
    saveListeners.forEach(onChange => onChange())
  }
}

export const targetFields = ["charA", "charB", "weapA", "weapB"] as const
export const nameFields = ["cA", "cB", "wA", "wB"] as const

export function getThemeNames(theme: SimulatorTheme): Names {
  const { featuredCharacter, featuredWeapon } = themeConfig[theme]
  return {
    cA: featuredCharacter ?? avatarData[0].zh,
    cB: featuredCharacter ? avatarData[0].zh : avatarData[1].zh,
    wA: featuredWeapon ?? weapons[0],
    wB: featuredWeapon ? weapons[0] : weapons[1],
  }
}

export function createSession(theme: SimulatorTheme = defaultTheme): SimulatorSession {
  return {
    theme,
    input: {
      fates: 0,
      primos: 0,
      useStarglitter: false,
      names: getThemeNames(theme),
      targets: {
        charA: 0, charB: 0, weapA: 0, weapB: 0,
        charPity: 0, weapPity: 0, isCharGuaranteed: false,
        initialCharCounter: 1, sameWeaponBanner: true,
      },
    },
    report: null,
    reportNeedsRecalculation: false,
    backgrounds: {
      default: { images: [themeConfig.default.backgroundImages[0], ""], active: 0 },
    },
  }
}

export function sessionReducer(session: SimulatorSession, action: SessionAction): SimulatorSession {
  switch (action.type) {
    case "restore":
      return action.session
    case "input": {
      // Narrow each field together with its updater so updates use the latest state.
      const previous = session.input[action.field]
      const value = typeof action.value === "function"
        ? (action.value as (value: typeof previous) => typeof previous)(previous)
        : action.value
      return { ...session, input: { ...session.input, [action.field]: value } }
    }
    case "theme": {
      if (action.theme === session.theme || !enabledThemes.includes(action.theme)) return session
      const allTargetsZero = targetFields.every(field => session.input.targets[field] === 0)
      return {
        ...session,
        theme: action.theme,
        input: allTargetsZero
          ? { ...session.input, names: getThemeNames(action.theme) }
          : session.input,
      }
    }
    case "background": {
      if (!themeConfig[action.theme].backgroundImages.includes(action.image)) return session
      const previous = session.backgrounds[action.theme]
      if (previous?.images[previous.active] === action.image) return session
      const active = previous?.active === 0 ? 1 : 0
      const images: [string, string] = previous ? [...previous.images] : ["", ""]
      images[active] = action.image
      return {
        ...session,
        backgrounds: { ...session.backgrounds, [action.theme]: { images, active } },
      }
    }
    case "report":
      return { ...session, report: action.report, reportNeedsRecalculation: false }
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value)
}

function isDraftNumber(value: unknown): value is number | null {
  return value === null || isFiniteNumber(value)
}

function readInput(value: unknown): SimulationInput | null {
  if (!isRecord(value) || !isRecord(value.targets) || !isRecord(value.names)) return null
  const { targets, names } = value
  if (!isDraftNumber(value.fates) || !isDraftNumber(value.primos) ||
      typeof value.useStarglitter !== "boolean" ||
      !targetFields.every(field => isDraftNumber(targets[field])) ||
      !["charPity", "weapPity", "initialCharCounter"].every(field => isDraftNumber(targets[field])) ||
      typeof targets.isCharGuaranteed !== "boolean" || typeof targets.sameWeaponBanner !== "boolean" ||
      !nameFields.every(field => typeof names[field] === "string" && names[field].length > 0)) return null
  return {
    fates: value.fates ?? Number.NaN,
    primos: value.primos ?? Number.NaN,
    useStarglitter: value.useStarglitter,
    names: { cA: names.cA, cB: names.cB, wA: names.wA, wB: names.wB } as Names,
    targets: {
      charA: targets.charA ?? Number.NaN,
      charB: targets.charB ?? Number.NaN,
      weapA: targets.weapA ?? Number.NaN,
      weapB: targets.weapB ?? Number.NaN,
      charPity: targets.charPity ?? Number.NaN,
      weapPity: targets.weapPity ?? Number.NaN,
      initialCharCounter: targets.initialCharCounter ?? Number.NaN,
      isCharGuaranteed: targets.isCharGuaranteed,
      sameWeaponBanner: targets.sameWeaponBanner,
    } as SimulationTargets,
  }
}

function readReport(value: unknown): SimulationReport | null {
  if (!isRecord(value)) return null
  const input = readInput(value.input)
  const numericFields = ["runId", "effectiveFates", "totalTargets", "prob", "avgPulls", "avgDust", "avgBallsBack", "theoryAvg", "netCost"]
  if (!input || input.names.wA === input.names.wB || !numericFields.every(field => isFiniteNumber(value[field])) ||
      !(value.estimatedReturn === null || isFiniteNumber(value.estimatedReturn)) ||
      !Array.isArray(value.pullCounts) || value.pullCounts.length > 100000 ||
      !Array.isArray(value.histData) || value.histData.length !== 40 ||
      !Array.isArray(value.topCombos) || value.topCombos.length > 15) return null

  const pulls: number[] = []
  for (const pair of value.pullCounts) {
    if (!Array.isArray(pair) || pair.length !== 2 ||
        !Number.isSafeInteger(pair[0]) || pair[0] < 1 ||
        !Number.isSafeInteger(pair[1]) || pair[1] < 1 ||
        pair[0] <= (pulls[pulls.length - 1] ?? 0) || pulls.length + pair[1] > 100000) return null
    for (let index = 0; index < pair[1]; index++) pulls.push(pair[0])
  }
  if (pulls.length !== 100000 ||
      !value.histData.every(bin => isRecord(bin) && typeof bin.name === "string" &&
        typeof bin.范围 === "string" && Number.isSafeInteger(bin.发生次数) && Number(bin.发生次数) >= 0) ||
      !value.topCombos.every(pair => Array.isArray(pair) && pair.length === 2 &&
        typeof pair[0] === "string" && Number.isSafeInteger(pair[1]) && pair[1] > 0)) return null

  const marker = value.budgetMarker
  if (marker !== null && (!isRecord(marker) || typeof marker.bin !== "string" ||
      !isFiniteNumber(marker.pulls) || typeof marker.includesEstimatedReturn !== "boolean" ||
      (marker.labelAnchor !== "start" && marker.labelAnchor !== "end"))) return null
  if (!targetFields.every(field => Number.isSafeInteger(input.targets[field]) && input.targets[field] >= 0)) return null
  const report: Record<string, unknown> = { ...value, input, pulls, theoryAvg: getBaselineTheoryAverage(input.targets) }
  delete report.pullCounts
  return report as unknown as SimulationReport
}

export function serializeSession(session: SimulatorSession): string {
  let storedReport = null
  if (session.report) {
    const { pulls, ...report } = session.report
    // Sorted samples repeat heavily. Keep exact counts to avoid storing 100000 numbers on every edit.
    const pullCounts: [number, number][] = []
    for (const pull of pulls) {
      const previous = pullCounts[pullCounts.length - 1]
      if (previous?.[0] === pull) previous[1]++
      else pullCounts.push([pull, 1])
    }
    storedReport = { ...report, pullCounts }
  }
  return JSON.stringify({ version: 1, ...session, report: storedReport })
}

export function readSession(serialized: string): SimulatorSession | null {
  try {
    const value: unknown = JSON.parse(serialized)
    if (!isRecord(value) || value.version !== 1) return null
    const input = readInput(value.input)
    if (!input) return null
    const theme = enabledThemes.find(id => id === value.theme) ?? defaultTheme
    const backgrounds = createSession().backgrounds
    if (isRecord(value.backgrounds)) {
      for (const id of enabledThemes) {
        const background = value.backgrounds[id]
        if (!isRecord(background) || !Array.isArray(background.images) || background.images.length !== 2 ||
            (background.active !== 0 && background.active !== 1)) continue
        const images = background.images
        if (images.every(image => image === "" || themeConfig[id].backgroundImages.includes(image)) &&
            images[background.active] !== "") {
          backgrounds[id] = { images: [images[0], images[1]], active: background.active }
        }
      }
    }
    const report = readReport(value.report)
    const reportNeedsRecalculation = value.reportNeedsRecalculation === true || (value.report != null && report === null)
    return { theme, input, report, reportNeedsRecalculation, backgrounds }
  } catch {
    return null
  }
}

export function restoreSession(): SimulatorSession {
  try {
    const saved = localStorage.getItem(sessionStorageKey)
    const restored = saved ? readSession(saved) : null
    if (restored) return restored
    let legacyTheme = localStorage.getItem("lastSimulatorTheme")
    if (legacyTheme === null) {
      const recent: unknown = JSON.parse(localStorage.getItem("recentSimulatorThemes") || "[]")
      if (Array.isArray(recent) && typeof recent[0] === "string") legacyTheme = recent[0]
    }
    return createSession(legacyTheme === "citlali" ? "citlali" : defaultTheme)
  } catch {
    return createSession()
  }
}
