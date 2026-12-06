import type { CSSProperties } from "react"
import backgrounds from "../background.json"

// 主主题：用于首次访问或没有有效主题记录时；已有访问记录优先恢复。
// 可选 "default"、"citlali"、"odette"；指定未启用的主题时回退到 "default"。
export const primaryTheme: SimulatorTheme = "citlali"

type ThemeConfig = {
  enabled: boolean
  colors: {
    accent: string
    accentHover: string
    accentHoverSurface: string
    accentHoverForeground: string
    accentSurface: string
    accentSurfaceDark50: string
    // Card background in dark mode.
    night: string
    chartStart: string
    chartMiddle: string
    chartEnd: string
    chartCursor: string
  }
  featuredCharacter: string | null
  featuredWeapon: string | null
  pinFeaturedWeapon: boolean
  backgroundImages: string[]
  readmeHref: string
  readmeLabel: string
  probabilityHref: string
  messages: {
    duplicateWeapon: string
    negativeResources: { title: string; detail: string }
    emptyTargets: { title: string; detail: string }
    footer: { title: string; detail: string } | null
  }
}

type ThemeRegistry = Record<string, ThemeConfig> & {
  default: Omit<ThemeConfig, "enabled"> & { enabled: true }
  citlali: Omit<ThemeConfig, "enabled"> & { enabled: true }
}

export const themeConfig = {
  default: {
    enabled: true,
    colors: {
      accent: "rgb(46, 218, 255)",
      accentHover: "rgb(24, 185, 224)",
      accentHoverSurface: "rgba(46, 218, 255, 0.12)",
      accentHoverForeground: "rgb(24, 24, 27)",
      accentSurface: "#e0fbff",
      accentSurfaceDark50: "rgba(18, 59, 74, 0.5)",
      night: "#09090b",
      chartStart: "#18b9e0",
      chartMiddle: "#70dcf3",
      chartEnd: "#b8eff8",
      chartCursor: "rgb(46, 218, 255)",
    },
    featuredCharacter: null,
    featuredWeapon: null,
    pinFeaturedWeapon: false,
    backgroundImages: backgrounds.default.images,
    readmeHref: "/readme_default.html",
    readmeLabel: "使用说明",
    probabilityHref: "/prob_default.html",
    messages: {
      duplicateWeapon: "武器 A 与武器 B 不能重复选择",
      negativeResources: {
        title: "请输入非负整数",
        detail: "请检查原石和粉球数量",
      },
      emptyTargets: {
        title: "请至少填写一项抽取目标",
        detail: "",
      },
      footer: null,
    },
  },
  citlali: {
    enabled: true,
    // Rose leads, lavender and sky follow it in the chart, plum anchors dark mode.
    colors: {
      accent: "#E08EB9",
      accentHover: "#B99DDA",
      accentHoverSurface: "#E9B8D9",
      accentHoverForeground: "#39304F",
      accentSurface: "#F6E6F1",
      accentSurfaceDark50: "rgba(119, 121, 198, 0.2)",
      night: "#39304F",
      chartStart: "#E08EB9",
      chartMiddle: "#B99DDA",
      chartEnd: "#83B8DC",
      chartCursor: "#7779C6",
    },
    featuredCharacter: "茜特菈莉",
    featuredWeapon: "祭星者之望",
    pinFeaturedWeapon: true,
    backgroundImages: backgrounds.citlali.images,
    readmeHref: "/readme_citlali.html",
    readmeLabel: "[点这里]奶奶给你准备的使用说明",
    probabilityHref: "/prob_citlali.html",
    messages: {
      duplicateWeapon: "选同一把武器是什么意思, 故意为难奶奶我啊",
      negativeResources: {
        title: "怎么,负债累累还想来抽卡?",
        detail: "奶奶我可没时间陪你在这里浪费, 哼!",
      },
      emptyTargets: {
        title: "怎么, 谁都不想抽?",
        detail: "奶奶我可没时间陪你在这里浪费, 哼!",
      },
      footer: {
        title: "下滑欣赏奶奶我的美貌~",
        detail: "不想看？哼，随便你！我，我才不在乎呢...",
      },
    },
  },
  odette: {
    enabled: false,
    colors: {
      accent: "rgb(46, 218, 255)",
      accentHover: "rgb(24, 185, 224)",
      accentHoverSurface: "rgba(46, 218, 255, 0.12)",
      accentHoverForeground: "rgb(24, 24, 27)",
      accentSurface: "#e0fbff",
      accentSurfaceDark50: "rgba(18, 59, 74, 0.5)",
      night: "#09090b",
      chartStart: "#f1aec9",
      chartMiddle: "#fcccee",
      chartEnd: "#92e7ef",
      chartCursor: "#FFB7C5",
    },
    featuredCharacter: "奥黛塔",
    featuredWeapon: "白湖冬羽",
    pinFeaturedWeapon: false,
    backgroundImages: backgrounds.odette.images,
    readmeHref: "/readme_odette.html",
    readmeLabel: "[点这里]奥黛塔准备的使用说明",
    probabilityHref: "/prob_odette.html",
    messages: {
      duplicateWeapon: "武器 A 与武器 B 不能重复选择",
      negativeResources: {
        title: "原石或粉球数量存在负数",
        detail: ":(",
      },
      emptyTargets: {
        title: "角色A与角色B目标均为0",
        detail: ":(",
      },
      footer: {
        title: "谢谢你的支持",
        detail: "下面是我的照片",
      },
    },
  },
} satisfies ThemeRegistry

export type SimulatorTheme = keyof typeof themeConfig

export function getThemeStyle(theme: SimulatorTheme): CSSProperties {
  const colors = themeConfig[theme].colors
  return {
    "--theme-accent": colors.accent,
    "--theme-accent-hover": colors.accentHover,
    "--theme-accent-hover-surface": colors.accentHoverSurface,
    "--theme-accent-hover-foreground": colors.accentHoverForeground,
    "--theme-accent-surface": colors.accentSurface,
    "--theme-accent-surface-dark-50": colors.accentSurfaceDark50,
    "--theme-night": colors.night,
    "--motion-accent": colors.accent,
  } as CSSProperties
}
