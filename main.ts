// Gobble Dash — the entrypoint for turkey-run-game-01 (Node 22, standard
// library only). It hands the game in: copies this repository's game/ and
// screenshots/ into the output directory and writes /output/dossier.json with
// buildDossier from the vendored make.fun library, so the judge can read the
// game. Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const gameDir = join(repoRoot, 'game');
const shotsDir = join(repoRoot, 'screenshots');

function copyTree(source, target) {
  if (!existsSync(source)) return;
  cpSync(source, target, { recursive: true });
}

function buildEntry() {
  // Refuse to hand in an empty entry: without game/index.html there is no
  // game for the judge to read, and a silent copy would hide that.
  if (!existsSync(join(gameDir, 'index.html'))) {
    throw new Error('Gobble Dash: game/index.html is missing; nothing to hand in.');
  }
  // Start from a clean output directory so a second run writes the same
  // bytes as the first: stale files from an earlier run can never leak in.
  // Do NOT delete outputDir itself: on the grader /output is a mounted
  // folder, so rmSync(outputDir) fails (EBUSY) and the run exits 1.
  // Clear its contents instead, keeping the folder.
  mkdirSync(outputDir, { recursive: true });
  for (const entry of readdirSync(outputDir)) {
    rmSync(join(outputDir, entry), { recursive: true, force: true });
  }
  copyTree(gameDir, join(outputDir, 'game'));
  mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
  copyTree(shotsDir, join(outputDir, 'screenshots'));

  // The scorer's caps, as the kit's gate states them: the dossier text is
  // capped at 160 KiB; at most 4 screenshots of at most 256 KiB each; game/
  // holds at most 993 files and 48 MiB, every path under 1000 bytes.
  const dossier = buildDossier(outputDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  });
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
}

buildEntry();
