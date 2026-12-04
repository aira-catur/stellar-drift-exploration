// STELLAR DRIFT — the entry program (Node 22, standard library only).
// One job: hand the game in. Copy game/ and screenshots/ from this
// repository into the output directory and write dossier.json with
// buildDossier from vendor/makefun-game.ts, exactly as the kit asks.
import { chmodSync, cpSync, existsSync, lstatSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = resolve(fileURLToPath(new URL('.', import.meta.url)));
const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');

function copyTree(from, to) {
  if (!existsSync(from)) throw new Error(`missing input directory: ${from}`);
  mkdirSync(to, { recursive: true });
  cpSync(from, to, { recursive: true, dereference: false });
}

function removeTree(path) {
  // cpSync preserves the repo's read-only modes (444/555), so a second
  // run into the same output dir cannot delete its own previous output
  // without making it writable first. The directory itself must be
  // chmodded BEFORE its children are removed (deleting a file needs
  // write permission on its parent directory). chmod failures are
  // tolerated — rmSync below then reports the real error honestly.
  const st = lstatSync(path);
  if (st.isDirectory() && !st.isSymbolicLink()) {
    try { chmodSync(path, 0o755); } catch { /* fall through to rmSync */ }
    for (const entry of readdirSync(path)) removeTree(join(path, entry));
  } else if (!st.isSymbolicLink()) {
    try { chmodSync(path, 0o644); } catch { /* fall through to rmSync */ }
  }
  rmSync(path, { recursive: true, force: true });
}

function clearOutputDir(dir) {
  // NEVER remove/rename/recreate the output directory itself: the grader
  // mounts it read-only-owned (uid 65534 cannot rm it -> EPERM/EACCES).
  // Only remove the entries INSIDE it, then create it if it is missing.
  mkdirSync(dir, { recursive: true });
  for (const entry of readdirSync(dir)) {
    removeTree(join(dir, entry));
  }
}

function main() {
  clearOutputDir(outDir);
  copyTree(join(here, 'game'), join(outDir, 'game'));
  copyTree(join(here, 'screenshots'), join(outDir, 'screenshots'));
  const dossier = buildDossier(outDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 256 * 1024 },
    game_max_files: 993,
    game_max_bytes: 48 * 1024 * 1024,
    game_path_max_bytes: 1000,
  });
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  console.log(`wrote ${outDir} (dossier ${dossier.length} bytes)`);
}

main();
