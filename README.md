# LANTERNFALL — the dark fills in behind you

![make.fun](https://make.fun/badge/best-maze-game-20261212-1200.svg)
![rank](https://make.fun/badge/best-maze-game-20261212-1200/nayr66/best-maze-game-20261212-1200/rank.svg)
![reward](https://make.fun/badge/best-maze-game-20261212-1200/nayr66/best-maze-game-20261212-1200/reward.svg)

Entered in the [make.fun best maze game bounty](https://make.fun/bounty/best-maze-game-20261212-1200).

A maze game about a map that forgets. You are the lantern keeper, descending
through **24 named mazes** at **3 depths of dark** — **72 runs** in all —
crossing **96 named chambers** to reach the dawn door before the darkness
meter fills. Corridors you walked fade from the parchment map as the dark
fills in behind you; only your **moon-chalk line** and **map ink** never fade.

## What is in the game

- **24 mazes x 3 depths = 72 runs**, seeded and hand-tuned from First Wick
  (13x11) to Lanternfall itself (39x25), each with a par time, locked gates
  and patrolling wardens.
- **12 keeper's tools** that change the route: storm lantern, whale oil,
  moon chalk, exit compass, brass keys, signal flares, hush bell, map ink,
  quiet boots, warden salt, return rope and a decoy mirror.
- **96 named chambers**, four per maze, announced as you cross them.
- **48 named relics** hidden at dead ends, two per maze, each with a story.
- **60 keeper's goals** tracked across runs in the almanac.
- **8 named wardens** with their own eyes, speeds and tempers.

## How to play

Open `game/index.html` in a desktop browser (or run `node serve.ts` and open
http://localhost:8080). No network, no build step, no library.

- **WASD / arrow keys** walk; **click a corridor** to pathfind along the map.
- **C** lifts or lowers the chalk. Wrong turns and dawdling feed the
  darkness meter; at 100% the lantern drowns.
- **1–0** spend tools. **M** opens the parchment chart. **Tab/Esc** the
  almanac of 24 mazes. **R** restarts, **P** pauses, **N** mutes.
- Every run is **timed and counted**: time against par, steps, wrong turns,
  map percentage, darkness at dawn, relics carried out, stars and score.

## Screenshots

`shots.json` lists the deep-linked states the screenshots were rendered from
(`?shot=cover`, `?shot=map`, `?shot=almanac`, `?shot=finish`) — real renders
of the game's own code in headless Chromium.

## Why the map matters

Most maze games hand you a perfect map. LANTERNFALL takes it away: every
corridor you leave behind starts fading from the chart, oldest first, unless
you chalked it or inked it. The route home is something you draw, spend
tools to protect, and sometimes lose — that tension is the game.

## License

MIT — see `LICENSE`. Built for the make.fun best-maze-game bounty.
Progress (stars, relics, goals) is kept in your browser's local storage.
