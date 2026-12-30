import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { discoverRepos, readGitIdentity } from './discover';
import { filterReposByYear, scanRepositories } from './scan';
import { buildLocalPayload } from './score';
import { DEFAULT_PORT, openBrowser, startLocalServer } from './server';
import { createSpinner, printPrivacyNotice, promptRepoChecklist } from './ui';

declare const DEVRECAP_VERSION: string;

const version = typeof DEVRECAP_VERSION !== 'undefined' ? DEVRECAP_VERSION : '0.0.0-dev';

function printHelp(defaultYear: number): void {
  console.log(`devrewind v${version} — Analiza tu historial Git en local (100% offline)

Uso:
  devrewind [opciones]

Opciones:
  --dir <ruta>       Directorio raíz donde buscar repos .git (default: cwd)
  --depth <n>        Profundidad máxima de búsqueda (default: 3)
  --author <email>   Correo de autor adicional (repetible)
  --year <YYYY|all>  Filtra repos y análisis a un año (default: ${defaultYear}; "all" para últimos 24m)
  --port <n>         Puerto local en 127.0.0.1 (default: ${DEFAULT_PORT})
  --no-open          No abrir el navegador automáticamente
  -y, --yes          Seleccionar todos los repos sin preguntar
  --json             Imprime el JSON agregado por stdout y sale sin servidor
  -v, --version      Muestra la versión
  -h, --help         Muestra esta ayuda`);
}

function parsePort(raw: string | undefined): number {
  if (raw === undefined) return DEFAULT_PORT;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isInteger(parsed) || parsed < 0 || parsed > 65535) {
    throw new Error(`Puerto inválido: "${raw}". Debe ser un entero entre 0 y 65535.`);
  }
  return parsed;
}

function parseDepth(raw: string | undefined): number {
  if (raw === undefined) return 3;
  if (!/^\d{1,2}$/.test(raw.trim())) {
    throw new Error(`Profundidad inválida: "${raw}". Debe ser un entero entre 0 y 99.`);
  }
  return Number.parseInt(raw, 10);
}

function parseYear(raw: string | undefined, defaultYear: number): number | undefined {
  if (raw === undefined) return defaultYear;
  const normalized = raw.trim().toLowerCase();
  if (normalized === 'all') return undefined;
  if (!/^\d{4}$/.test(normalized)) {
    throw new Error(`Año inválido: "${raw}". Usa un año de 4 dígitos (ej. ${defaultYear}) o "all".`);
  }
  const year = Number.parseInt(normalized, 10);
  if (year < 1970 || year > 2100) {
    throw new Error(`Año inválido: "${raw}". Debe estar entre 1970 y 2100.`);
  }
  return year;
}

function parseCliArgs() {
  try {
    return parseArgs({
      args: process.argv.slice(2),
      options: {
        dir: { type: 'string' },
        depth: { type: 'string' },
        author: { type: 'string', multiple: true },
        year: { type: 'string' },
        port: { type: 'string' },
        'no-open': { type: 'boolean', default: false },
        yes: { type: 'boolean', short: 'y', default: false },
        json: { type: 'boolean', default: false },
        version: { type: 'boolean', short: 'v', default: false },
        help: { type: 'boolean', short: 'h', default: false },
      },
      strict: true,
      allowPositionals: false,
    });
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    throw new Error(`Argumentos inválidos: ${detail}\nUsa "devrewind --help" para ver las opciones.`);
  }
}

async function run(): Promise<void> {
  const { values } = parseCliArgs();

  if (values.version) {
    console.log(`devrewind v${version}`);
    return;
  }

  const defaultYear = new Date().getFullYear();

  if (values.help) {
    printHelp(defaultYear);
    return;
  }

  const targetDir = resolve(typeof values.dir === 'string' ? values.dir : process.cwd());
  const maxDepth = parseDepth(values.depth);
  const extraAuthors = values.author ?? [];

  // Validar --port y --year antes de escanear para fallar rápido ante argumentos inválidos
  const port = values.json ? DEFAULT_PORT : parsePort(values.port);
  const year = parseYear(values.year, defaultYear);
  const warnings: string[] = [];
  const onWarning = (repoName: string, reason: string) => {
    warnings.push(`  - ${repoName}: ${reason}`);
  };
  const printWarnings = () => {
    if (warnings.length === 0) return;
    console.error(
      `Aviso: ${warnings.length} repositorio(s) no se pudieron analizar y no cuentan en el recap:\n${warnings.join('\n')}`
    );
  };

  const identity = await readGitIdentity(targetDir, extraAuthors);
  const discoveredRepos = discoverRepos(targetDir, maxDepth);

  if (values.json) {
    const scan = await scanRepositories(discoveredRepos, { authors: identity.emails, year, onWarning });
    const payload = buildLocalPayload(scan, identity.name);
    printWarnings();
    console.log(JSON.stringify(payload, null, 2));
    return;
  }

  printPrivacyNotice(version);

  if (discoveredRepos.length === 0) {
    console.log(`No se encontraron repositorios Git en ${targetDir}.`);
    return;
  }

  let candidateRepos = discoveredRepos;
  if (year !== undefined) {
    const filterSpinner = createSpinner(`Buscando repositorios con commits en ${year}...`);
    try {
      candidateRepos = await filterReposByYear(discoveredRepos, identity.emails, year);
    } finally {
      filterSpinner.stop();
    }

    if (candidateRepos.length === 0) {
      console.log(
        `No se encontraron repositorios con commits en ${year} en ${targetDir}. (Usa --year all para ver otros años.)`
      );
      return;
    }
  }

  const selectedRepos = await promptRepoChecklist(candidateRepos, {
    yes: Boolean(values.yes),
    ...(year !== undefined ? { title: `Repositorios con commits en ${year}` } : {}),
  });

  if (selectedRepos === null) {
    console.log('Operación cancelada.');
    return;
  }

  if (selectedRepos.length === 0) {
    console.log('No se seleccionó ningún repositorio.');
    return;
  }

  const spinner = createSpinner(`Analizando repositorios (0/${selectedRepos.length})...`);
  let scan;
  try {
    scan = await scanRepositories(selectedRepos, {
      authors: identity.emails,
      year,
      onWarning,
      onProgress: (current, total) => {
        spinner.update(`Analizando historial local (repo ${current}/${total})...`);
      },
    });
  } catch (err) {
    spinner.stop();
    throw err;
  }

  const payload = buildLocalPayload(scan, identity.name);
  const repoLabel =
    payload.repoCount === 1 ? '1 repo analizado' : `${payload.repoCount} repos analizados`;
  spinner.succeed(`Análisis local listo (${repoLabel}, ${scan.totalCommits} commits).`);
  printWarnings();

  const handle = await startLocalServer({
    payload,
    port,
    onIdleClose: () => {
      console.log('Servidor local cerrado por inactividad.');
    },
  });

  let shuttingDown = false;
  const shutdown = () => {
    if (shuttingDown) return;
    shuttingDown = true;
    void handle.close().then(() => {
      process.exit(0);
    });
  };

  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);

  console.log(`Abierto en: ${handle.url}`);
  console.log('Pulsa Ctrl+C para detener el servidor.');

  if (!values['no-open']) {
    openBrowser(handle.url);
  }
}

run().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
