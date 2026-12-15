// Pattern recipe: a dashboard layout (TDD §22, PRD "Patterns"). Key figures in a responsive
// `ui-grid` of `ui-stat`s, then two panels side by side (recent orders, fulfilment progress)
// that stack on narrow screens. Charts are out of scope: a chart library goes in a panel.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect } from 'storybook/test';

import '../../../../packages/components/src/badge/define.js';
import '../../../../packages/components/src/grid/define.js';
import '../../../../packages/components/src/link/define.js';
import '../../../../packages/components/src/progress/define.js';
import '../../../../packages/components/src/segmented-control/define.js';
import '../../../../packages/components/src/stat/define.js';
import '../../../../packages/components/src/table/define.js';
import type { TableColumn } from '../../../../packages/components/src/table/table.js';
import { h2, pageHeader, panel, parameters, shell } from './shared.ts';

const meta: Meta = {
  title: 'Patterns/Dashboard',
  tags: ['!autodocs'],
  parameters,
};
export default meta;

type Story = StoryObj;

const columns: TableColumn[] = [
  { id: 'id', header: 'Order', format: (v) => `#${String(v)}` },
  { id: 'customer', header: 'Customer' },
  { id: 'total', header: 'Total', align: 'end' },
];

const rows = [
  { id: '1042', customer: 'Ada Lovelace', total: '€249.00' },
  { id: '1041', customer: 'Grace Hopper', total: '€1,280.50' },
  { id: '1040', customer: 'Alan Turing', total: '€89.90' },
  { id: '1039', customer: 'Katherine Johnson', total: '€412.00' },
];

const section = (title: string, action: unknown, body: unknown) => html`
  <section aria-label=${title} style=${panel}>
    <ui-stack gap="md">
      <ui-stack direction="row" align="center" justify="between">
        <h2 style=${h2}>${title}</h2>
        ${action}
      </ui-stack>
      ${body}
    </ui-stack>
  </section>
`;

/** Figures, recent orders and fulfilment, for the selected period. */
export const Default: Story = {
  render: () =>
    shell(
      'dashboard',
      html`<ui-stack gap="lg">
        ${pageHeader(
          [],
          'Dashboard',
          'How the shop is doing this week.',
          html`<ui-segmented-control label="Period" value="week">
            <ui-segment label="Day" value="day"></ui-segment>
            <ui-segment label="Week" value="week"></ui-segment>
            <ui-segment label="Month" value="month"></ui-segment>
          </ui-segmented-control>`,
        )}
        <ui-grid columns="4" gap="md" style="--ui-grid-min-column-width: 12rem">
          <ui-stat
            label="Revenue"
            value="€48,200"
            change="+12%"
            trend="up"
            style=${panel}
          ></ui-stat>
          <ui-stat label="Orders" value="1,204" change="+4%" trend="up" style=${panel}></ui-stat>
          <ui-stat
            label="Average order"
            value="€40.03"
            change="−3%"
            trend="down"
            style=${panel}
          ></ui-stat>
          <ui-stat
            label="Returns"
            value="2.1%"
            change="−0.4%"
            trend="down"
            sentiment="positive"
            style=${panel}
          ></ui-stat>
        </ui-grid>
        <ui-grid columns="2" gap="md" style="--ui-grid-min-column-width: 20rem">
          ${section(
            'Recent orders',
            html`<ui-link href="#orders">View all</ui-link>`,
            html`<ui-table label="Recent orders" .columns=${columns} .rows=${rows}></ui-table>`,
          )}
          ${section(
            'Fulfilment',
            html`<ui-badge variant="success">On track</ui-badge>`,
            html`<ui-stack gap="md">
              <ui-progress label="Picked" value="82"></ui-progress>
              <ui-progress label="Packed" value="64"></ui-progress>
              <ui-progress label="Shipped" value="41"></ui-progress>
            </ui-stack>`,
          )}
        </ui-grid>
      </ui-stack>`,
    ),
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelectorAll('ui-stat')).toHaveLength(4);
    await expect(canvasElement.querySelector('h1')).toHaveTextContent('Dashboard');
  },
};
