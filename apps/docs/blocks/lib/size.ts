/**
 * Size report helpers for `<SizeBadge>` (TDD §22, §25). The report is `size-limit --json`
 * output; codegen names each component's entry `<tag>[ + <tag>…] (incremental, <tier>)`.
 *
 * @module
 */

export interface SizeResult {
  name: string;
  size: number;
  sizeLimit?: number;
  passed?: boolean;
}

/** The size-limit entry that measures `tag`, if the report has one. */
export function sizeFor(report: readonly SizeResult[], tag: string): SizeResult | undefined {
  return report.find((r) =>
    r.name
      .replace(/\s*\(.*\)$/, '')
      .split(' + ')
      .includes(tag),
  );
}

/** Bytes as size-limit prints them: `1.24 kB` (1000-based). */
export function formatBytes(bytes: number): string {
  return bytes < 1000 ? `${bytes} B` : `${(bytes / 1000).toFixed(2)} kB`;
}
