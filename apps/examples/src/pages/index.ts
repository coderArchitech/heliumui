// The examples' start page: one card per example, with the components it uses.
import '@heliumui/ui/button';
import '@heliumui/ui/card';
import '@heliumui/ui/tag';

import { html, render } from 'lit';

import { frame } from '../setup.ts';

const examples = [
  {
    href: '/catalog.html',
    title: 'Product catalogue',
    text: 'Search, filter and sort products, add them to a cart and review it in a drawer.',
    uses: [
      'card',
      'checkbox-group',
      'radio-group',
      'select',
      'drawer',
      'toast',
      'pagination',
      'empty-state',
    ],
  },
  {
    href: '/operations.html',
    title: 'Operations dashboard',
    text: 'Live order status for a fulfilment team: KPIs, an incident banner, capacity and a work queue.',
    uses: ['stat', 'alert', 'table', 'progress', 'tabs', 'badge', 'relative-time', 'list'],
  },
  {
    href: '/analytics.html',
    title: 'Analytics dashboard',
    text: 'Revenue and traffic over a chosen period, channel mix, a conversion funnel and top pages.',
    uses: [
      'date-range-picker',
      'segmented-control',
      'stat',
      'tabs',
      'table',
      'progress',
      'details',
    ],
  },
  {
    href: '/team.html',
    title: 'Team management',
    text: 'An admin screen: a data grid of people, invite and edit dialogs, details in a drawer, bulk actions.',
    uses: [
      'data-grid',
      'dialog',
      'drawer',
      'menu',
      'multi-select',
      'description-list',
      'confirm()',
    ],
  },
  {
    href: '/checkout.html',
    title: 'Checkout',
    text: 'A four-step checkout with validated forms, shipping options and an order summary.',
    uses: ['stepper', 'input', 'select', 'radio-group', 'checkbox', 'number-input', 'alert'],
  },
];

frame();
render(
  html`<div class="ex-page-head">
      <div>
        <h1>heliumui examples</h1>
        <p>
          Pages built only with heliumui components, tokens and icons, to show how a product team
          would put them together. The data is made up.
        </p>
      </div>
    </div>
    <div class="ex-columns">
      ${examples.map(
        (e) =>
          html`<ui-card href=${e.href}>
            <h2 slot="header">${e.title}</h2>
            <p class="ex-muted">${e.text}</p>
            <div slot="footer" class="ex-row">
              ${e.uses.map((u) => html`<ui-tag size="sm">${u}</ui-tag>`)}
            </div>
          </ui-card>`,
      )}
    </div>`,
  document.getElementById('page')!,
);
