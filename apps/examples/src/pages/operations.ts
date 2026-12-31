// Operations dashboard for a fulfilment team: today's KPIs, an incident banner, orders per
// hour, warehouse capacity, the work queue by status and recent activity. The numbers tick
// every few seconds to show live updates (properties set from code fire no events).
import '@heliumui/ui/alert';
import '@heliumui/ui/badge';
import '@heliumui/ui/button';
import '@heliumui/ui/card';
import '@heliumui/ui/progress';
import '@heliumui/ui/relative-time';
import '@heliumui/ui/stat';
import '@heliumui/ui/table';
import '@heliumui/ui/tabs';

import type { TableColumn } from '@heliumui/ui/table';
import { toast } from '@heliumui/ui/toast';
import { html, render } from 'lit';

import { barChart } from '../charts.ts';
import { frame, money, seeded } from '../setup.ts';

type Status = 'new' | 'picking' | 'packed' | 'shipped' | 'exception';
interface Order {
  id: string;
  customer: string;
  items: number;
  total: number;
  warehouse: string;
  status: Status;
  due: string;
}

const random = seeded(42);
const customers = [
  'Northwind',
  'Contoso',
  'Fabrikam',
  'Tailspin',
  'Wingtip',
  'Adventure Works',
  'Litware',
  'Proseware',
];
const warehouses = ['Berlin', 'Lyon', 'Leeds'];
const statuses: Status[] = [
  'new',
  'new',
  'picking',
  'picking',
  'packed',
  'shipped',
  'shipped',
  'exception',
];
const now = Date.now();
const orders: Order[] = Array.from({ length: 40 }, (_, i) => ({
  id: `SO-${48210 + i}`,
  customer: customers[Math.floor(random() * customers.length)]!,
  items: 1 + Math.floor(random() * 12),
  total: Math.round(40 + random() * 1800),
  warehouse: warehouses[i % 3]!,
  status: statuses[Math.floor(random() * statuses.length)]!,
  due: new Date(now + (random() * 10 - 2) * 3_600_000).toISOString(),
}));

const badge: Record<Status, [string, string]> = {
  new: ['info', 'New'],
  picking: ['neutral', 'Picking'],
  packed: ['neutral', 'Packed'],
  shipped: ['success', 'Shipped'],
  exception: ['danger', 'Exception'],
};

const columns: TableColumn<Order>[] = [
  { id: 'id', header: 'Order', sortable: true },
  { id: 'customer', header: 'Customer', sortable: true },
  { id: 'items', header: 'Items', align: 'end', sortable: true },
  {
    id: 'total',
    header: 'Total',
    align: 'end',
    sortable: true,
    format: (v) => money.format(v as number),
  },
  { id: 'warehouse', header: 'Warehouse', sortable: true },
  {
    id: 'status',
    header: 'Status',
    cell: (o) => html`<ui-badge variant=${badge[o.status][0]}>${badge[o.status][1]}</ui-badge>`,
  },
  {
    id: 'due',
    header: 'Due',
    sortable: true,
    cell: (o) => html`<ui-relative-time date=${o.due}></ui-relative-time>`,
  },
];

const hours = Array.from({ length: 12 }, (_, i) => `${String(7 + i).padStart(2, '0')}:00`);
const received = hours.map((_, i) => Math.round(60 + Math.sin(i / 2) * 30 + random() * 25));
const shipped = received.map((v) => Math.round(v * (0.7 + random() * 0.25)));

const activity = [
  { icon: 'warning', text: 'Leeds: conveyor 2 stopped, picking moved to lines 1 and 3', at: -6 },
  { icon: 'success', text: 'Carrier pickup completed in Berlin (184 parcels)', at: -18 },
  { icon: 'user', text: 'Amira Haddad took over the exceptions queue', at: -34 },
  { icon: 'refresh', text: 'Stock sync with the ERP finished', at: -52 },
  { icon: 'upload', text: 'Lyon uploaded 46 delivery notes', at: -75 },
];

let capacity = { Berlin: 72, Lyon: 54, Leeds: 91 } as Record<string, number>;
let incidentOpen = true;
let view: Status | 'all' = 'all';

const count = (s: Status) => orders.filter((o) => o.status === s).length;
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

function kpis() {
  const open = orders.filter((o) => o.status !== 'shipped').length;
  const late = orders.filter(
    (o) => o.status !== 'shipped' && Date.parse(o.due) < Date.now(),
  ).length;
  return html`<div class="ex-kpis">
    <ui-card>
      <ui-stat
        label="Orders today"
        value=${String(sum(received))}
        change="+8%"
        trend="up"
        change-label="Up 8% from last Tuesday"
        hint="vs. last Tuesday"
      ></ui-stat>
    </ui-card>
    <ui-card>
      <ui-stat
        label="Shipped"
        value=${String(sum(shipped))}
        change="+5%"
        trend="up"
        change-label="Up 5% from last Tuesday"
        hint="vs. last Tuesday"
      ></ui-stat>
    </ui-card>
    <ui-card>
      <ui-stat label="Open orders" value=${String(open)} hint="across 3 warehouses"></ui-stat>
    </ui-card>
    <ui-card>
      <ui-stat
        label="Past due"
        value=${String(late)}
        change=${late ? `+${late}` : '0'}
        trend=${late ? 'up' : 'flat'}
        sentiment=${late ? 'negative' : 'neutral'}
        change-label=${`${late} orders past their due time`}
        hint="need attention"
      ></ui-stat>
    </ui-card>
  </div>`;
}

function queue() {
  const tabs: [Status | 'all', string][] = [
    ['all', 'All'],
    ['new', 'New'],
    ['picking', 'Picking'],
    ['packed', 'Packed'],
    ['exception', 'Exceptions'],
  ];
  return html`<ui-card class="ex-wide">
    <div slot="header" class="ex-split">
      <h2>Work queue</h2>
      <ui-button
        size="sm"
        variant="secondary"
        @click=${() => toast({ message: 'Pick lists sent to the printers.', variant: 'success' })}
      >
        <ui-icon slot="prefix" name="download"></ui-icon>Print pick lists
      </ui-button>
    </div>
    <ui-tabs
      label="Order status"
      .value=${view}
      @ui-change=${(e: Event) => {
        view = (e.target as HTMLElement & { value: Status }).value;
        update();
      }}
    >
      ${tabs.map(
        ([value, label]) =>
          html`<ui-tab value=${value}>
            ${label}
            ${value !== 'all' ? html`<ui-badge slot="suffix" size="sm" variant=${value === 'exception' ? 'danger' : 'neutral'}>${count(value)}</ui-badge>` : null}
          </ui-tab>`,
      )}
      ${tabs.map(
        ([value, label]) =>
          html`<ui-tab-panel value=${value}>
            <ui-table
              label=${`${label} orders`}
              .columns=${columns}
              .rows=${orders.filter((o) => value === 'all' || o.status === value).slice(0, 10)}
              sort-column="due"
              sort-direction="ascending"
            ></ui-table>
          </ui-tab-panel>`,
      )}
    </ui-tabs>
  </ui-card>`;
}

function update() {
  render(
    html`<div class="ex-page-head">
        <div>
          <h1>Fulfilment today</h1>
          <p>Live status for the Berlin, Lyon and Leeds warehouses.</p>
        </div>
        <span class="ex-muted" aria-live="off"
          >Updated <ui-relative-time .date=${new Date()}></ui-relative-time
        ></span>
      </div>
      ${
        incidentOpen
          ? html`<ui-alert
              variant="warning"
              label="Leeds is running at reduced capacity"
              dismissible
              @ui-close=${() => {
                incidentOpen = false;
                update();
              }}
            >
              Conveyor 2 stopped at 09:42. Orders due before 14:00 are being moved to Berlin.
              <ui-button slot="actions" size="sm" variant="secondary" href="#activity"
                >See activity</ui-button
              >
            </ui-alert>`
          : null
      }
      ${kpis()}
      <div class="ex-columns">
        <ui-card>
          <h2 slot="header">Orders per hour</h2>
          ${barChart(
            hours,
            [
              { label: 'Received', values: received },
              { label: 'Shipped', values: shipped },
            ],
            `Orders received and shipped per hour from 07:00 to 18:00; received peaks at ${Math.max(...received)} orders.`,
          )}
          <ul class="ex-legend">
            <li style="--swatch: var(--ui-color-brand-500)">Received</li>
            <li style="--swatch: var(--ui-color-amber-500)">Shipped</li>
          </ul>
        </ui-card>
        <ui-card>
          <h2 slot="header">Warehouse capacity</h2>
          <div class="ex-stack">
            ${Object.entries(capacity).map(
              ([name, used]) =>
                html`<div class="ex-capacity">
                  <ui-progress label=${name} .value=${used}></ui-progress>
                  ${
                    used > 85
                      ? html`<ui-badge variant="danger" size="sm">${used}%, near limit</ui-badge>`
                      : html`<span class="ex-muted">${used}%</span>`
                  }
                </div>`,
            )}
          </div>
        </ui-card>
        <ui-card id="activity">
          <h2 slot="header">Recent activity</h2>
          <ul class="ex-plain-list">
            ${activity.map(
              (a) =>
                html`<li class="ex-activity">
                  <ui-icon name=${a.icon}></ui-icon>
                  <span
                    >${a.text}<br /><ui-relative-time
                      class="ex-muted"
                      .date=${new Date(now + a.at * 60_000)}
                    ></ui-relative-time
                  ></span>
                </li>`,
            )}
          </ul>
        </ui-card>
        ${queue()}
      </div>`,
    document.getElementById('page')!,
  );
}

frame();
update();

// Live updates: capacity drifts a little every five seconds.
setInterval(() => {
  capacity = Object.fromEntries(
    Object.entries(capacity).map(([k, v]) => [
      k,
      Math.max(20, Math.min(99, v + Math.round(random() * 6 - 3))),
    ]),
  );
  update();
}, 5000);
