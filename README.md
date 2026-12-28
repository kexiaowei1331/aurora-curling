# AURORA CURLING — Championship Ice

![make.fun](https://make.fun/badge/best-curling-game-20261228-2125.svg)
![rank](https://make.fun/badge/best-curling-game-20261228-2125/kexiaowei1331/aurora-curling/rank.svg)
![reward](https://make.fun/badge/best-curling-game-20261228-2125/kexiaowei1331/aurora-curling/reward.svg)

An original, complete curling game that runs offline in a desktop browser.
No build step, no assets, no network: open `game/index.html` and play.

## How to play
- **Mouse** aims, **hold & release** (or hold Space) charges and throws.
- **A / D** or the spin buttons pick left/right curl — the stone bends as it slows.
- **Hold S** to sweep: the stone travels farther and straighter (stamina-limited).
- 3 ends, 4 stones each, alternating hammer. Closest stone to the button scores;
  every stone of yours closer than the CPU's best adds a point.
- The CPU draws to the button and plays takeouts when you sit shot rock.
- Hogged stones and stones through the house are removed, like the real sheet.

## Tech
Vanilla Canvas + synthesized WebAudio in `game/` (index.html, game.js, style.css).
Friction/curl physics, elastic stone-stone collisions, particles, screen shake,
glassmorphism HUD. `main.ts` hands the game in for the make.fun bounty:
`mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` (Node 22+).
