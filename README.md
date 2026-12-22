# NINE LANTERNS — 9 rooms, 20 puzzles, 12 keepsakes, 12 medals, 3 endings, before the last lantern drowns in the rain

[![make.fun](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600)
[![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/laijiarun666/nine-lanterns/rank.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600)
[![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/laijiarun666/nine-lanterns/reward.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600)

Entered in [Make the best escape room game](https://make.fun/bounty/best-escape-room-game-20261221-1600) on make.fun.

Rain, a locked gate, and your grandfather's old house going dark one lantern
at a time. You came back for his last machine; the house has other plans.
Three locks. One key. Nine lights. Every clue you need is hidden in plain
sight somewhere in the nine rooms — read the plaques, slips and scrolls,
and the house will tell you how it thinks.

## The house — 9 rooms

1. **Gate Hall 門廳** — the great gate with its three locks, a glinting drain,
   umbrellas and a coat with something in the pocket.
2. **Study 書房** — four coloured books, an unfinished abacus sum, and a
   brass dial safe that wants three numbers the house keeps whispering.
3. **Apothecary 藥房** — a hundred drawers, one prescription, and a steelyard
   balance that accepts only exact arithmetic.
4. **Embroidery Loft 繡樓** — a bronze mirror to aim the moon with, and an
   unfinished stitch that turns out to be a map.
5. **Kitchen 廚房** — bellows, cold ash, a water jar and a steamer sealed
   with wax: fire below, water above, steam is a patient key.
6. **Ancestral Shrine 祠堂** — five generations of spirit tablets out of
   order, and five chime bells that ring the house awake.
7. **Wine Cellar 酒窖** — an iron gate that weighs 90 jin, marked barrels,
   a crank socket and black water with one loose plank.
8. **Courtyard Roof 天井** — nine lanterns in an arc over wet tiles, one for
   every room, waiting to be lit in the order the house was built.
9. **Hidden Workshop 工坊** — behind the study shelf, if you gather the four
   blueprint scraps and bring grandfather's jade seal. The clockwork crane
   is still bowing in there.

## The puzzles — 20, all solvable from clues in the house

Magnet fishing in a drain · a locked study door · book-spine order from a
poem · abacus arithmetic · a three-number dial safe · drawer 37 of a
hundred · steelyard doses (5, 3, 7 qian from 1-2-4-8 weights) · aiming
moonlight with a bronze mirror · finishing the stitch · waking the stove
with bellows · steam melting wax · ordering five generations · ringing
3-1-4-2-5 on chime bells · balancing 90 jin of barrels · winding a plank
bridge over the dark river · lighting nine lanterns in building order. Four optional side puzzles for the
thorough: tapping the five cellar vintages oldest first, winding the
workshop gear wall in building order, ringing the five copper pans
smallest first, and tapping the five silk spools dawn to deep water.

## Systems

- **Inventory & combining** — click an item, then its target; wire + lodestone
  makes a magnet hook, oil + wick makes a lantern-ready flame.
- **Clue notebook** — every plaque, poem, ledger, prescription and scroll you
  read is kept for re-reading (C). The map (M) walks you between found rooms.
- **House ledger** (L) — per-room puzzle/lantern progress, score and time,
  a debrief page for the whole night.
- **Tiered hints** — nudge, method, answer; each tier costs 35 points (H).
- **12 keepsakes** glinting in corners, **12 medals** (first lock to Keeper of
  Nine Lights), autosave with Continue, and a scored settlement with rank
  from Rain-soaked Guest to Keeper of Nine Lights.
- **3 endings** — slip out into the rain, leave with the clockwork crane, or
  walk out under nine burning lanterns while the gate opens itself.
- Synthesised rain, bells, locks and flames (WebAudio, no audio files);
  the house literally brightens as puzzles fall.

## Controls

Mouse to search and click · click an inventory item then its target ·
1–9 select item · M map · C clues · L ledger · H hint · ←/→ walk between found rooms ·
Esc closes panels.

## Run it

Static files, no build, no network: serve `game/` with any static server and
open `game/index.html` in desktop Chrome. `main.ts` (Node 22, standard
library) copies `game/` and `screenshots/` to the output directory and
writes `dossier.json` with the vendored make.fun library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Source is split by duty under `game/src/`: `data.js` (rooms, items, puzzles,
keepsakes), `state.js` (save, score, medals), `render.js` (the nine painted
rooms and HUD), `puzzles.js` (dial, abacus, steelyard, barrels, notebook,
map, hints), `audio.js` (synthesised rain and bells), `main.js` (input,
hotspots, doors, endings).

MIT licensed. Original art, names, puzzles and sounds.
