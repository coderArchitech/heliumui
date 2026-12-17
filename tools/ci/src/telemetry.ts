/**
 * No-telemetry check (TDD §26, NFR-SEC-3; task R-06): the built `dist/` and `cdn/` of every
 * package make no network request, except the icon loader, which fetches only when the app sets
 * a resolver (or uses the CDN build, whose resolver loads icons from the same release).
 *
 * A file may contain network calls only when its source map lists an allowlisted source, and
 * then at most one call per allowlisted source, so a second call bundled into the same chunk
 * is still caught.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

/** Sources that may make one network call each, and why. */
export const NETWORK_ALLOWLIST: Record<string, string> = {
  'src/icon/registry.ts': 'fetchIcon(): loads an icon URL the app (or the CDN entry) configured',
};

const CALLS = [
  { name: 'fetch(', re: /(?<![\w$.#])fetch\s*\(/g },
  { name: 'XMLHttpRequest', re: /\bXMLHttpRequest\b/g },
  { name: 'sendBeacon', re: /\bsendBeacon\b/g },
  { name: 'WebSocket', re: /\bnew\s+WebSocket\b/g },
  { name: 'EventSource', re: /\bnew\s+EventSource\b/g },
];

/** Block comments and whole-line `//` comments removed (safe for minified code). */
export function stripComments(code: string): string {
  return code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
}

export function networkCalls(code: string): string[] {
  const stripped = stripComments(code);
  return CALLS.flatMap(({ name, re }) => [...stripped.matchAll(re)].map(() => name));
}

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) out.push(...walk(path));
    else if (/\.(?:m|c)?js$/.test(entry)) out.push(path);
  }
  return out;
}

function allowedSources(file: string): string[] {
  const map = `${file}.map`;
  if (!existsSync(map)) return [];
  try {
    const sources = (JSON.parse(readFileSync(map, 'utf8')) as { sources?: string[] }).sources ?? [];
    return Object.keys(NETWORK_ALLOWLIST).filter((allowed) =>
      sources.some((s) => s.replace(/\\/g, '/').endsWith(allowed)),
    );
  } catch {
    return [];
  }
}

export interface TelemetryReport {
  scanned: number;
  allowed: string[];
  problems: string[];
}

/** Scans `<root>/packages/<pkg>/{dist,cdn}`. */
export function checkTelemetry(root: string): TelemetryReport {
  const report: TelemetryReport = { scanned: 0, allowed: [], problems: [] };
  const packages = join(root, 'packages');
  for (const pkg of readdirSync(packages)) {
    for (const out of ['dist', 'cdn']) {
      const dir = join(packages, pkg, out);
      if (!existsSync(dir)) continue;
      for (const file of walk(dir)) {
        report.scanned++;
        const calls = networkCalls(readFileSync(file, 'utf8'));
        if (!calls.length) continue;
        const rel = relative(root, file).split(sep).join('/');
        const allowed = allowedSources(file);
        if (calls.length <= allowed.length) report.allowed.push(`${rel} (${calls.join(', ')})`);
        else
          report.problems.push(
            `${rel}: ${calls.join(', ')}${allowed.length ? ` (allowed: ${allowed.length})` : ''}`,
          );
      }
    }
  }
  return report;
}
