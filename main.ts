// main.ts — hand-in program for AURORA CURLING, a make.fun best
// curling game bounty entry (best-curling-game-20261228-2125).
// Node 22, standard library only.
//
// It copies game/ and screenshots/ beside this file into the output
// directory (/output when graded, MAKEFUN_OUTPUT_DIR locally) and
// writes dossier.json with the vendored make.fun library. The copy
// is verbatim and the dossier is a pure function of those files, so
// two runs produce byte-identical output: no network, no clock, no
// randomness anywhere in the hand-in.
//
// Local check:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Mirror the scorer's caps so a local run refuses the same entries
// the gate would: 160 KiB of dossier text, at most four screenshots
// of 256 KiB, game/ within 993 files / 48 MiB, paths under 1000
// bytes. Aurora Curling is three hand-written files and four JPEGs,
// so the caps are never close; refusing early still beats a silent
// bad hand-in.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTree(name: string): void {
  const source = join(here, name);
  if (!existsSync(source)) {
    throw new Error(`main.ts: ${name}/ is missing — the entry is incomplete`);
  }
  cpSync(source, join(out, name), { recursive: true });
}

try {
  mkdirSync(out, { recursive: true });
  copyTree('game');
  copyTree('screenshots');
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(
    `main.ts: handed in game/ + screenshots/, dossier.json ` +
    `(${Buffer.byteLength(dossier)} bytes) -> ${out}`,
  );
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: dossier builder refused this entry: ${err.message}`);
    console.error('main.ts: check screenshot count/size and game/ caps, then re-run.');
  } else {
    console.error(`main.ts: hand-in failed: ${err instanceof Error ? err.message : String(err)}`);
  }
  process.exit(1);
}
