// Small SVG charts for the dashboards. heliumui has no chart component, so an app draws its
// own (or brings a chart library); these use Lit's `svg` templates, so no markup strings, and
// colours come from the `series-N` classes in examples.css (tokens, forced-colours aware).
// Each chart is an image with a text summary; pages put the numbers in a table next to it.
import { svg, type SVGTemplateResult } from 'lit';

export interface Series {
  label: string;
  values: number[];
}

const H = 240;
/** The viewBox width. Text scales with the chart, so a wider chart uses a wider viewBox. */
let W = 640;
const PAD = { top: 12, right: 12, bottom: 28, left: 48 };

/** A rounded upper bound with tidy gridlines (1, 2 or 5 times a power of ten). */
function niceMax(max: number): number {
  if (max <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(max));
  const step = [1, 2, 5, 10].find((m) => m * p >= max / 4)! * p;
  return Math.ceil(max / step) * step;
}

function yAxis(max: number, format: (n: number) => string): SVGTemplateResult[] {
  const ticks = 4;
  return Array.from({ length: ticks + 1 }, (_, i) => {
    const v = (max / ticks) * i;
    const y = H - PAD.bottom - ((H - PAD.top - PAD.bottom) * i) / ticks;
    return svg`<line class="grid" x1=${PAD.left} x2=${W - PAD.right} y1=${y} y2=${y}></line>
      <text class="axis" x=${PAD.left - 8} y=${y + 4} text-anchor="end">${format(v)}</text>`;
  });
}

function xLabels(labels: string[], x: (i: number) => number): SVGTemplateResult[] {
  const every = Math.ceil(labels.length / 8);
  return labels.map((label, i) =>
    i % every === 0
      ? svg`<text class="axis" x=${x(i)} y=${H - 8} text-anchor="middle">${label}</text>`
      : svg``,
  );
}

/** A line chart; the first series also gets a light area fill. */
export function lineChart(
  labels: string[],
  series: Series[],
  summary: string,
  format: (n: number) => string = (n) => String(n),
  width = 640,
): SVGTemplateResult {
  W = width;
  const max = niceMax(Math.max(...series.flatMap((s) => s.values)));
  const x = (i: number) => PAD.left + ((W - PAD.left - PAD.right) * i) / (labels.length - 1);
  const y = (v: number) => H - PAD.bottom - ((H - PAD.top - PAD.bottom) * v) / max;
  return svg`<svg class="ex-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label=${summary}>
    ${yAxis(max, format)} ${xLabels(labels, x)}
    ${series.map((s, n) => {
      const points = s.values.map((v, i) => `${x(i)},${y(v)}`).join(' ');
      const area =
        n === 0
          ? svg`<polygon class="area series-1"
              points="${x(0)},${y(0)} ${points} ${x(s.values.length - 1)},${y(0)}"></polygon>`
          : svg``;
      return svg`${area}<polyline class="line series-${n + 1}" points=${points}></polyline>`;
    })}
  </svg>`;
}

/** A vertical bar chart, one bar per label (grouped when there are several series). */
export function barChart(
  labels: string[],
  series: Series[],
  summary: string,
  format: (n: number) => string = (n) => String(n),
  width = 640,
): SVGTemplateResult {
  W = width;
  const max = niceMax(Math.max(...series.flatMap((s) => s.values)));
  const slot = (W - PAD.left - PAD.right) / labels.length;
  const bar = (slot * 0.7) / series.length;
  const x = (i: number) => PAD.left + slot * i + slot / 2;
  const h = (v: number) => ((H - PAD.top - PAD.bottom) * v) / max;
  return svg`<svg class="ex-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label=${summary}>
    ${yAxis(max, format)} ${xLabels(labels, x)}
    ${series.map((s, n) =>
      s.values.map(
        (v, i) => svg`<rect class="bar series-${n + 1}" rx="3"
          x=${x(i) - (bar * series.length) / 2 + bar * n} y=${H - PAD.bottom - h(v)}
          width=${bar - 2} height=${h(v)}></rect>`,
      ),
    )}
  </svg>`;
}

/** A compact trend line without axes, for KPI cards. */
export function sparkline(values: number[], summary: string): SVGTemplateResult {
  const max = Math.max(...values);
  const min = Math.min(...values);
  const x = (i: number) => (120 * i) / (values.length - 1);
  const y = (v: number) => 30 - (28 * (v - min)) / (max - min || 1);
  return svg`<svg class="ex-chart" viewBox="0 -1 120 32" role="img" aria-label=${summary}>
    <polyline class="line series-1" points=${values.map((v, i) => `${x(i)},${y(v)}`).join(' ')}></polyline>
  </svg>`;
}
