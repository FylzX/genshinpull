"use client"

import { useState, useEffect, useRef, type ReactNode } from "react"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, ReferenceLine } from 'recharts'

import avatarData from "../avatar.json"
import weapons from "../weapon.json"
import weaponIcons from "../weapon-icons.json"
import characterElements from "../character-elements.json"
import { CalculateButton } from "./calculate-button"
import { CapturingRadianceInput } from "./capturing-radiance-input"
import { NumberInput, StepperInput } from "./number-input"
import { SimulatorFloatingControls } from "./simulator-floating-controls"
import { SimulatorHeader } from "./simulator-header"
import { themeConfig } from "./theme-config"
import type { SimulatorThemeProps } from "./theme-types"
import { PITY_LIMITS, useSimulatorState } from "./simulator-state"

const THEME_ACCENT_TEXT = "text-theme-accent"
const THEME_ACCENT_HOVER_TEXT = "group-hover:text-theme-hover-foreground"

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



function AnimatedPercentage({ value }: { value: number }) {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    let startTimestamp: number | null = null;
    let animationFrameId: number;
    // 动画持续时间设定为 800ms
    const duration = 800; 

    const step = (timestamp: number) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      
      // 使用 easeOutQuart 缓动算法：1 - (1-x)^4
      // 效果：数字一开始瞬间飙升，快到终点时丝滑减速停住
      const easeProgress = 1 - Math.pow(1 - progress, 4); 
      
      setDisplayValue(value * easeProgress);

      if (progress < 1) {
        animationFrameId = requestAnimationFrame(step);
      } else {
        setDisplayValue(value);
      }
    };

    setDisplayValue(0); // 每次计算重新归零起跑
    animationFrameId = requestAnimationFrame(step);

    return () => cancelAnimationFrame(animationFrameId);
  }, [value]);

  return <>{displayValue.toFixed(2)}%</>;
}


function InputError({ id, message }: { id: string; message?: string }) {
  return message ? <p id={id} role="alert" className="text-sm text-red-700 dark:text-red-300">{message}</p> : null
}

// Copies to constellation / refinement, assuming none owned yet.
const describeCopies = (copies: number, isChar: boolean) => {
  if (!Number.isSafeInteger(copies) || copies <= 0) return "不抽"
  return isChar
    ? copies > 7 ? "满命+" : `${copies - 1}命`
    : copies > 5 ? "满精+" : `精${copies}`
}

// The whole card toggles the checkbox, so players don't have to hit the box itself.
function OptionToggle({ id, checked, onChange, label, description, className = "" }: { id: string; checked: boolean; onChange: (checked: boolean) => void; label: ReactNode; description?: ReactNode; className?: string }) {
  return (
    <label htmlFor={id} className={`flex w-fit cursor-pointer items-start gap-2 rounded-xl border px-3 py-1 transition-colors ${checked ? "border-theme-accent bg-theme-accent/15" : "border-zinc-200 bg-white/60 hover:border-theme-accent/60 dark:border-zinc-700 dark:bg-black/30"} ${className}`}>
      <input
        type="checkbox"
        id={id}
        checked={checked}
        onChange={event => onChange(event.target.checked)}
        aria-describedby={description ? `${id}-help` : undefined}
        className="simulator-checkbox mt-px size-5 shrink-0 cursor-pointer rounded-sm accent-theme-accent"
      />
      <span>
        <span className="block font-bold text-zinc-700 select-none dark:text-zinc-300">{label}</span>
        {description && <span id={`${id}-help`} className="block text-sm text-zinc-600 dark:text-zinc-300">{description}</span>}
      </span>
    </label>
  )
}

export function CitlaliInterface({ theme, currentBackground, onBackgroundChange }: SimulatorThemeProps) {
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
      } catch (e) {
        return [];
      }
    };

    const rememberImage = (img: string) => {
      try {
        const recent = [img, ...getRecentImages().filter(item => item !== img)].slice(0, 3);
        localStorage.setItem('recentBgImgs', JSON.stringify(recent));
      } catch (e) {}
    };
    
    if (imagePool.length > 0) {
      const recentImages = getRecentImages();
      const candidates = imagePool.filter(img => !recentImages.includes(img));
      const initialImg = pickWeightedImage(candidates.length > 0 ? candidates : imagePool);
      rememberImage(initialImg);
      onBackgroundChange(initialImg);

      imagePool.forEach(src => {
        const img = new Image();
        img.src = src;
      });
    }

  }, [appearance.backgroundImages, currentBackground, onBackgroundChange, theme, ready]);

  useEffect(() => {
    const el = resultRef.current;
    if (!report || !el?.offsetParent) return;
    // 用 offsetTop 而不是 scrollIntoView: zoom-in 动画的 transform 会让后者滚过头
    let top = 0;
    for (let node: HTMLElement | null = el; node; node = node.offsetParent as HTMLElement | null) top += node.offsetTop;
    window.scrollTo({ top: top - 16, behavior: "smooth" });
  }, [report]);

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > window.innerHeight * 0.5) {
        setShowScrollTop(true);
      } else {
        setShowScrollTop(false);
      }
    };
    window.addEventListener("scroll", handleScroll);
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
    } catch (e) {}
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
    } catch (e) {}
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white/95 dark:bg-zinc-900 border shadow-xl p-3 rounded-md">
          <p className="font-bold text-zinc-700 dark:text-zinc-200">{payload[0].payload.范围}</p>
          <p className="text-theme-accent font-black text-lg">落入人数: {payload[0].value.toLocaleString()} 次</p>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">占比: {(payload[0].value / simCount * 100).toFixed(2)}%</p>
        </div>
      );
    }
    return null;
  };

  const fields = [
    { label: "角色A", key: "cA", targetKey: "charA", list: CHAR_LIST, isChar: true },
    { label: "角色B", key: "cB", targetKey: "charB", list: CHAR_LIST, isChar: true },
    { label: "武器A", key: "wA", targetKey: "weapA", list: weaponList, isChar: false },
    { label: "武器B", key: "wB", targetKey: "weapB", list: weaponList, isChar: false },
  ] as const;
  const reportTargets = report?.input.targets;
  const budgetMarker = report?.budgetMarker;
  const sameWeaponBanner = targets.sameWeaponBanner ?? true;

  const isFeaturedCharacter = (name: string) => name === appearance.featuredCharacter;
  const isFeaturedWeapon = (name: string) => name === appearance.featuredWeapon;
  return (
    <div className="theme-transition">
      <div className="min-h-screen p-4 md:p-8 relative">
        <div className="max-w-6xl mx-auto space-y-6">
          
          <SimulatorHeader
            title="原神抽卡概率计算器"
            githubLabel="Github项目地址"
            readmeLabel={appearance.readmeLabel}
            readmeHref={appearance.readmeHref}
            probHref={appearance.probabilityHref}
          />
          {saveFailed && (
            <p role="status" className="rounded-xl bg-white/90 p-3 text-sm text-amber-800 dark:bg-theme-night/90 dark:text-amber-300">
              浏览器未能保存本次记录，下次打开可能无法恢复。
            </p>
          )}
          <Card className="glass-panel motion-enter" style={{ "--motion-i": 1 } as React.CSSProperties}>
            <CardHeader><CardTitle>设定目标与卡池状态</CardTitle></CardHeader>
            <CardContent className="flex flex-col gap-6">
              <div className="flex flex-col">
                <div className="flex flex-wrap items-center gap-x-6 gap-y-3 md:gap-6">
                  <div>
                    <div className="flex items-center gap-2">
                      <Label htmlFor={`${theme}-fates`} className="font-bold text-zinc-700 dark:text-zinc-300">已有粉球:</Label>
                      <NumberInput id={`${theme}-fates`} min={0} value={fates} onValueChange={setFates}
                        aria-invalid={!!inputErrors.fates} aria-describedby={inputErrors.fates ? `${theme}-fates-error` : undefined}
                        className="w-28 bg-white/80 dark:bg-black/40" />
                    </div>
                    <InputError id={`${theme}-fates-error`} message={inputErrors.fates} />
                  </div>
                  
                  <div>
                    <div className="flex items-center gap-2">
                      <Label htmlFor={`${theme}-primos`} className="font-bold text-zinc-700 dark:text-zinc-300">已有原石:</Label>
                      <NumberInput id={`${theme}-primos`} min={0} value={primos} onValueChange={setPrimos}
                        aria-invalid={!!inputErrors.primos} aria-describedby={inputErrors.primos ? `${theme}-primos-error` : undefined}
                        className="w-28 bg-white/80 dark:bg-black/40" />
                    </div>
                    <InputError id={`${theme}-primos-error`} message={inputErrors.primos} />
                  </div>
                  
                  <OptionToggle id={`${theme}-use-starglitter`} checked={useStarglitter} onChange={setUseStarglitter} label="算上返还星辉(近似)" />

                  <CalculateButton loading={loading} onClick={startSim} className="hidden md:inline-flex" />
                </div>

                <div className={`grid transition-[grid-template-rows] duration-500 ease-in-out ${useStarglitter ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
                  <div className="overflow-hidden">
                    <div className="pt-4">
                      <div className="text-zinc-900 dark:text-zinc-100 text-sm font-medium bg-theme-surface/50 dark:bg-theme-surface-dark px-5 py-3 rounded-xl border border-theme-accent/30 w-max shadow-sm">
                        <span className="text-theme-accent font-black text-lg pr-1">{Number.isSafeInteger(effectiveFates) && effectiveFates >= 0 ? effectiveFates : "—"}</span> 有效抽数
                        <span className="ml-2 pr-1">预计返还</span>
                        {estimatedReturn !== null ? (
                          <>
                            <span className="text-theme-accent font-black text-lg px-1">{estimatedReturn}</span> 抽
                            <span className="ml-2 pr-1">共</span>
                            <span className="text-theme-accent font-black text-lg px-1">{effectiveFates + estimatedReturn}</span> 抽
                          </>
                        ) : (
                          <span className="text-theme-accent font-bold px-1">
                            {reportIsStale ? "(请重新计算)" : report ? "(暂无法估算)" : "(待计算)"}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-3 md:gap-6 p-4 rounded-xl bg-theme-surface/50 dark:bg-theme-surface-dark border border-theme-accent/30">
                <div>
                  <div className="flex items-center gap-3">
                    <Label htmlFor={`${theme}-charPity`} className="font-semibold text-zinc-700 dark:text-zinc-300">角色池已垫:</Label>
                    <div className="relative">
                      <NumberInput
                        id={`${theme}-charPity`} min={0} max={PITY_LIMITS.charPity}
                        value={targets.charPity ?? 0}
                        onValueChange={value => setTargets(previous => ({ ...previous, charPity: value }))}
                        aria-invalid={!!inputErrors.charPity} aria-describedby={inputErrors.charPity ? `${theme}-charPity-error` : undefined}
                        className="w-20 bg-white/70 dark:bg-black/70 pr-6 text-center"
                      />
                      <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-zinc-400">抽</span>
                    </div>
                  </div>
                  <InputError id={`${theme}-charPity-error`} message={inputErrors.charPity} />
                </div>

                <div>
                  <div className="flex items-center gap-3">
                    <Label htmlFor={`${theme}-weapPity`} className="font-semibold text-zinc-700 dark:text-zinc-300">武器池已垫:</Label>
                    <div className="relative">
                      <NumberInput
                        id={`${theme}-weapPity`} min={0} max={PITY_LIMITS.weapPity}
                        value={targets.weapPity ?? 0}
                        onValueChange={value => setTargets(previous => ({ ...previous, weapPity: value }))}
                        aria-invalid={!!inputErrors.weapPity} aria-describedby={inputErrors.weapPity ? `${theme}-weapPity-error` : undefined}
                        className="w-20 bg-white/70 dark:bg-black/70 pr-6 text-center"
                      />
                      <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-zinc-400">抽</span>
                    </div>
                  </div>
                  <InputError id={`${theme}-weapPity-error`} message={inputErrors.weapPity} />
                </div>

                <CapturingRadianceInput
                  id={`${theme}-initial-char-counter`}
                  value={targets.initialCharCounter ?? 1}
                  onValueChange={value => setTargets(previous => ({ ...previous, initialCharCounter: value }))}
                />

                <OptionToggle
                  id={`${theme}-char-guaranteed`}
                  checked={!!targets.isCharGuaranteed}
                  onChange={checked => setTargets(previous => ({ ...previous, isCharGuaranteed: checked }))}
                  label="下一个角色必定UP (大保底)"
                />
              </div>

              <div className="grid grid-cols-1 justify-start gap-y-2 border-t border-zinc-200/50 pt-5 md:grid-cols-2 lg:grid-cols-[max-content_max-content] lg:gap-x-6">
                {fields.map(item => (
                  <div key={item.key} className="flex flex-col gap-2">
                    <div className="flex items-center gap-2">
                      <Label htmlFor={`${theme}-${item.targetKey}`} className="text-zinc-500 dark:text-zinc-400">{item.label} 目标</Label>
                      <span aria-live="polite" className={`rounded-full px-2 text-xs leading-[14px] font-bold ${targets[item.targetKey] > 0 ? "bg-theme-accent/25 text-theme-ink" : "bg-zinc-100 text-zinc-500 dark:bg-zinc-800"}`}>
                        {describeCopies(targets[item.targetKey], item.isChar)}
                      </span>
                    </div>
                    <div className="flex w-full items-center gap-2">
                      <Select value={names[item.key]} onValueChange={value => setNames(previous => ({ ...previous, [item.key]: value }))}>
                        <SelectTrigger
                          aria-label={item.label + " 名称"}
                          aria-invalid={!!inputErrors[item.key as "cB" | "wB"]}
                          aria-describedby={inputErrors[item.key as "cB" | "wB"] ? `${theme}-${item.key}-error` : undefined}
                          className={`
                          bg-white/80 dark:bg-black/40 transition-all text-left
                          !h-[60px] min-w-0 w-full md:!w-[230px] rounded-xl [&>span]:!line-clamp-none [&>span]:flex [&>span]:items-center [&>span]:flex-1 [&>span]:min-w-0
                          ${isFeaturedCharacter(names[item.key]) && item.isChar ? `theme-featured-character border-theme-accent ring-2 ring-theme-accent/30` : ''}
                          ${isFeaturedWeapon(names[item.key]) && !item.isChar ? 'text-theme-accent font-bold border-theme-accent' : ''}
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
                                    style={{ "--motion-i": Math.min(index, 20) } as React.CSSProperties}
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
                                      <span className={`text-sm sm:text-[15px] text-left font-bold block flex-1 min-w-0 ${item.isChar ? 'whitespace-nowrap truncate' : 'whitespace-normal leading-snug'} ${featured ? `${THEME_ACCENT_TEXT} ${THEME_ACCENT_HOVER_TEXT}` : 'text-zinc-800 dark:text-zinc-200'}`}>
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
                        id={`${theme}-${item.targetKey}`} min={0} label={`${item.label}数量`}
                        value={targets[item.targetKey]}
                        onValueChange={value => setTargets(previous => ({ ...previous, [item.targetKey]: value }))}
                        aria-invalid={!!inputErrors[item.targetKey]}
                        aria-describedby={inputErrors[item.targetKey] ? `${theme}-${item.targetKey}-error` : undefined}
                        className="!h-[60px] w-[7.5rem] shrink-0" />
                    </div>
                    <InputError id={`${theme}-${item.targetKey}-error`} message={inputErrors[item.targetKey]} />
                    {item.key === "cB" && <InputError id={`${theme}-cB-error`} message={inputErrors.cB} />}
                    {item.key === "wB" && <InputError id={`${theme}-wB-error`} message={inputErrors.wB ? appearance.messages.duplicateWeapon : undefined} />}
                  </div>
                ))}
                <OptionToggle
                  id={`${theme}-same-weapon-banner`}
                  checked={sameWeaponBanner}
                  onChange={checked => setTargets(previous => ({ ...previous, sameWeaponBanner: checked }))}
                  label="武器 A 与武器 B 为同一期限定武器"
                  description={sameWeaponBanner ? "定轨 A 时抽到 B, 计入 B 的目标" : "先抽 A, 再抽 B, 歪出的武器不计入目标"}
                  className="col-span-full"
                />
                {inputErrors.targets && (
                  <div className="col-span-full"><InputError id={`${theme}-targets-error`} message={inputErrors.targets} /></div>
                )}
              </div>

              <CalculateButton loading={loading} onClick={startSim} className="w-full md:hidden" />
            </CardContent>
          </Card>

          {reportNeedsRecalculation && (
            <p role="status" className="rounded-xl bg-white/90 p-3 text-sm text-amber-800 dark:bg-theme-night/90 dark:text-amber-300">
              上次报告已失效，请检查武器选择并重新计算。
            </p>
          )}
          {report && reportTargets && (
            <div key={report.runId} ref={resultRef} className="space-y-6">
              <div className="motion-enter motion-burst text-center py-6 bg-white/70 dark:bg-theme-night/70 backdrop-blur-sm rounded-2xl shadow-sm mx-auto max-w-sm" style={{ "--motion-i": 0 } as React.CSSProperties}>
                
                {/* 使用动画组件展示成功率 */}
                <h2 className={`text-6xl font-black tracking-tighter ${report.prob > 0.5 ? 'text-green-500' : 'text-orange-500'} drop-shadow-md`}>
                  <AnimatedPercentage value={report.prob * 100} />
                </h2>

                <p className="text-zinc-600 dark:text-zinc-300 font-bold mt-2">预计成功率</p>
                {reportTargets.weapA > 0 && reportTargets.weapB > 0 && (
                  <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">
                    {(reportTargets.sameWeaponBanner ?? true) ? "双武器按同池计算" : "双武器分期计算，先抽齐 A，再抽齐 B"}
                  </p>
                )}
                {reportIsStale && (
                  <p role="status" className="mt-3 text-sm font-semibold text-amber-800 dark:text-amber-300">
                    条件已修改，请重新计算,  下方仍显示上次计算的结果
                  </p>
                )}
              </div>

              <Card className="glass-panel w-full motion-enter" style={{ "--motion-i": 1 } as React.CSSProperties}>
                <CardHeader>
                  <CardTitle className="flex justify-between items-end">
                    <span>抽卡消耗分布图</span>
                    <span className="text-sm font-normal text-zinc-500 dark:text-zinc-400">
                      样本最小抽数: <b className="text-theme-accent">{report.pulls[0]}抽</b> ｜ 样本最大抽数: <b className="text-orange-500">{report.pulls[report.pulls.length-1]}抽</b>
                    </span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-[350px] w-full mt-4">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={report.histData} margin={{ top: 24, right: 20, left: 0, bottom: 20 }}>
                        <defs>
                          <linearGradient id={`${theme}-clash`} x1="1" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor={appearance.colors.chartStart} stopOpacity={0.95} />
                            <stop offset="40%" stopColor={appearance.colors.chartMiddle} stopOpacity={0.95} />
                            <stop offset="100%" stopColor={appearance.colors.chartEnd} stopOpacity={0.95} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#cbd5e1" />
                        <XAxis dataKey="name" tick={{fontSize: 12, fill: '#475569'}} angle={-35} textAnchor="end" />
                        <YAxis tick={{fontSize: 12, fill: '#475569'}} />
                        <Tooltip content={<CustomTooltip />} cursor={{fill: appearance.colors.chartCursor, opacity: 0.15}} />
                        <Bar dataKey="发生次数" fill={`url(#${theme}-clash)`} radius={[4, 4, 0, 0]} isAnimationActive={true} animationDuration={1000} />
                        {budgetMarker && (
                          <ReferenceLine
                            x={budgetMarker.bin}
                            stroke="#3f3f46"
                            strokeWidth={2}
                            strokeDasharray="6 4"
                            label={{
                              value: budgetMarker.includesEstimatedReturn
                                ? `含星辉约 ${budgetMarker.pulls} 抽`
                                : `你的 ${budgetMarker.pulls} 抽`,
                              position: "top",
                              textAnchor: budgetMarker.labelAnchor,
                              fill: "#3f3f46",
                              fontSize: 12,
                              fontWeight: 700,
                            }}
                          />
                        )}
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              <div className="grid md:grid-cols-2 gap-6 motion-enter" style={{ "--motion-i": 2 } as React.CSSProperties}>
                <Card className="glass-panel">
                  <CardHeader><CardTitle>抽数分位点</CardTitle></CardHeader>
                  <CardContent>
                    <Table className="bg-white/40 dark:bg-black/20 rounded-md overflow-hidden">
                      <TableHeader><TableRow><TableHead>消耗抽数</TableHead><TableHead>累积成功率</TableHead></TableRow></TableHeader>
                      <TableBody>
                        <TableRow className="bg-theme-surface/80 dark:bg-theme-surface-dark font-bold text-theme-accent">
                          <TableCell>{report.pulls[0]} 抽</TableCell><TableCell>样本最小抽数</TableCell>
                        </TableRow>
                        {[0.1, 0.3, 0.5, 0.7, 0.9, 0.99].map(p => (
                          <TableRow key={p}>
                            <TableCell>{report.pulls[Math.max(0, Math.floor(report.pulls.length * p) - 1)]} 抽</TableCell>
                            <TableCell>前 {p * 100}% 水平</TableCell>
                          </TableRow>
                        ))}
                        <TableRow className="bg-theme-surface/80 dark:bg-theme-surface-dark font-bold text-theme-accent">
                          <TableCell>{report.pulls[report.pulls.length - 1]} 抽</TableCell><TableCell>样本最大抽数</TableCell>
                        </TableRow>
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>

                <Card className="glass-panel">
                  <CardHeader><CardTitle>期望报告</CardTitle></CardHeader>
                  <CardContent className="bg-zinc-100/50 dark:bg-zinc-900/50 rounded-lg p-6 font-mono text-sm space-y-3 leading-relaxed border border-zinc-200/50">
                    <p>模拟平均总消耗: <span className="text-theme-accent font-bold text-base">{report.avgPulls.toFixed(1)} 抽</span></p>
                    <p>白板理论总期望: {report.theoryAvg.toFixed(1)} 抽 <span className="text-xs text-zinc-500 dark:text-zinc-400">(0垫0保底对比参考)</span></p>
                    <p>每金平均成本: {(report.avgPulls / report.totalTargets).toFixed(1)} 抽</p>
                    <div className="h-px bg-zinc-300 dark:bg-zinc-700 my-4" />
                    <p>平均星辉返还: {report.avgDust.toFixed(1)}</p>
                    <p>平均粉球返还: {report.avgBallsBack} 抽 (约计)</p>
                    <p className="text-lg pt-3">平均净消耗(近似): <br/><span className="text-theme-accent font-bold text-2xl">{report.netCost.toFixed(1)} 抽</span></p>
                    <p className="pt-2 text-zinc-600 dark:text-zinc-300">
                      目标: {reportTargets.charA > 0 && <span className={isFeaturedCharacter(report.input.names.cA) ? `${THEME_ACCENT_TEXT} font-bold` : ''}>{report.input.names.cA} ×{reportTargets.charA} </span>}
                      {reportTargets.charB > 0 && <span className={isFeaturedCharacter(report.input.names.cB) ? `${THEME_ACCENT_TEXT} font-bold` : ''}>{report.input.names.cB} ×{reportTargets.charB} </span>}
                      {reportTargets.weapA > 0 && <span className={isFeaturedWeapon(report.input.names.wA) ? 'text-theme-accent font-bold' : ''}>{report.input.names.wA} ×{reportTargets.weapA} </span>}
                      {reportTargets.weapB > 0 && <span className={isFeaturedWeapon(report.input.names.wB) ? 'text-theme-accent font-bold' : ''}>{report.input.names.wB} ×{reportTargets.weapB} </span>}
                    </p>
                  </CardContent>
                </Card>
              </div>

              <Card className="glass-panel mt-6 motion-enter" style={{ "--motion-i": 3 } as React.CSSProperties}>
                <CardHeader><CardTitle>详细收获组合分布</CardTitle></CardHeader>
                <CardContent className="bg-white/40 dark:bg-zinc-900/40 p-6 rounded-lg font-sans text-base space-y-2 border border-zinc-200/50">
                  {report.topCombos.map(([key, count]: [string, number], idx: number) => {
                    if (key === "none") return <div key={idx}>未获得任何目标物品 | <span className="text-zinc-500 dark:text-zinc-400">{(count/simCount*100).toFixed(2)}%</span></div>;
                    
                    const parts = key.split('|').map(p => {
                      const[k, v] = p.split(':');
                      const realName = report.input.names[k as keyof typeof report.input.names];
                      const isWeap = k.startsWith('w');
                      const highlightClass = isWeap 
                        ? (isFeaturedWeapon(realName) ? 'text-theme-accent font-bold' : '')
                        : (isFeaturedCharacter(realName) ? `${THEME_ACCENT_TEXT} font-bold` : '');

                      return (
                        <span key={k}>
                          <span className={highlightClass}>{realName}</span>
                          <span>x{v}</span>
                        </span>
                      );
                    });

                    return (
                      <div key={idx} className="flex items-center gap-2">
                        {(parts as React.ReactNode[]).reduce((prev, curr) => [prev, ', ', curr])}
                        <span className="text-zinc-500 dark:text-zinc-400 ml-2">|  {(count/simCount*100).toFixed(2)}%</span>
                      </div>
                    )
                  })}
                </CardContent>
              </Card>
            </div>
          )}

          {footer && (
            <>
              <Card className="glass-panel mt-8 motion-enter" style={{ "--motion-i": 2 } as React.CSSProperties}>
                <CardContent className="p-6 flex flex-col items-center justify-center space-y-2 text-center">
                  <p className="text-lg font-bold text-zinc-700 dark:text-zinc-200 tracking-wide">
                    {footer.title}
                  </p>
                  <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
                    {footer.detail}
                  </p>
                  <svg
                    className="w-8 h-8 text-theme-accent animate-bounce mt-2"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
                  </svg>
                </CardContent>
              </Card>

              <div className="h-[100vh] w-full bg-transparent pointer-events-none" />
            </>
          )}

        </div>
      </div>

      <SimulatorFloatingControls
        showScrollTop={showScrollTop}
        onScrollTop={scrollToTop}
        onNextImage={handleNextImage}
        showBackgroundSwitch={appearance.backgroundImages.length > 1}
      />

    </div>
  )
}
