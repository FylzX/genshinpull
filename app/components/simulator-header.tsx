"use client"

import type { ReactNode } from "react"
import { BookOpen, CircleHelp } from "lucide-react"

type SimulatorHeaderProps = {
  title: string
  githubLabel: string
  readmeLabel: string
  readmeHref: string
  probHref: string
  actions?: ReactNode
}

export const LINK_CLASS = "inline-flex h-9 items-center gap-1.5 rounded-full border border-zinc-200/80 bg-white/70 px-3.5 text-sm font-medium text-zinc-700 transition-colors hover:border-theme-accent hover:bg-theme-accent/15 hover:text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900/60 dark:text-zinc-200"

export function SimulatorHeader({ title, githubLabel, readmeLabel, readmeHref, probHref, actions }: SimulatorHeaderProps) {
  return (
    <header className="glass-panel motion-enter flex flex-col gap-4 px-5 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex items-center gap-3.5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icon.png" alt="" className="size-12 shrink-0 rounded-2xl shadow-sm ring-1 ring-black/5" />
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 sm:text-[1.7rem] dark:text-zinc-50">{title}</h1>
          <p className="mt-0.5 text-sm text-zinc-600 dark:text-zinc-400">十万次模拟, 算清你的原石够不够抽到想要的角色和武器</p>
        </div>
      </div>
      <nav aria-label="链接与设置" className="flex flex-wrap items-center gap-2">
        <a href={readmeHref} target="_blank" rel="noopener noreferrer" className={LINK_CLASS}>
          <BookOpen size={16} aria-hidden="true" className="text-theme-ink" />{readmeLabel}
        </a>
        <a href={probHref} target="_blank" rel="noopener noreferrer" className={LINK_CLASS}>
          <CircleHelp size={16} aria-hidden="true" className="text-theme-ink" />这个计算器准吗
        </a>
        <a href="https://github.com/FylzX/genshinpull" target="_blank" rel="noopener noreferrer" className={LINK_CLASS} title={githubLabel}>
          <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
            <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"/>
          </svg>
          <span>GitHub</span>
        </a>
        {actions && <span className="mx-1 hidden h-6 w-px bg-zinc-300 sm:block dark:bg-zinc-700" aria-hidden="true" />}
        {actions}
      </nav>
    </header>
  )
}

export const HEADER_ACTION_CLASS = "inline-flex h-9 items-center gap-1.5 rounded-full bg-zinc-900 px-3.5 text-sm font-medium text-white transition-colors hover:bg-zinc-700 disabled:opacity-40 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
