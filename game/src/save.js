// Local save: stars per maze and depth, relics found, goal statistics.
// Everything lives in localStorage; the game never touches the network.

const SAVE_KEY = 'lanternfall-save-v1';

export function emptyStats() {
  return {
    finishes: 0, underPar: 0, lowDark: 0, relicsTotal: 0, bothRelics: 0,
    bestChalk: 0, compassFinish: 0, bellFreeze: 0, earlyInk: 0,
    deepFinishes: 0, abyssFinishes: 0, keysKept: 0, cleanRuns: 0,
    fastest: 0, bestSteps: 0, bestMap: 0, mazesDone: 0, threeStars: 0,
    bestScore: 0, totalScore: 0, saltFinish: 0, ropeFinish: 0,
    mirrorDecoy: 0, noOilFinish: 0, darkSurvivor: 0, allGates: 0,
    lanternfall: 0, lanternfallAbyss: 0, perfectRuns: 0, fastRelic: 0,
    toolsInRun: 0, flaresHeld: 0, deadEndsChalked: 0, fullMapBoth: 0,
    threeCatchFinish: 0, glassUnseen: 0, marrowPar: 0, choirDeep: 0,
    allChambers: 0, chambersNamed: 0, zeroDark: 0,
  };
}

export function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        stars: parsed.stars || {},
        relics: parsed.relics || [],
        stats: { ...emptyStats(), ...(parsed.stats || {}) },
        unlocked: parsed.unlocked || 1,
      };
    }
  } catch (err) { /* a fresh keeper starts clean */ }
  return { stars: {}, relics: [], stats: emptyStats(), unlocked: 1 };
}

export function storeSave(save) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (err) { /* private mode */ }
}

export function recordFinish(save, result) {
  const key = `${result.mazeIndex}-${result.depthIndex}`;
  save.stars[key] = Math.max(save.stars[key] || 0, result.stars);
  save.unlocked = Math.max(save.unlocked, Math.min(24, result.mazeIndex + 2));
  for (const id of result.relicIds) {
    if (!save.relics.includes(id)) save.relics.push(id);
  }
  const s = save.stats;
  s.finishes++;
  s.totalScore += result.score;
  s.bestScore = Math.max(s.bestScore, result.score);
  s.fastest = s.fastest === 0 ? result.time : Math.min(s.fastest, result.time);
  s.bestSteps = Math.max(s.bestSteps, result.steps);
  s.bestMap = Math.max(s.bestMap, result.mapPct);
  s.bestChalk = Math.max(s.bestChalk, result.chalkCells);
  s.relicsTotal = save.relics.length;
  s.mazesDone = new Set(Object.keys(save.stars).map((k) => k.split('-')[0])).size;
  s.threeStars = Object.values(save.stars).filter((v) => v >= 3).length;
  if (result.time <= result.par) s.underPar++;
  if (result.darkness < 25) s.lowDark++;
  if (result.relicIds.length >= 2) s.bothRelics++;
  if (result.depthIndex === 1) s.deepFinishes++;
  if (result.depthIndex === 2) s.abyssFinishes++;
  if (result.catches === 0) s.cleanRuns++;
  if (result.mazeIndex === 23) s.lanternfall++;
  if (result.mazeIndex === 23 && result.depthIndex === 2) s.lanternfallAbyss++;
  storeSave(save);
  return save;
}
