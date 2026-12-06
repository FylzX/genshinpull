"use client"

import { useState, useEffect, useRef, type CSSProperties, type ReactNode } from "react"
import { ChevronDown, Hourglass, ImageIcon, Sparkles, Target, Wallet } from "lucide-react"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

import avatarData from "../avatar.json"
import weapons from "../weapon.json"
import weaponIcons from "../weapon-icons.json"
import characterElements from "../character-elements.json"
import { CalculateButton } from "./calculate-button"
import { CapturingRadianceInput } from "./capturing-radiance-input"
import { NumberInput, StepperInput } from "./number-input"
import { SimulatorFloatingControls } from "./simulator-floating-controls"
import { LINK_CLASS, SimulatorHeader } from "./simulator-header"
import { PANEL, SimulatorResults } from "./simulator-results"
import { themeConfig } from "./theme-config"
import type { SimulatorThemeProps } from "./theme-types"
import { PITY_LIMITS, useSimulatorState } from "./simulator-state"

const CHAR_LIST = avatarData.map(item => item.zh);
const ELEMENT_BADGE_SIZE = "w-8 h-8";
const ELEMENT_COLORS: Record<string, string> = {
  pyro: "rgb(240, 80, 80)",
  hydro: "rgb(60, 155, 240)",
  anemo: "rgb(45, 235, 160)",
  geo: "rgb(240, 185, 45)",
  electro: "rgb(225, 75, 240)",
  dendro: "rgb(75, 235, 55)",
  cryo: "rgb(55, 220, 240)",
};

const getCharacterElement = (en: string) =>
  (characterElements as Record<string, string>)[en];
const pickWeightedImage = (candidates: string[]) => {
  if (candidates.length === 0) return "";
  const weightedImage = "/backgrounds/bg6.webp";
  if (!candidates.includes(weightedImage) || candidates.length === 1) {
    return candidates[Math.floor(Math.random() * candidates.length)];
  }
  if (Math.random() < 0.45) return weightedImage;
  const otherCandidates = candidates.filter(img => img !== weightedImage);
  return otherCandidates[Math.floor(Math.random() * otherCandidates.length)];
};

const FIELD_LABEL = "text-[13px] font-semibold text-zinc-700 dark:text-zinc-300"
const BOX_INPUT = "h-12 rounded-xl border-zinc-200 bg-white/80 text-base tabular-nums md:h-12 md:text-base dark:border-zinc-700 dark:bg-black/40"

// Copies to constellation / refinement, assuming none owned yet.
const describeCopies = (copies: number, isChar: boolean) => {
  if (!Number.isSafeInteger(copies) || copies <= 0) return "不抽"
  return isChar
    ? copies > 7 ? "满命+" : `${copies - 1} 命`
    : copies > 5 ? "满精+" : `${copies} 精`
}

function InputError({ id, message }: { id: string; message?: string }) {
  return message ? <p id={id} role="alert" className="text-sm font-medium text-red-700 dark:text-red-300">{message}</p> : null
}

function FormSection({ step, icon, title, children }: { step: number; icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={`form-step-${step}`} className="space-y-4">
      <h2 id={`form-step-${step}`} className="flex items-center gap-2.5 text-base font-bold text-zinc-900 dark:text-zinc-50">
        <span className="grid size-7 place-items-center rounded-lg bg-theme-accent/25 text-theme-ink">{icon}</span>
        <span><span className="sr-only">第 {step} 步: </span>{title}</span>
      </h2>
      {children}
    </section>
  )
}

function OptionToggle({ id, checked, onChange, label, description }: { id: string; checked: boolean; onChange: (checked: boolean) => void; label: ReactNode; description?: ReactNode }) {
  return (
    <label htmlFor={id} className={`flex cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-3 transition-colors ${checked ? "border-theme-accent bg-theme-accent/12" : "border-zinc-200 bg-white/60 hover:border-zinc-300 dark:border-zinc-700 dark:bg-black/30"}`}>
      <input
        type="checkbox"
        id={id}
        checked={checked}
        onChange={event => onChange(event.target.checked)}
        aria-describedby={description ? `${id}-help` : undefined}
        className="simulator-checkbox mt-0.5 size-5 shrink-0 cursor-pointer rounded-md accent-theme-accent"
      />
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-zinc-800 select-none dark:text-zinc-200">{label}</span>
        {description && <span id={`${id}-help`} className="mt-0.5 block text-xs text-zinc-600 dark:text-zinc-400">{description}</span>}
      </span>
    </label>
  )
}

export function CitlaliInterface({ theme, currentBackground, onBackgroundChange, themeToggle }: SimulatorThemeProps) {
  const appearance = themeConfig[theme]
  const footer = appearance.messages.footer
  const weaponList = appearance.pinFeaturedWeapon && appearance.featuredWeapon
    ? [appearance.featuredWeapon, ...weapons.filter(name => name !== appearance.featuredWeapon)]
    : weapons
  const initializedBackgroundThemes = useRef(new Set<SimulatorThemeProps["theme"]>())

  const [showScrollTop, setShowScrollTop] = useState(false);
  const resultRef = useRef<HTMLDivElement>(null);

  const {
    fates, setFates, primos, setPrimos, useStarglitter, setUseStarglitter,
    simCount, loading, targets, setTargets, names, setNames,
    report, reportNeedsRecalculation, reportIsStale, inputErrors, startSim, effectiveFates, estimatedReturn, ready, saveFailed,
  } = useSimulatorState();

  useEffect(() => {
    const imagePool = appearance.backgroundImages;
    if (!ready || currentBackground || imagePool.length === 0 || initializedBackgroundThemes.current.has(theme)) return;
    initializedBackgroundThemes.current.add(theme)

    const getRecentImages = () => {
      try {
        const stored = JSON.parse(localStorage.getItem('recentBgImgs') || '[]');
        return Array.isArray(stored) ? stored.filter((img): img is string => typeof img === 'string') : [];
      } catch {
        return [];
      }
    };

    const rememberImage = (img: string) => {
      try {
        const recent = [img, ...getRecentImages().filter(item => item !== img)].slice(0, 3);
        localStorage.setItem('recentBgImgs', JSON.stringify(recent));
      } catch {}
    };

    const recentImages = getRecentImages();
    const candidates = imagePool.filter(img => !recentImages.includes(img));
    const initialImg = pickWeightedImage(candidates.length > 0 ? candidates : imagePool);
    rememberImage(initialImg);
    onBackgroundChange(initialImg);

    imagePool.forEach(src => {
      const img = new Image();
      img.src = src;
    });
  }, [appearance.backgroundImages, currentBackground, onBackgroundChange, theme, ready]);

  useEffect(() => {
    const el = resultRef.current;
    // Desktop shows results beside the form already; only scroll when they stack below it.
    if (!report || !el?.offsetParent || window.matchMedia("(min-width: 1024px)").matches) return;
    // 用 offsetTop 而不是 scrollIntoView: zoom-in 动画的 transform 会让后者滚过头
    let top = 0;
    for (let node: HTMLElement | null = el; node; node = node.offsetParent as HTMLElement | null) top += node.offsetTop;
    window.scrollTo({ top: top - 16, behavior: "smooth" });
  }, [report]);

  useEffect(() => {
    const handleScroll = () => setShowScrollTop(window.scrollY > 240);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleNextImage = () => {
    const imagePool = appearance.backgroundImages;
    if (imagePool.length <= 1) return;

    const currentImg = currentBackground;
    let recentImages: string[] = [];
    try {
      const stored = JSON.parse(localStorage.getItem('recentBgImgs') || '[]');
      recentImages = Array.isArray(stored) ? stored.filter((img): img is string => typeof img === 'string') : [];
    } catch {}
    const excludedImages = Array.from(new Set([currentImg, ...recentImages]));
    let candidates = imagePool.filter(img => !excludedImages.includes(img));
    if (candidates.length === 0) {
      candidates = imagePool.filter(img => img !== currentImg);
    }
    const nextImg = pickWeightedImage(candidates);
    onBackgroundChange(nextImg);

    try {
      const recent = [nextImg, ...recentImages.filter(img => img !== nextImg)].slice(0, 3);
      localStorage.setItem('recentBgImgs', JSON.stringify(recent));
    } catch {}
  };

  const fields = [
    { label: "角色 A", key: "cA", targetKey: "charA", list: CHAR_LIST, isChar: true },
    { label: "角色 B", key: "cB", targetKey: "charB", list: CHAR_LIST, isChar: true },
    { label: "武器 A", key: "wA", targetKey: "weapA", list: weaponList, isChar: false },
    { label: "武器 B", key: "wB", targetKey: "weapB", list: weaponList, isChar: false },
  ] as const;
  const sameWeaponBanner = targets.sameWeaponBanner ?? true;
  const showBackgroundSwitch = appearance.backgroundImages.length > 1
  const validBudget = Number.isSafeInteger(effectiveFates) && effectiveFates >= 0
  const primoPulls = Number.isSafeInteger(primos) && primos >= 0 ? Math.floor(primos / 160) : null

  const isFeaturedCharacter = (name: string) => name === appearance.featuredCharacter;
  const isFeaturedWeapon = (name: string) => name === appearance.featuredWeapon;
  return (
    <div className="theme-transition">
      <div className="relative min-h-screen px-3 py-4 sm:px-6 md:py-8">
        <div className="mx-auto max-w-7xl space-y-5">

          <SimulatorHeader
            title="原神抽卡概率计算器"
            githubLabel="Github项目地址"
            readmeLabel={appearance.readmeLabel}
            readmeHref={appearance.readmeHref}
            probHref={appearance.probabilityHref}
            actions={<>
              {showBackgroundSwitch && (
                <button type="button" onClick={handleNextImage} className={LINK_CLASS}>
                  <ImageIcon size={16} aria-hidden="true" className="text-theme-ink" />切换背景
                </button>
              )}
              {themeToggle}
            </>}
          />
          {saveFailed && (
            <p role="status" className="glass-panel px-4 py-3 text-sm text-amber-800">
              浏览器未能保存本次记录，下次打开可能无法恢复。
            </p>
          )}

          <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
            <form
              aria-label="设定目标与卡池状态"
              noValidate
              onSubmit={event => event.preventDefault()}
              className={`${PANEL} motion-enter space-y-7`}
              style={{ "--motion-i": 1 } as CSSProperties}
            >
              <FormSection step={1} icon={<Wallet size={16} aria-hidden="true" />} title="我的资源">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor={`${theme}-fates`} className={FIELD_LABEL}>纠缠之缘 (粉球)</Label>
                    <NumberInput id={`${theme}-fates`} min={0} value={fates} onValueChange={setFates} inputMode="numeric"
                      aria-invalid={!!inputErrors.fates} aria-describedby={inputErrors.fates ? `${theme}-fates-error` : undefined}
                      className={BOX_INPUT} />
                    <InputError id={`${theme}-fates-error`} message={inputErrors.fates} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor={`${theme}-primos`} className={FIELD_LABEL}>原石</Label>
                    <div className="relative">
                      <NumberInput id={`${theme}-primos`} min={0} value={primos} onValueChange={setPrimos} inputMode="numeric"
                        aria-invalid={!!inputErrors.primos} aria-describedby={`${theme}-primos-pulls${inputErrors.primos ? ` ${theme}-primos-error` : ""}`}
                        className={`${BOX_INPUT} pr-16`} />
                      <span id={`${theme}-primos-pulls`} className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs font-medium text-zinc-500">
                        {primoPulls === null ? "" : `≈ ${primoPulls} 抽`}
                      </span>
                    </div>
                    <InputError id={`${theme}-primos-error`} message={inputErrors.primos} />
                  </div>
                </div>

                <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1 rounded-xl bg-theme-accent/15 px-4 py-3" aria-live="polite">
                  <p className="text-sm text-zinc-700 dark:text-zinc-300">
                    可用 <span className="text-2xl font-black tabular-nums text-theme-ink">{validBudget ? effectiveFates : "—"}</span> 抽
                  </p>
                  {useStarglitter && (
                    <p className="text-sm text-zinc-700 dark:text-zinc-300">
                      {estimatedReturn !== null ? (
                        <>预计返还 <b className="tabular-nums text-theme-ink">{estimatedReturn}</b> 抽, 共 <b className="tabular-nums text-theme-ink">{effectiveFates + estimatedReturn}</b> 抽</>
                      ) : (
                        <span className="text-zinc-500">{reportIsStale ? "返还需重新计算后估算" : report ? "返还暂无法估算" : "返还将在计算后估算"}</span>
                      )}
                    </p>
                  )}
                </div>

                <OptionToggle
                  id={`${theme}-use-starglitter`}
                  checked={useStarglitter}
                  onChange={setUseStarglitter}
                  label="算上返还星辉 (近似)"
                  description="抽到的四星、五星会返还星辉, 可在商店换成粉球继续抽"
                />
              </FormSection>

              <FormSection step={2} icon={<Hourglass size={16} aria-hidden="true" />} title="卡池状态">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {([["charPity", "角色池已垫"], ["weapPity", "武器池已垫"]] as const).map(([field, label]) => (
                    <div key={field} className="space-y-1.5">
                      <Label htmlFor={`${theme}-${field}`} className={FIELD_LABEL}>{label}</Label>
                      <div className="relative">
                        <NumberInput
                          id={`${theme}-${field}`} min={0} max={PITY_LIMITS[field]} inputMode="numeric"
                          value={targets[field] ?? 0}
                          onValueChange={value => setTargets(previous => ({ ...previous, [field]: value }))}
                          aria-invalid={!!inputErrors[field]} aria-describedby={inputErrors[field] ? `${theme}-${field}-error` : undefined}
                          className={`${BOX_INPUT} pr-12`}
                        />
                        <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs text-zinc-500">/ {PITY_LIMITS[field]}</span>
                      </div>
                      <InputError id={`${theme}-${field}-error`} message={inputErrors[field]} />
                    </div>
                  ))}
                  <div className="col-span-2 sm:col-span-1">
                    <CapturingRadianceInput
                      id={`${theme}-initial-char-counter`}
                      value={targets.initialCharCounter ?? 1}
                      onValueChange={value => setTargets(previous => ({ ...previous, initialCharCounter: value }))}
                    />
                  </div>
                </div>
                <OptionToggle
                  id={`${theme}-char-guaranteed`}
                  checked={!!targets.isCharGuaranteed}
                  onChange={checked => setTargets(previous => ({ ...previous, isCharGuaranteed: checked }))}
                  label="下一个角色必定 UP (大保底)"
                  description="上一个五星歪了常驻角色时勾选"
                />
              </FormSection>

              <FormSection step={3} icon={<Target size={16} aria-hidden="true" />} title="抽取目标">
                <p className="-mt-2 text-xs text-zinc-600 dark:text-zinc-400">数量按尚未拥有计算: 角色 1 个 = 0 命, 武器 1 把 = 1 精</p>
                <div className="space-y-3">
                  {fields.map(item => {
                    const copies = targets[item.targetKey]
                    const errorKey = item.key === "cB" || item.key === "wB" ? item.key : undefined
                    const nameError = errorKey ? inputErrors[errorKey] : undefined
                    return (
                      <div key={item.key} className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <Label htmlFor={`${theme}-${item.targetKey}`} className={FIELD_LABEL}>{item.label}</Label>
                          <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${copies > 0 ? "bg-theme-accent/25 text-theme-ink" : "bg-zinc-100 text-zinc-500 dark:bg-zinc-800"}`}>
                            {describeCopies(copies, item.isChar)}
                          </span>
                        </div>
                        <div className="flex items-stretch gap-2">
                          <Select value={names[item.key]} onValueChange={value => setNames(previous => ({ ...previous, [item.key]: value }))}>
                            <SelectTrigger
                              aria-label={item.label + " 名称"}
                              aria-invalid={!!nameError}
                              aria-describedby={nameError ? `${theme}-${item.key}-error` : undefined}
                              className={`
                              !h-14 min-w-0 flex-1 rounded-xl border-zinc-200 bg-white/80 text-left transition-all dark:border-zinc-700 dark:bg-black/40
                              [&>span]:!line-clamp-none [&>span]:flex [&>span]:items-center [&>span]:flex-1 [&>span]:min-w-0
                              [&_[data-avatar-container]]:!size-10 [&_[data-weapon-icon-container]]:!size-10
                              ${isFeaturedCharacter(names[item.key]) && item.isChar ? `theme-featured-character border-theme-accent ring-2 ring-theme-accent/30` : ''}
                              ${isFeaturedWeapon(names[item.key]) && !item.isChar ? 'border-theme-accent font-bold' : ''}
                            `}>
                              <SelectValue />
                            </SelectTrigger>

                            <SelectContent
                              className="w-[92vw] max-w-[900px] max-h-[50vh] overflow-y-auto overscroll-contain touch-pan-y bg-white/30 dark:bg-black/30 backdrop-blur-xl border border-white/40 shadow-2xl rounded-2xl p-2 sm:p-4"
                            >
                              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 sm:gap-3">
                                {item.list.map((name, index) => {
                                    const charInfo = item.isChar ? avatarData.find(a => a.zh === name) : undefined;
                                    const icon = item.isChar ? charInfo?.icon : (weaponIcons as Record<string, string>)[name];
                                    const element = charInfo?.en ? getCharacterElement(charInfo.en) : undefined;
                                    const elementColor = element ? ELEMENT_COLORS[element] : undefined;
                                    const featured = item.isChar ? isFeaturedCharacter(name) : isFeaturedWeapon(name);
                                    return (
                                      <SelectItem
                                        key={name}
                                        value={name}
                                        style={{ "--motion-i": Math.min(index, 20) } as CSSProperties}
                                        className={`
                                          motion-pop group relative !p-[6px] rounded-xl cursor-pointer transition-all duration-300 [&>span:last-child]:w-full
                                          [&>span.absolute]:hidden
                                          ${featured
                                            ? `${item.isChar ? 'theme-featured-character ' : ''}bg-theme-accent/30 hover:bg-theme-hover-surface border-2 border-theme-accent`
                                            : 'bg-white/40 dark:bg-zinc-800/40 hover:bg-white dark:hover:bg-zinc-700 border border-white/50'}
                                        `}
                                      >
                                        <div className="flex w-full min-w-0 items-center gap-1.5 overflow-hidden sm:gap-3 sm:pr-1">
                                          <div data-avatar-container={item.isChar || undefined} data-weapon-icon-container={!item.isChar || undefined} className="w-9 h-9 sm:w-[44px] sm:h-[44px] rounded-md overflow-hidden flex-shrink-0 shadow-sm border border-zinc-300/80 dark:border-zinc-600/80 flex items-center justify-center bg-white/50 dark:bg-zinc-800/50 transition-all">
                                            {icon ? (
                                              // eslint-disable-next-line @next/next/no-img-element
                                              <img src={icon} alt={item.isChar ? name : ""} className={`w-full h-full ${item.isChar ? 'object-cover' : 'object-contain'}`} />
                                            ) : (
                                              <div className="w-full h-full bg-zinc-300 dark:bg-zinc-700" />
                                            )}
                                          </div>
                                          <span className={`text-sm sm:text-[15px] text-left font-bold block flex-1 min-w-0 ${item.isChar ? 'whitespace-nowrap truncate' : 'whitespace-normal leading-snug'} ${featured ? 'text-theme-ink group-hover:text-theme-hover-foreground' : 'text-zinc-800 dark:text-zinc-200'}`}>
                                            {name}
                                          </span>
                                          {element && (
                                            <span
                                              data-element-badge
                                              className={`${ELEMENT_BADGE_SIZE} relative ml-auto flex-shrink-0 overflow-hidden rounded-md border-2 border-transparent bg-transparent`}
                                            >
                                              {/* eslint-disable-next-line @next/next/no-img-element */}
                                              <img
                                                src={`/elements/${element}.webp`}
                                                alt=""
                                                aria-hidden="true"
                                                className={`absolute ${element === "cryo" ? "left-[calc(50%+1.2px)]" : "left-[calc(50%+1.3px)]"} top-1/2 object-contain brightness-0 ${element === "dendro" ? "h-[28px] w-[28px]" : element === "cryo" ? "h-[26px] w-[26px]" : "h-[25px] w-[25px]"}`}
                                                style={elementColor ? {
                                                  filter: `brightness(0) drop-shadow(${elementColor} 0 -32px 0)`,
                                                  transform: "translate(-50%, calc(-50% + 32px))",
                                                } : undefined}
                                              />
                                            </span>
                                          )}
                                        </div>
                                      </SelectItem>
                                    )
                                })}
                              </div>
                            </SelectContent>
                          </Select>
                          <StepperInput
                            id={`${theme}-${item.targetKey}`}
                            label={`${item.label}数量`}
                            min={0}
                            inputMode="numeric"
                            value={copies}
                            onValueChange={value => setTargets(previous => ({ ...previous, [item.targetKey]: value }))}
                            aria-invalid={!!inputErrors[item.targetKey]}
                            aria-describedby={inputErrors[item.targetKey] ? `${theme}-${item.targetKey}-error` : undefined}
                            className="!h-14 w-[7.5rem] shrink-0 sm:w-[8.5rem]"
                          />
                        </div>
                        <InputError id={`${theme}-${item.targetKey}-error`} message={inputErrors[item.targetKey]} />
                        {item.key === "cB" && <InputError id={`${theme}-cB-error`} message={inputErrors.cB} />}
                        {item.key === "wB" && <InputError id={`${theme}-wB-error`} message={inputErrors.wB ? appearance.messages.duplicateWeapon : undefined} />}
                      </div>
                    )
                  })}
                </div>
                <OptionToggle
                  id={`${theme}-same-weapon-banner`}
                  checked={sameWeaponBanner}
                  onChange={checked => setTargets(previous => ({ ...previous, sameWeaponBanner: checked }))}
                  label="武器 A 与武器 B 为同一期限定武器"
                  description={sameWeaponBanner ? "定轨 A 时抽到 B, 计入 B 的目标" : "先抽 A, 再抽 B, 歪出的武器不计入目标"}
                />
                <InputError id={`${theme}-targets-error`} message={inputErrors.targets} />
              </FormSection>

              <div className="sticky bottom-3 z-10 -mx-2 rounded-2xl bg-white/75 p-2 shadow-lg backdrop-blur-md dark:bg-zinc-900/75">
                <CalculateButton type="submit" loading={loading} onClick={startSim} className="w-full" />
              </div>
            </form>

            <div ref={resultRef} className="min-w-0 space-y-5">
              {reportNeedsRecalculation && (
                <p role="status" className="glass-panel px-4 py-3 text-sm text-amber-800">
                  上次报告已失效，请检查武器选择并重新计算。
                </p>
              )}
              {report ? (
                <SimulatorResults
                  key={report.runId}
                  report={report}
                  theme={theme}
                  simCount={simCount}
                  isStale={reportIsStale}
                  loading={loading}
                  onRecalculate={startSim}
                />
              ) : (
                <section className={`${PANEL} motion-enter flex flex-col items-center px-6 py-12 text-center lg:py-20`} style={{ "--motion-i": 2 } as CSSProperties}>
                  <span className="grid size-16 place-items-center rounded-2xl bg-theme-accent/25 text-theme-ink">
                    <Sparkles size={30} aria-hidden="true" />
                  </span>
                  <h2 className="mt-5 text-xl font-bold text-zinc-900 dark:text-zinc-50">结果会显示在这里</h2>
                  <p className="mt-2 max-w-sm text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                    填好资源、卡池状态和想要的角色或武器, 点击「开始计算」。我们会模拟 {simCount.toLocaleString()} 次抽卡, 告诉你成功率、所需抽数和消耗分布。
                  </p>
                  <ol className="mt-6 grid w-full max-w-md gap-2 text-left text-sm sm:grid-cols-3">
                    {["填写粉球和原石", "填写已垫抽数", "选好目标数量"].map((text, index) => (
                      <li key={text} className="flex items-center gap-2 rounded-xl bg-white/60 px-3 py-2.5 text-zinc-700 dark:bg-zinc-900/60 dark:text-zinc-300">
                        <span className="grid size-5 shrink-0 place-items-center rounded-full bg-zinc-900 text-[11px] font-bold text-white dark:bg-zinc-100 dark:text-zinc-900">{index + 1}</span>
                        {text}
                      </li>
                    ))}
                  </ol>
                </section>
              )}
            </div>
          </div>

          {footer && (
            <>
              <div className="glass-panel motion-enter mx-auto flex max-w-md flex-col items-center gap-1 px-6 py-5 text-center" style={{ "--motion-i": 3 } as CSSProperties}>
                <p className="font-bold text-zinc-800 dark:text-zinc-200">{footer.title}</p>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">{footer.detail}</p>
                <ChevronDown size={26} aria-hidden="true" className="mt-1 animate-bounce text-theme-ink" />
              </div>
              <div className="h-[100vh] w-full bg-transparent pointer-events-none" />
            </>
          )}

        </div>
      </div>

      <SimulatorFloatingControls
        showScrollTop={showScrollTop}
        onScrollTop={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        onNextImage={handleNextImage}
        showBackgroundSwitch={showBackgroundSwitch}
      />
    </div>
  )
}

