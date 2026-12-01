import { primaryTheme, themeConfig } from "./theme-config"
import type { SimulatorTheme } from "./theme-types"

export const themeIds = Object.keys(themeConfig) as SimulatorTheme[]
export const enabledThemes = themeIds.filter(id => id === "default" || id === "citlali" || themeConfig[id].enabled)
export const defaultTheme: SimulatorTheme = enabledThemes.includes(primaryTheme) ? primaryTheme : "default"
