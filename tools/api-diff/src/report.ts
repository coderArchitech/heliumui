/**
 * Formats a {@link DiffResult} as plain text, Markdown (CI job summary, PR comment) or JSON.
 *
 * @module
 */
import type { BumpOrNone, DiffResult } from './diff.ts';

export interface ReportContext {
  baseSource: string;
  headSource: string;
  /** Set when changesets were checked. */
  requested?: BumpOrNone;
}

export type Format = 'text' | 'markdown' | 'json';

export function formatReport(result: DiffResult, ctx: ReportContext, format: Format): string {
  if (format === 'json') return `${JSON.stringify({ ...ctx, ...result }, null, 2)}\n`;
  const md = format === 'markdown';
  const lines: string[] = [];
  lines.push(md ? '## API diff' : 'API diff', '');
  lines.push(`Base: ${ctx.baseSource}`, `Head: ${ctx.headSource}`, '');
  lines.push(`Minimum bump: ${md ? `**${result.bump}**` : result.bump}`);
  if (ctx.requested !== undefined) lines.push(`Changesets request: ${ctx.requested}`);
  lines.push('');
  if (result.changes.length === 0) {
    lines.push('No public API changes.');
  } else if (md) {
    lines.push('| Bump | Tag | Kind | Name | Change |', '| --- | --- | --- | --- | --- |');
    for (const c of result.changes) {
      lines.push(
        `| ${c.bump} | \`${c.tag}\` | ${c.kind} | \`${c.name}\` | ${c.message.replaceAll('|', '\\|')} |`,
      );
    }
  } else {
    for (const c of result.changes) {
      lines.push(
        `${c.bump.padEnd(5)}  <${c.tag}> ${c.kind} ${c.name}: ${c.message.replaceAll('`', '')}`,
      );
    }
  }
  return `${lines.join('\n')}\n`;
}
