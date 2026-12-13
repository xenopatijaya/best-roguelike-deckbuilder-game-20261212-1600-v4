// Kindlefall hand-in program (Node 22, standard library only).
// Kindlefall — Burn Your Deck: 84 cards, 50 relics, forecast intents: a
// static roguelike deckbuilder in game/ (burn cards from your own deck to
// inscribe permanent Embers; enemy forecast chips show the exact next move;
// beware the Name-Thief). This program copies game/ and screenshots/ beside
// this file into the output directory (/output in the grader,
// MAKEFUN_OUTPUT_DIR locally) and writes dossier.json with the vendored
// make.fun library. Run locally:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError, type DossierCaps } from "./vendor/makefun-game.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

mkdirSync(out, { recursive: true });
cpSync(join(here, "game"), join(out, "game"), { recursive: true });
mkdirSync(join(out, "screenshots"), { recursive: true });
if (existsSync(join(here, "screenshots"))) {
  cpSync(join(here, "screenshots"), join(out, "screenshots"), { recursive: true });
}

// The scorer's own caps (kit gate.json): only text_max_bytes shapes the
// bytes; the others refuse an entry the scorer would refuse.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, "dossier.json"), buildDossier(out, caps));
  console.log("dossier.json written");
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  console.error("Check screenshots/ (3-4 images, each at most 256 KiB) and game/ (at most 993 files, 48 MiB).");
  process.exitCode = 1;
}
