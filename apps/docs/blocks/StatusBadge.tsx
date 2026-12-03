import { findElement } from './lib/manifest.ts';
import { manifest } from './data.ts';
import './blocks.css';

const LABELS: Record<string, string> = {
  stable: 'Stable',
  beta: 'Beta',
  experimental: 'Experimental',
};

/** Stability badge from the component's `@status` (and `@since`) JSDoc tags. */
export function StatusBadge({ tag }: { tag: string }) {
  const element = findElement(manifest, tag)?.element;
  const status = element?.status && LABELS[element.status] ? element.status : 'unknown';
  const label = LABELS[status] ?? 'Status unknown';
  const since = element?.since ? `, since ${element.since}` : '';
  return (
    <span className="hb-badge" data-status={status} title={`@status ${status}${since}`}>
      {label}
    </span>
  );
}
