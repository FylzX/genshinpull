// simulator.ts

export interface SimulationTargets {
  charA: number; charB: number;
  weapA: number; weapB: number;
  charPity?: number;        
  weapPity?: number;        
  isCharGuaranteed?: boolean; 
  initialCharCounter?: number;
  sameWeaponBanner?: boolean;
}

export interface SimResult {
  totalPulls: number; stardust: number;
  minimumStartingPulls: number;
  inv: { cA: number; cB: number; wA: number; wB: number; Std: number };
}

const weaponUpProbability = 0.75;
const weaponFocusShare = 0.5;
const weaponFocusProbability = weaponUpProbability * weaponFocusShare;
const weaponOtherUpProbability = weaponUpProbability * (1 - weaponFocusShare);

function weaponFiveStarProbability(pity: number) {
  return Math.min(1, 0.007 + Math.max(0, pity - 62) * 0.07);
}

// Expected copies of B still needed after A independent chances to obtain B.
function expectedRemainingWeapons(a: number, b: number): number {
  if (b === 0) return 0;
  if (b >= a) return b - a * weaponOtherUpProbability;
  const chance = weaponOtherUpProbability;
  const mode = Math.floor((a + 1) * chance);
  // Relative weights centred on the binomial mode avoid underflow for large goals.
  let totalWeight = 1;
  let remainingWeight = Math.max(0, b - mode);
  let weight = 1;
  for (let copies = mode; copies > 0; copies--) {
    weight *= copies / (a - copies + 1) * (1 - chance) / chance;
    totalWeight += weight;
    remainingWeight += weight * Math.max(0, b - copies + 1);
  }
  weight = 1;
  for (let copies = mode; copies < a; copies++) {
    weight *= (a - copies) / (copies + 1) * chance / (1 - chance);
    totalWeight += weight;
    remainingWeight += weight * Math.max(0, b - copies - 1);
  }
  return remainingWeight / totalWeight;
}

export function getBaselineTheoryAverage(targets: SimulationTargets): number {
  let survival = 1;
  let averagePullsPerGold = 0;
  for (let pity = 1; survival > 0; pity++) {
    averagePullsPerGold += survival;
    survival *= 1 - weaponFiveStarProbability(pity);
  }
  // Each focused copy takes one gold, plus a guaranteed gold after a miss.
  const goldsPerFocusedCopy = 2 - weaponFocusProbability;
  const remainingB = targets.sameWeaponBanner === false
    ? targets.weapB
    : expectedRemainingWeapons(targets.weapA, targets.weapB);
  const weaponAverage = (targets.weapA + remainingB) * goldsPerFocusedCopy * averagePullsPerGold;
  return (targets.charA + targets.charB) * 93.46 + weaponAverage;
}

export function runOneSimLogic(targets: SimulationTargets): SimResult {
  const initialCharCounter = targets.initialCharCounter ?? 1;
  let charCounter = Number.isFinite(initialCharCounter)
    ? Math.min(3, Math.max(0, Math.trunc(initialCharCounter)))
    : 1;
  let charGuaranteed = targets.isCharGuaranteed || false; 
  let weaponGuaranteed = false; 
  let fatePoint = 0;
  
  let totalPulls = 0, stardust = 0;
  let minimumStartingPulls = 0;
  const beginPull = () => {
    totalPulls++;
    // Only glitter received on earlier pulls can pay for this pull.
    minimumStartingPulls = Math.max(minimumStartingPulls, totalPulls - Math.floor(stardust / 5));
  };
  const inv = { cA: 0, cB: 0, wA: 0, wB: 0, Std: 0 };
  const charOwned: Record<string, number> = { "Std": 1 };

  let currentCharPity = targets.charPity || 0;
  let currentWeapPity = targets.weapPity || 0;

  const getStardust = (name: string) => {
    const num = charOwned[name] || 0;
    charOwned[name] = num + 1;
    if (num === 0) return 0;
    return num <= 6 ? 10 : 25;
  };

  // ---------------- 角色池逻辑 ----------------
  let charPurplePity = 0; // 角色池的 4 星计数

  const charKeys = ['cA', 'cB'] as const;
  for (const key of charKeys) {
    const goal = key === 'cA' ? targets.charA : targets.charB;
    while (inv[key] < goal) {
      let pGold = currentCharPity; 
      currentCharPity = 0; 

      while (true) {
        beginPull();
        pGold++; charPurplePity++; // 五星和四星计数同步累加
        
        // 【1. 先判定是否出 5 星】
        const prob = 0.006 + Math.max(0, pGold - 73) * 0.06;
        if (Math.random() < prob) {
          let isUp = false;
          if (charGuaranteed) { 
            isUp = true; 
            charGuaranteed = false; 
            // 大保底属于必定UP，不参与小保底计数器变更
          }
          else {
            if (charCounter === 3) { 
              // 若计数器为3则下一个小保底必定不歪，同时计数器重置为1
              isUp = true; 
              charCounter = 1; 
            }
            else {
              if (Math.random() < 0.5) { 
                // 小保底没歪则计数器减1 (最低到0)
                isUp = true; 
                charCounter = Math.max(0, charCounter - 1); 
              }
              else { 
                // 小保底歪了则计数器加一，大保底激活
                isUp = false; 
                charGuaranteed = true; 
                charCounter += 1; 
              }
            }
          }
          stardust += getStardust(isUp ? key : "Std");
          if (isUp) {
            inv[key]++;
          } else {
            inv['Std']++; 
          }
          break; // 出了5星，本轮寻找结束
        } 
        // 【2. 如果没出 5 星，再判定是否出 4 星】
        else {
          let prob4 = 0.06; // 1-8 抽的基础概率
          if (charPurplePity === 9) prob4 = 0.66; // 第 9 抽概率飙升
          else if (charPurplePity >= 10) prob4 = 1.0; // 第 10 抽必定出

          if (Math.random() < prob4) {
            charPurplePity = 0; // 👈 抽中 4 星，水位清零
            // 以相同概率返还 5 或 2 星辉，不模拟具体四星物品或已有命座
            stardust += (Math.random() < 0.5) ? 5 : 2; 
          }
        }
      }
    }
  }

  // ---------------- 武器池逻辑 ----------------
  const sameWeaponBanner = targets.sameWeaponBanner ?? true;
  let currentFocus: 'wA' | 'wB' = 'wA';
  let weapPurplePity = 0; // 武器池的 4 星计数

  while (inv['wA'] < targets.weapA || inv['wB'] < targets.weapB) {
    if (inv['wA'] >= targets.weapA && currentFocus === "wA") { currentFocus = "wB"; fatePoint = 0; }
    
    let pGold = currentWeapPity;
    currentWeapPity = 0; 

    while (true) {
      beginPull();
      pGold++; weapPurplePity++; // 五星和四星计数同步累加
      
      // 【1. 先判定是否出 5 星】
      const prob = weaponFiveStarProbability(pGold);
      if (Math.random() < prob) {
        stardust += 10; // 出五星必得10星辉
        
        let res: 'wA' | 'wB' | 'Std' | null = null;
        
        if (fatePoint === 1) { 
          res = currentFocus; 
          fatePoint = 0; 
          weaponGuaranteed = false; 
        }
        else {
          const upProb = weaponGuaranteed ? 1.0 : weaponUpProbability;
          if (Math.random() < upProb) {
            weaponGuaranteed = false; 
            if (Math.random() < weaponFocusShare) {
              res = currentFocus; 
              fatePoint = 0; 
            }
            else { 
              // 分期时，歪出的当期 UP 仍增加命定值，但不属于另一项目标。
              if (sameWeaponBanner) {
                res = currentFocus === "wA" ? "wB" : "wA";
              }
              fatePoint = 1; 
            }
          } else { 
            res = "Std"; 
            weaponGuaranteed = true; 
            fatePoint = 1; 
          }
        }
        
        if (res !== null) inv[res]++;
        break; // 当前五星抽取结束，跳出内层while循环
      } 
      // 【2. 如果没出 5 星，再判定是否出 4 星】
      else {
        let prob4 = 0.06; // 1-8 抽的基础概率
        if (weapPurplePity === 9) prob4 = 0.66; // 第 9 抽概率飙升
        else if (weapPurplePity >= 10) prob4 = 1.0; // 第 10 抽必定出

        if (Math.random() < prob4) {
          weapPurplePity = 0; // 👈 抽中 4 星，水位清零
          // 武器池四星也以相同概率返还 5 或 2 星辉，不模拟具体物品
          stardust += (Math.random() < 0.5) ? 5 : 2; 
        }
      }
    }
    if (inv['wA'] >= targets.weapA && inv['wB'] >= targets.weapB) break;
  }
  
  return { totalPulls, stardust, minimumStartingPulls, inv };
}

export async function runSimulation(targets: SimulationTargets, count: number): Promise<SimResult[]> {
  return new Promise((resolve) => {
    const results: SimResult[] =[];
    let completed = 0;
    const batchSize = 5000; 

    function computeBatch() {
      const end = Math.min(completed + batchSize, count);
      for (let i = completed; i < end; i++) results.push(runOneSimLogic(targets));
      completed = end;
      if (completed < count) setTimeout(computeBatch, 0); 
      else resolve(results);
    }
    computeBatch();
  });
}
