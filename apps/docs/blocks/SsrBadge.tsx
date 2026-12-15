import { findElement } from './lib/manifest.ts';
import { manifest } from './data.ts';
import './blocks.css';

/** Badge text and tooltip per `@ssr` level (TDD §18). */
const LEVELS: Record<string, { label: string; title: string }> = {
  full: {
    label: 'SSR: full',
    title:
      'Renders on the server with @lit-labs/ssr (Declarative Shadow DOM) and hydrates without a mismatch. State that depends on child elements is applied on hydration.',
  },
  shell: {
    label: 'SSR: shell',
    title:
      'The trigger or frame renders on the server; the panel or content renders on the client when it opens.',
  },
  client: {
    label: 'SSR: client only',
    title:
      'Measures the viewport, so the server renders an empty frame and the content renders on the client.',
  },
};

/** Server-rendering support level from the component's `@ssr` JSDoc tag (TDD §18). */
export function SsrBadge({ tag }: { tag: string }) {
  const level = findElement(manifest, tag)?.element.ssr ?? 'unknown';
  const info = LEVELS[level] ?? { label: 'SSR: unknown', title: 'No @ssr tag' };
  return (
    <span className="hb-badge" data-ssr={level} title={info.title}>
      {info.label}
    </span>
  );
}
