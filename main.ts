// Vippefyr — hand-in program (Node 22, stdlib only).
// Copies game/ and screenshots/ beside this file into /output (or
// MAKEFUN_OUTPUT_DIR locally) and writes /output/dossier.json with the
// vendored make.fun library, exactly as the gate rebuilds it.
// Play locally by serving game/ with any static server, e.g.
//   python3 -m http.server -d game

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

const shots = readdirSync(join(out, 'screenshots')).filter((n) => !n.startsWith('.'));
if (shots.length < 3 || shots.length > 4) {
  process.stderr.write(`vippefyr-tactics: screenshots/ holds ${shots.length} images, need 3 or 4\n`);
  process.exit(1);
}

writeFileSync(join(out, 'dossier.json'), buildDossier(out, {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 262_144 },
  game_max_files: 993,
  game_max_bytes: 50_331_648,
  game_path_max_bytes: 1000,
}));
process.stdout.write(`vippefyr-tactics: handed in game/, ${shots.length} screenshots, dossier.json\n`);
// Aurora ahead, moon behind; keep the coal fire burning.
