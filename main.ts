// Starfall Keeper — the hand-in program (Node 22, standard library only).
// The game is the plain static files in game/ (game/index.html and its ES
// modules, no library, no network request) and the screenshots in
// screenshots/. This program copies both into the output directory and
// writes dossier.json there, the summary the judge reads, using the
// vendored make.fun library. It writes the same bytes on every run.
//
// Run it locally as:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output.

import {
  closeSync,
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  openSync,
  readSync,
  readdirSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  buildDossier,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps: only text_max_bytes shapes the dossier's bytes;
// the rest refuse an entry the scorer would refuse (more than 4 screenshots
// or one over 256 KiB; more than 993 files in game/ or 48 MiB of game files
// in all, or a path under game/ over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(refusalReport(out, caps, err));
  process.exitCode = 1;
}

// ---- refusal diagnostics: what buildDossier would refuse, all at once ----

interface Found {
  entries: number;
  bytes: number;
  indexBytes: number | null;
  indexIsDir: boolean;
  longPaths: string[];
  links: string[];
}

function walkGame(root: string, found: Found): void {
  const visit = (rel: string): void => {
    const path = rel === '' ? root : join(root, rel);
    let entries;
    try {
      entries = readdirSync(path, { withFileTypes: true });
    } catch {
      found.links.push(`${rel === '' ? 'game/' : `game/${rel}/`} cannot be read`);
      return;
    }
    for (const entry of entries) {
      const child = rel === '' ? entry.name : `${rel}/${entry.name}`;
      if (Buffer.byteLength(child) > GAME_PATH_MAX_BYTES) found.longPaths.push(child);
      found.entries += 1;
      let stat;
      try {
        stat = lstatSync(join(root, child));
      } catch {
        found.links.push(`game/${child} cannot be read`);
        continue;
      }
      if (stat.isDirectory()) visit(child);
      else if (stat.isFile()) {
        found.bytes += stat.size;
        if (child === 'index.html') found.indexBytes = stat.size;
      } else {
        found.links.push(`game/${child} is a symbolic link or special file`);
      }
    }
  };
  visit('');
  found.indexIsDir = existsSync(join(root, 'index.html')) && lstatSync(join(root, 'index.html')).isDirectory();
}

function checkScreenshots(dir: string): string[] {
  const problems: string[] = [];
  const shotsDir = join(dir, 'screenshots');
  if (!existsSync(shotsDir) || !lstatSync(shotsDir).isDirectory()) {
    problems.push('screenshots/ is missing or not a directory (it holds your PNG or JPEG screenshots)');
    return problems;
  }
  const names = readdirSync(shotsDir, { withFileTypes: true })
    .filter((e) => e.isFile() && !e.name.startsWith('.'))
    .map((e) => e.name)
    .sort();
  if (names.length === 0) problems.push('screenshots/ holds no image (the first by name is the cover)');
  if (names.length > DOSSIER_MAX_IMAGES) {
    problems.push(`screenshots/ has ${names.length} files (max ${DOSSIER_MAX_IMAGES}): ${names.join(', ')}`);
  }
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  for (const name of names) {
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
      problems.push(`screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
    }
    const path = join(shotsDir, name);
    const size = lstatSync(path).size;
    if (size > DOSSIER_MAX_BYTES) {
      problems.push(`screenshots/${name} is ${size.toLocaleString('en-US')} bytes (max ${DOSSIER_MAX_BYTES.toLocaleString('en-US')})`);
    }
    const head = Buffer.alloc(8);
    const fd = openSync(path, 'r');
    try {
      readSync(fd, head, 0, 8, 0);
    } finally {
      closeSync(fd);
    }
    if (!head.equals(png) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
      problems.push(`screenshots/${name} is neither a PNG nor a JPEG`);
    }
  }
  return problems;
}

function refusalReport(dir: string, caps: DossierCaps, err: Error): string {
  const problems: string[] = [];
  const found: Found = { entries: 0, bytes: 0, indexBytes: null, indexIsDir: false, longPaths: [], links: [] };
  const gameDir = join(dir, 'game');
  if (!existsSync(gameDir) || !lstatSync(gameDir).isDirectory()) {
    problems.push('game/ is missing or not a directory (it is a directory of static files, its index.html at its root)');
  } else {
    walkGame(gameDir, found);
    problems.push(...found.links.map((line) => `game: ${line}`));
    problems.push(...found.longPaths.slice(0, 5).map((p) => `game/${p} is a path over ${GAME_PATH_MAX_BYTES} bytes`));
    if (found.longPaths.length > 5) problems.push(`... and ${found.longPaths.length - 5} more paths under game/ over ${GAME_PATH_MAX_BYTES} bytes`);
    if (found.entries > caps.game_max_files) {
      problems.push(`game/ has ${found.entries.toLocaleString('en-US')} files and directories (max ${caps.game_max_files.toLocaleString('en-US')})`);
    }
    if (found.bytes > caps.game_max_bytes) {
      problems.push(`game/'s files come to ${found.bytes.toLocaleString('en-US')} bytes (max ${caps.game_max_bytes.toLocaleString('en-US')})`);
    }
    if (found.indexIsDir) problems.push('game/index.html is a directory, not the page');
    else if (found.indexBytes === null) problems.push('game/index.html is missing (the page a browser opens, at game/\'s root)');
    else if (found.indexBytes > INDEX_HTML_MAX_BYTES) {
      problems.push(`game/index.html is ${found.indexBytes.toLocaleString('en-US')} bytes (max ${INDEX_HTML_MAX_BYTES.toLocaleString('en-US')})`);
    }
  }
  problems.push(...checkScreenshots(dir));
  if (problems.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${problems.length} ${problems.length === 1 ? 'reason' : 'reasons'}):`,
    ...problems.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
