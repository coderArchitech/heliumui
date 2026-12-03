import { findElement } from './lib/manifest.ts';
import { formatBytes, sizeFor } from './lib/size.ts';
import { manifest, sizeReport } from './data.ts';
import './blocks.css';

/**
 * Size badge: the component's `@size` tier, plus the measured size (minified and brotlied,
 * Lit and core excluded) from `size-report.json` when the build has one.
 */
export function SizeBadge({ tag }: { tag: string }) {
  const tier = findElement(manifest, tag)?.element.size ?? 'unknown';
  const result = sizeFor(sizeReport, tag);
  const measured = result ? ` · ${formatBytes(result.size)}` : '';
  const limit = result?.sizeLimit ? ` of ${formatBytes(result.sizeLimit)} budget` : '';
  const over = result?.passed === false;
  return (
    <span
      className="hb-badge"
      data-size={tier}
      data-over={over ? 'true' : undefined}
      title={
        result
          ? `${formatBytes(result.size)} minified and brotlied${limit} (Lit and core not counted)`
          : `@size ${tier}; no size report in this build`
      }
    >
      {`Size: ${tier}${measured}${over ? ' (over budget)' : ''}`}
    </span>
  );
}
