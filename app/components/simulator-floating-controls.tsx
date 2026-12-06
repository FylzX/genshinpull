"use client"

import { memo } from "react"
import { ArrowUp, ImageIcon, Palette } from "lucide-react"
import { HEADER_ACTION_CLASS } from "./simulator-header"

const FLOATING_BUTTON = "inline-flex size-11 items-center justify-center gap-1.5 rounded-full border border-white/60 bg-white/85 text-sm font-medium text-zinc-800 shadow-lg backdrop-blur-md transition-colors hover:bg-white sm:h-10 sm:w-auto sm:px-4 dark:border-white/10 dark:bg-zinc-900/85 dark:text-zinc-100"

type SimulatorFloatingControlsProps = {
  showScrollTop: boolean
  onScrollTop: () => void
  onNextImage: () => void
  showBackgroundSwitch: boolean
}

// Shown once the header (and its buttons) has scrolled away.
export function SimulatorFloatingControls({ showScrollTop, onScrollTop, onNextImage, showBackgroundSwitch }: SimulatorFloatingControlsProps) {
  return (
    <div
      className={`fixed right-3 bottom-24 z-40 flex flex-col items-end gap-2 transition-all duration-300 sm:right-6 sm:bottom-6 ${showScrollTop ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0"}`}
      inert={!showScrollTop}
    >
      {showBackgroundSwitch && (
        <button type="button" onClick={onNextImage} className={FLOATING_BUTTON} aria-label="切换背景">
          <ImageIcon size={17} aria-hidden="true" className="text-theme-ink" />
          <span className="max-sm:sr-only">切换背景</span>
        </button>
      )}
      <button type="button" onClick={onScrollTop} className={FLOATING_BUTTON} aria-label="返回顶部">
        <ArrowUp size={17} aria-hidden="true" className="text-theme-ink" />
        <span className="max-sm:sr-only">返回顶部</span>
      </button>
    </div>
  )
}

export const SimulatorThemeToggle = memo(function SimulatorThemeToggle({ onToggleTheme, disabled = false }: { onToggleTheme: (origin: { x: number; y: number }) => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={event => {
        const rect = event.currentTarget.getBoundingClientRect()
        onToggleTheme({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 })
      }}
      disabled={disabled}
      title={disabled ? "当前仅启用一个主题" : undefined}
      className={HEADER_ACTION_CLASS}
    >
      <Palette size={16} aria-hidden="true" />
      切换主题
    </button>
  )
})
