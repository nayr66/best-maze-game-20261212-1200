// LANTERNFALL level atlas: 24 named mazes, each playable at 3 depths (72 runs),
// and the 96 named chambers (4 per maze) the lantern keeper crosses on the way out.

export const DEPTHS = [
  { id: 'shallow', name: 'Shallow Dark', darkRate: 0.55, wardenSpeed: 0.8, scoreMul: 1, blurb: 'The dark creeps. Learn the chalk.' },
  { id: 'deep', name: 'Deep Dark', darkRate: 1.0, wardenSpeed: 1.0, scoreMul: 2, blurb: 'The dark walks. Trust the map you drew.' },
  { id: 'abyss', name: 'Abyss Dark', darkRate: 1.6, wardenSpeed: 1.25, scoreMul: 3, blurb: 'The dark runs. Spend oil or be spent.' },
];

export const MAZES = [
  { name: 'First Wick', w: 13, h: 11, seed: 1101, par: 45, gates: 0, wardens: 0, hue: 42 },
  { name: 'Moth Hollow', w: 15, h: 11, seed: 1207, par: 55, gates: 0, wardens: 1, hue: 38 },
  { name: 'The Chalk Stair', w: 15, h: 13, seed: 1319, par: 65, gates: 1, wardens: 1, hue: 46 },
  { name: 'Cistern Teeth', w: 17, h: 13, seed: 1423, par: 75, gates: 1, wardens: 1, hue: 190 },
  { name: 'Widow\'s Landing', w: 17, h: 15, seed: 1531, par: 85, gates: 1, wardens: 2, hue: 270 },
  { name: 'The Salt Vaults', w: 19, h: 15, seed: 1643, par: 95, gates: 2, wardens: 2, hue: 160 },
  { name: 'Bellfounder\'s Pit', w: 19, h: 15, seed: 1759, par: 100, gates: 2, wardens: 2, hue: 24 },
  { name: 'Gloam Market', w: 21, h: 15, seed: 1867, par: 110, gates: 2, wardens: 2, hue: 320 },
  { name: 'The Drowned Arcade', w: 21, h: 17, seed: 1973, par: 120, gates: 2, wardens: 3, hue: 205 },
  { name: 'Ashen Cloister', w: 23, h: 17, seed: 2081, par: 130, gates: 2, wardens: 3, hue: 12 },
  { name: 'The Inkworks', w: 23, h: 17, seed: 2191, par: 135, gates: 3, wardens: 3, hue: 240 },
  { name: 'Tallow Deep', w: 25, h: 17, seed: 2297, par: 145, gates: 3, wardens: 3, hue: 36 },
  { name: 'The Listening Walls', w: 25, h: 19, seed: 2411, par: 155, gates: 3, wardens: 4, hue: 150 },
  { name: 'Copperbone Rows', w: 27, h: 19, seed: 2521, par: 165, gates: 3, wardens: 4, hue: 28 },
  { name: 'The Velvet Sump', w: 27, h: 19, seed: 2633, par: 170, gates: 3, wardens: 4, hue: 290 },
  { name: 'Saint Cinder\'s Maze', w: 29, h: 19, seed: 2749, par: 180, gates: 3, wardens: 4, hue: 8 },
  { name: 'The Glass Warren', w: 29, h: 21, seed: 2857, par: 190, gates: 4, wardens: 5, hue: 180 },
  { name: 'Marrowgate', w: 31, h: 21, seed: 2969, par: 200, gates: 4, wardens: 5, hue: 350 },
  { name: 'The Hollow Choir', w: 31, h: 21, seed: 3083, par: 210, gates: 4, wardens: 5, hue: 220 },
  { name: 'Umbral Foundry', w: 33, h: 21, seed: 3191, par: 220, gates: 4, wardens: 6, hue: 18 },
  { name: 'The Ninth Descent', w: 33, h: 23, seed: 3307, par: 235, gates: 4, wardens: 6, hue: 255 },
  { name: 'Widowmaker Deep', w: 35, h: 23, seed: 3413, par: 250, gates: 5, wardens: 6, hue: 330 },
  { name: 'The Last Lantern', w: 37, h: 23, seed: 3527, par: 265, gates: 5, wardens: 7, hue: 48 },
  { name: 'Lanternfall', w: 39, h: 25, seed: 3643, par: 300, gates: 5, wardens: 8, hue: 44 },
];

export const CHAMBERS = [
  'Entry Niche', 'Moth Landing', 'First Turning', 'Wick Room',
  'Dust Gallery', 'Hollow Bend', 'Candle Nook', 'Quiet Corner',
  'Chalk Landing', 'Stair Foot', 'Tallow Shelf', 'Draft Door',
  'Cistern Mouth', 'Wet Steps', 'Iron Grate', 'Drip Chamber',
  'Widow\'s Bench', 'Veil Corridor', 'Mourning Nook', 'Cold Hearth',
  'Salt Store', 'Brine Cellar', 'White Arch', 'Pickling Room',
  'Bell Pit', 'Mould Yard', 'Copper Shelf', 'Ringing Corner',
  'Gloam Stalls', 'Lantern Row', 'Coin Nook', 'Shuttered Booth',
  'Drowned Steps', 'Arcade Pool', 'Sunken Arch', 'Eel Corner',
  'Ashen Nave', 'Cloister Walk', 'Cinder Cell', 'Grey Garden',
  'Ink Vats', 'Press Room', 'Paper Store', 'Black Gallery',
  'Tallow Vats', 'Wick Store', 'Fat Cellar', 'Rendering Room',
  'Listening Post', 'Echo Bend', 'Whisper Niche', 'Sounding Arch',
  'Copper Rows', 'Bone Shelf', 'Verdigris Nook', 'Rivet Corner',
  'Velvet Sump', 'Soft Landing', 'Draped Arch', 'Muffled Room',
  'Cinder Chapel', 'Saint\'s Niche', 'Ash Altar', 'Ember Steps',
  'Glass Warren', 'Mirror Bend', 'Shard Gallery', 'Clearing Nook',
  'Marrowgate', 'Rib Corridor', 'Knuckle Arch', 'Hollow Joint',
  'Choir Loft', 'Hollow Stalls', 'Resonant Bend', 'Silent Organ',
  'Foundry Floor', 'Slag Channel', 'Bellows Room', 'Quench Pit',
  'Ninth Landing', 'Descent Stair', 'Cold Gallery', 'Deep Niche',
  'Widowmaker Bend', 'Last Turning', 'Black Landing', 'Final Corner',
  'Lantern Store', 'Oil Cellar', 'Keeper\'s Room', 'Bright Threshold',
  'Fall Chamber', 'Dark Heart', 'Exit Stair', 'Dawn Door',
];

export function chamberName(mazeIndex, fraction) {
  const slot = Math.min(3, Math.max(0, Math.floor(fraction * 4)));
  return CHAMBERS[mazeIndex * 4 + slot];
}
