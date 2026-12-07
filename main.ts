// Entrypoint for "The Lantern Keeper" (Node 22, standard library only).
// Copies game/ and screenshots/ to $MAKEFUN_OUTPUT_DIR (default /output) and writes dossier.json.
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const REPO_ROOT = fileURLToPath(new URL('.', import.meta.url));
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const SCORER_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function syncDirectory(sourceDir: string, destDir: string, required: boolean): void {
  rmSync(destDir, { recursive: true, force: true });
  mkdirSync(destDir, { recursive: true });
  if (!existsSync(sourceDir)) {
    if (required) {
      throw new DossierError(`Missing required directory: ${sourceDir}`);
    }
    return;
  }
  cpSync(sourceDir, destDir, { recursive: true });
}

function main(): void {
  mkdirSync(OUTPUT_DIR, { recursive: true });
  syncDirectory(join(REPO_ROOT, 'game'), join(OUTPUT_DIR, 'game'), true);
  syncDirectory(join(REPO_ROOT, 'screenshots'), join(OUTPUT_DIR, 'screenshots'), false);

  try {
    const dossierBytes = buildDossier(OUTPUT_DIR, SCORER_CAPS);
    writeFileSync(join(OUTPUT_DIR, 'dossier.json'), dossierBytes);
  } catch (err) {
    if (err instanceof DossierError) {
      const limitLabel = err.limit ? ` [limit=${err.limit}]` : '';
      console.error(`main.ts refused entry${limitLabel}: ${err.message}`);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
}

main();
