"use client"

import { memo, useSyncExternalStore } from "react"
import { Moon, Palette, Sun } from "lucide-react"
import { Button } from "@/components/ui/button"

const FLOATING_BUTTON_SIZE = "size-13 flex-col gap-1 px-0 text-[11px] leading-none sm:h-10 sm:w-auto sm:flex-row sm:gap-1.5 sm:text-sm"

type SimulatorFloatingControlsProps = {
  showScrollTop: boolean
  onScrollTop: () => void
  onNextImage: () => void
  showBackgroundSwitch: boolean
}

export function SimulatorFloatingControls({ showScrollTop, onScrollTop, onNextImage, showBackgroundSwitch }: SimulatorFloatingControlsProps) {
  return (
    <div className="fixed bottom-[5.5rem] sm:bottom-[4.75rem] right-3 sm:right-6 z-40 flex flex-col items-end gap-3">
      <div className={`absolute bottom-[100%] right-0 mb-3 transition-all duration-500 ease-out origin-bottom ${showScrollTop ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-4 scale-95 pointer-events-none'}`}>
        <Button onClick={onScrollTop} className={`${FLOATING_BUTTON_SIZE} sm:px-4 rounded-xl bg-white/70 hover:bg-white/90 dark:bg-zinc-800/80 dark:hover:bg-zinc-700 backdrop-blur-md shadow-md border border-theme-accent/40 flex items-center justify-center text-theme-accent font-bold group transition-all`}>
          <svg className="w-4 h-4 animate-bounce group-hover:animate-none group-hover:-translate-y-0.5 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" /></svg>
          <span className="max-sm:text-zinc-600 dark:max-sm:text-zinc-300">返回顶部</span>
        </Button>
      </div>
      {showBackgroundSwitch && (
        <Button onClick={onNextImage} variant="outline" className={`animate-in fade-in slide-in-from-bottom-2 duration-500 ${FLOATING_BUTTON_SIZE} sm:px-3 rounded-xl bg-white/60 hover:bg-white/80 dark:bg-black/60 dark:hover:bg-black/80 backdrop-blur-md border border-white/40 text-theme-accent shadow-md flex items-center justify-center font-bold transition-all`}>
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path><circle cx="12" cy="13" r="4"></circle></svg>
          <span className="max-sm:text-zinc-600 dark:max-sm:text-zinc-300">切换背景</span>
        </Button>
      )}
    </div>
  )
}

export const SimulatorThemeToggle = memo(function SimulatorThemeToggle({ onToggleTheme, disabled = false }: { onToggleTheme: (origin: { x: number; y: number }) => void; disabled?: boolean }) {
  return (
    <Button
      onClick={event => {
        const rect = event.currentTarget.getBoundingClientRect()
        onToggleTheme({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 })
      }}
      disabled={disabled}
      title={disabled ? "当前仅启用一个主题" : "切换主题"}
      variant="outline"
      className={`${FLOATING_BUTTON_SIZE} sm:px-3 rounded-xl bg-white/40 hover:bg-white/60 dark:bg-black/40 dark:hover:bg-black/60 backdrop-blur-md border border-white/30 text-zinc-800 dark:text-zinc-200 shadow-md flex items-center justify-center font-bold transition-all`}
    >
      <Palette size={18} aria-hidden="true" className="sm:hidden" />
      <span>切换主题</span>
    </Button>
  )
})

// layout.tsx sets the initial class before paint; this button only flips it.
const subscribeToRootClass = (onChange: () => void) => {
  const observer = new MutationObserver(onChange)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] })
  return () => observer.disconnect()
}

export function DarkModeToggle() {
  const dark = useSyncExternalStore(subscribeToRootClass, () => document.documentElement.classList.contains("dark"), () => false)
  return (
    <Button
      onClick={() => {
        document.documentElement.classList.toggle("dark", !dark)
        try { localStorage.setItem("colorScheme", dark ? "light" : "dark") } catch {}
      }}
      aria-pressed={dark}
      variant="outline"
      className={`${FLOATING_BUTTON_SIZE} sm:px-3 rounded-xl bg-white/40 hover:bg-white/60 dark:bg-black/40 dark:hover:bg-black/60 backdrop-blur-md border border-white/30 text-zinc-800 dark:text-zinc-200 shadow-md flex items-center justify-center font-bold transition-all`}
    >
      {dark ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
      <span>深色模式</span>
    </Button>
  )
}
