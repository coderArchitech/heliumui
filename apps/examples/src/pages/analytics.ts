// Analytics dashboard: pick a period (date range with presets) and a granularity, then read
// KPIs with sparklines, a trend chart per metric against the previous period, the channel
// mix, a conversion funnel and the top pages. Every chart has its numbers in a table too.
import '@heliumui/ui/badge';
import '@heliumui/ui/card';
import '@heliumui/ui/date-range-picker';
import '@heliumui/ui/details';
import '@heliumui/ui/progress';
import '@heliumui/ui/segmented-control';
import '@heliumui/ui/stat';
import '@heliumui/ui/table';
import '@heliumui/ui/tabs';

import type { DateRangePreset } from '@heliumui/ui/date-range-picker';
import type { TableColumn } from '@heliumui/ui/table';
import { html, render } from 'lit';

import { barChart, lineChart, sparkline } from '../charts.ts';
import { frame, money, seeded } from '../setup.ts';

/** The data ends on this day, so the page looks the same whenever it is opened. */
const LAST = '2026-12-30';
const DAY = 86_400_000;
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
const lastT = Date.parse(LAST);

interface Day {
  date: string;
  sessions: number;
  orders: number;
  revenue: number;
}
// 400 days of traffic with a weekly rhythm, slow growth and a December peak.
const random = seeded(2026);
const days: Day[] = Array.from({ length: 400 }, (_, i) => {
  const t = lastT - (399 - i) * DAY;
  const d = new Date(t);
  const weekly = [0.78, 1.05, 1.08, 1.04, 1, 0.92, 0.74][d.getUTCDay()]!;
  const season = d.getUTCMonth() === 11 ? 1.35 : d.getUTCMonth() === 10 ? 1.15 : 1;
  const sessions = Math.round((3200 + i * 4) * weekly * season * (0.9 + random() * 0.2));
  const orders = Math.round(sessions * (0.024 + random() * 0.008));
  return { date: iso(t), sessions, orders, revenue: Math.round(orders * (68 + random() * 20)) };
});

const presets: DateRangePreset[] = [7, 30, 90].map((n) => ({
  label: `Last ${n} days`,
  start: iso(lastT - (n - 1) * DAY),
  end: LAST,
}));

type Metric = 'revenue' | 'sessions' | 'conversion';
const state = {
  range: `${presets[1]!.start}/${LAST}`,
  granularity: 'day' as 'day' | 'week',
  metric: 'revenue' as Metric,
};

function period(range: string): Day[] {
  const [a, b] = range.split('/');
  return days.filter((d) => d.date >= a! && d.date <= (b ?? a)!);
}
function previous(current: Day[]): Day[] {
  const first = days.findIndex((d) => d.date === current[0]?.date);
  return days.slice(Math.max(0, first - current.length), first);
}
function bucket(list: Day[]): Day[] {
  if (state.granularity === 'day') return list;
  const weeks: Day[] = [];
  for (let i = 0; i < list.length; i += 7) {
    const w = list.slice(i, i + 7);
    weeks.push({
      date: w[0]!.date,
      sessions: sum(w.map((d) => d.sessions)),
      orders: sum(w.map((d) => d.orders)),
      revenue: sum(w.map((d) => d.revenue)),
    });
  }
  return weeks;
}
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const value = (d: Day, m: Metric) => (m === 'conversion' ? (d.orders / d.sessions) * 100 : d[m]);
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });
const short = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const fmt: Record<Metric, (n: number) => string> = {
  revenue: (n) => `$${compact.format(n)}`,
  sessions: (n) => compact.format(n),
  conversion: (n) => `${n.toFixed(1)}%`,
};

function change(now: number, before: number) {
  const pct = before ? ((now - before) / before) * 100 : 0;
  const text = `${pct >= 0 ? '+' : ''}${pct.toFixed(1)}%`;
  return {
    change: text,
    trend: Math.abs(pct) < 0.5 ? 'flat' : pct > 0 ? 'up' : 'down',
    label: `${pct >= 0 ? 'Up' : 'Down'} ${Math.abs(pct).toFixed(1)}% from the previous period`,
  };
}

const channels = ['Organic search', 'Paid search', 'Email', 'Social', 'Direct', 'Referral'];
const share = [0.34, 0.21, 0.14, 0.11, 0.13, 0.07];

interface PageRow {
  path: string;
  views: number;
  conversion: number;
  bounce: number;
}
const pageColumns: TableColumn<PageRow>[] = [
  { id: 'path', header: 'Page', sortable: true },
  {
    id: 'views',
    header: 'Views',
    align: 'end',
    sortable: true,
    format: (v) => (v as number).toLocaleString('en-US'),
  },
  {
    id: 'conversion',
    header: 'Conversion',
    align: 'end',
    sortable: true,
    format: (v) => `${(v as number).toFixed(1)}%`,
  },
  {
    id: 'bounce',
    header: 'Bounce rate',
    align: 'end',
    sortable: true,
    format: (v) => `${(v as number).toFixed(0)}%`,
  },
];

function update() {
  const current = period(state.range);
  if (current.length === 0) return;
  const before = previous(current);
  const shown = bucket(current);
  const shownBefore = bucket(before);
  const totals = {
    revenue: sum(current.map((d) => d.revenue)),
    sessions: sum(current.map((d) => d.sessions)),
    orders: sum(current.map((d) => d.orders)),
  };
  const prev = {
    revenue: sum(before.map((d) => d.revenue)),
    sessions: sum(before.map((d) => d.sessions)),
    orders: sum(before.map((d) => d.orders)),
  };
  const conv = (totals.orders / totals.sessions) * 100;
  const convBefore = (prev.orders / prev.sessions) * 100;
  const aov = totals.revenue / totals.orders;
  const aovBefore = prev.revenue / prev.orders;

  const kpi = (label: string, text: string, c: ReturnType<typeof change>, spark: number[]) =>
    html`<ui-card>
      <ui-stat
        label=${label}
        value=${text}
        change=${c.change}
        trend=${c.trend}
        change-label=${c.label}
        hint="vs. previous period"
      ></ui-stat>
      ${sparkline(spark, `${label} trend over the period`)}
    </ui-card>`;

  const labels = shown.map((d) => short.format(Date.parse(d.date)));
  const metricNames: Record<Metric, string> = {
    revenue: 'Revenue',
    sessions: 'Sessions',
    conversion: 'Conversion rate',
  };
  const series = [
    { label: 'This period', values: shown.map((d) => value(d, state.metric)) },
    {
      label: 'Previous period',
      values: shownBefore.map((d) => value(d, state.metric)).slice(0, shown.length),
    },
  ];
  const channelRevenue = share.map((s, i) =>
    Math.round(totals.revenue * s * (0.9 + ((i * 7) % 5) / 20)),
  );
  const funnel = [
    ['Sessions', totals.sessions],
    ['Viewed a product', Math.round(totals.sessions * 0.58)],
    ['Added to cart', Math.round(totals.sessions * 0.17)],
    ['Started checkout', Math.round(totals.sessions * 0.07)],
    ['Ordered', totals.orders],
  ] as const;
  const pageRows: PageRow[] = [
    '/',
    '/catalog/desks',
    '/catalog/chairs',
    '/sale',
    '/product/standing-desk',
    '/blog/home-office',
    '/catalog/lighting',
    '/cart',
  ].map((path, i) => ({
    path,
    views: Math.round(totals.sessions * (0.6 / (i + 1))),
    conversion: 1.2 + ((i * 13) % 7) * 0.6,
    bounce: 28 + ((i * 17) % 30),
  }));

  render(
    html`<div class="ex-page-head">
        <div>
          <h1>Store analytics</h1>
          <p>Data until ${short.format(lastT)} 2026, in US dollars.</p>
        </div>
        <div class="ex-row">
          <ui-date-range-picker
            label="Period"
            max=${LAST}
            .presets=${presets}
            .value=${state.range}
            @change=${(e: Event) => {
              const v = (e.target as HTMLInputElement).value;
              if (v.includes('/')) {
                state.range = v;
                update();
              }
            }}
          ></ui-date-range-picker>
          <ui-segmented-control
            label="Show by"
            .value=${state.granularity}
            @change=${(e: Event) => {
              state.granularity = (e.target as HTMLInputElement).value as 'day' | 'week';
              update();
            }}
          >
            <ui-segment value="day" label="Day"></ui-segment>
            <ui-segment value="week" label="Week"></ui-segment>
          </ui-segmented-control>
        </div>
      </div>
      <div class="ex-kpis">
        ${kpi(
          'Revenue',
          `$${totals.revenue.toLocaleString('en-US')}`,
          change(totals.revenue, prev.revenue),
          current.map((d) => d.revenue),
        )}
        ${kpi(
          'Sessions',
          totals.sessions.toLocaleString('en-US'),
          change(totals.sessions, prev.sessions),
          current.map((d) => d.sessions),
        )}
        ${kpi(
          'Conversion rate',
          `${conv.toFixed(2)}%`,
          change(conv, convBefore),
          current.map((d) => (d.orders / d.sessions) * 100),
        )}
        ${kpi(
          'Average order',
          money.format(aov),
          change(aov, aovBefore),
          current.map((d) => d.revenue / d.orders),
        )}
      </div>
      <ui-card>
        <h2 slot="header">Trend</h2>
        <ui-tabs
          label="Metric"
          .value=${state.metric}
          @ui-change=${(e: Event) => {
            state.metric = (e.target as HTMLElement & { value: Metric }).value;
            update();
          }}
        >
          ${(Object.keys(metricNames) as Metric[]).map((m) => html`<ui-tab value=${m}>${metricNames[m]}</ui-tab>`)}
          ${(Object.keys(metricNames) as Metric[]).map(
            (m) =>
              html`<ui-tab-panel value=${m}>
                ${
                  m === state.metric
                    ? html`${lineChart(labels, series, `${metricNames[m]} per ${state.granularity} for the chosen period, compared with the period before.`, fmt[m], 1100)}
                        <ul class="ex-legend">
                          <li style="--swatch: var(--ui-color-brand-500)">This period</li>
                          <li style="--swatch: var(--ui-color-amber-500)">Previous period</li>
                        </ul>
                        <ui-details label="Show the numbers">
                          <ui-table
                            label=${`${metricNames[m]} per ${state.granularity}`}
                            .columns=${[
                              {
                                id: 'label',
                                header: state.granularity === 'day' ? 'Day' : 'Week of',
                              },
                              { id: 'now', header: 'This period', align: 'end' },
                              { id: 'before', header: 'Previous period', align: 'end' },
                            ]}
                            .rows=${labels.map((label, i) => ({
                              id: String(i),
                              label,
                              now: fmt[m](series[0]!.values[i]!),
                              before:
                                series[1]!.values[i] === undefined
                                  ? '–'
                                  : fmt[m](series[1]!.values[i]!),
                            }))}
                          ></ui-table>
                        </ui-details>`
                    : null
                }
              </ui-tab-panel>`,
          )}
        </ui-tabs>
      </ui-card>
      <div class="ex-columns">
        <ui-card>
          <h2 slot="header">Revenue by channel</h2>
          ${barChart(
            channels.map((c) => c.split(' ')[0]!),
            [{ label: 'Revenue', values: channelRevenue }],
            `Revenue by channel; ${channels[0]} brings the most.`,
            fmt.revenue,
          )}
          <ui-details label="Show the numbers">
            <ui-table
              label="Revenue by channel"
              .columns=${[
                { id: 'channel', header: 'Channel' },
                {
                  id: 'revenue',
                  header: 'Revenue',
                  align: 'end',
                  format: (v: unknown) => money.format(v as number),
                },
              ]}
              .rows=${channels.map((channel, i) => ({ id: channel, channel, revenue: channelRevenue[i] }))}
            ></ui-table>
          </ui-details>
        </ui-card>
        <ui-card>
          <h2 slot="header">Conversion funnel</h2>
          <div class="ex-stack">
            ${funnel.map(
              ([label, n], i) =>
                html`<div class="ex-capacity">
                  <ui-progress label=${label} .value=${n} .max=${totals.sessions}></ui-progress>
                  <span class="ex-muted ex-funnel-figure">
                    ${n.toLocaleString('en-US')}
                    ${i > 0 ? html`<ui-badge size="sm">${((n / funnel[i - 1]![1]) * 100).toFixed(0)}%</ui-badge>` : null}
                  </span>
                </div>`,
            )}
          </div>
        </ui-card>
        <ui-card class="ex-wide">
          <h2 slot="header">Top pages</h2>
          <ui-table
            label="Top pages"
            .columns=${pageColumns}
            .rows=${pageRows}
            row-key="path"
            sort-column="views"
            sort-direction="descending"
          ></ui-table>
        </ui-card>
      </div>`,
    document.getElementById('page')!,
  );
}

frame();
update();
