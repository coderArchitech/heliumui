// Checkout: a linear four-step wizard (address, delivery, payment, review) with an order
// summary beside it. Each step is a native <form> of heliumui fields: the browser checks
// `required`, `pattern` and `type="email"`, and the stepper's cancelable `ui-change` keeps
// the user on a step that still has errors.
import '@heliumui/ui/alert';
import '@heliumui/ui/badge';
import '@heliumui/ui/button';
import '@heliumui/ui/card';
import '@heliumui/ui/checkbox';
import '@heliumui/ui/description-list';
import '@heliumui/ui/divider';
import '@heliumui/ui/input';
import '@heliumui/ui/number-input';
import '@heliumui/ui/radio-group';
import '@heliumui/ui/select';
import '@heliumui/ui/stepper';

import type { StepperChangeDetail } from '@heliumui/ui/stepper';
import { html, render } from 'lit';

import { products } from '../data.ts';
import { frame, money } from '../setup.ts';

type Step = 'address' | 'delivery' | 'payment' | 'review';
const steps: { value: Step; label: string }[] = [
  { value: 'address', label: 'Address' },
  { value: 'delivery', label: 'Delivery' },
  { value: 'payment', label: 'Payment' },
  { value: 'review', label: 'Review' },
];

const deliveries = {
  standard: { label: 'Standard', detail: '3 to 5 working days', price: 0 },
  express: { label: 'Express', detail: 'Next working day', price: 14.9 },
  pickup: { label: 'Pick up in store', detail: 'Ready in 2 hours, Berlin Mitte', price: 0 },
} as const;
type Delivery = keyof typeof deliveries;

const state = {
  step: 'address' as Step,
  done: new Set<Step>(),
  address: {} as Record<string, string>,
  delivery: 'standard' as Delivery,
  payment: {} as Record<string, string>,
  lines: [
    { product: products.find((p) => p.name === 'Standing desk')!, quantity: 1 },
    { product: products.find((p) => p.name === 'Task chair')!, quantity: 1 },
    { product: products.find((p) => p.name === 'Desk lamp')!, quantity: 2 },
  ],
  placing: false,
  placed: '',
};

const subtotal = () => state.lines.reduce((s, l) => s + l.product.price * l.quantity, 0);
const shipping = () => deliveries[state.delivery].price;
const tax = () => Math.round((subtotal() + shipping()) * 0.19 * 100) / 100;
const total = () => subtotal() + shipping() + tax();

const form = () => document.querySelector<HTMLFormElement>('#step-form');

/** Validates and stores the current step. Returns false (and shows the errors) if invalid. */
function saveStep(): boolean {
  const f = form();
  if (!f) return true;
  if (!f.reportValidity()) return false;
  const data = Object.fromEntries(new FormData(f).entries()) as Record<string, string>;
  if (state.step === 'address') state.address = data;
  if (state.step === 'delivery') state.delivery = (data.delivery as Delivery) ?? 'standard';
  if (state.step === 'payment') state.payment = data;
  state.done.add(state.step);
  return true;
}

function go(step: Step) {
  state.step = step;
  update();
  document.querySelector<HTMLElement>('#step-heading')?.focus();
}

function next() {
  if (!saveStep()) return;
  go(steps[steps.findIndex((s) => s.value === state.step) + 1]!.value);
}

async function place() {
  state.placing = true;
  update();
  await new Promise((r) => setTimeout(r, 1200)); // stands in for the payment request
  state.placing = false;
  state.placed = `ACM-${Math.floor(100000 + Math.random() * 900000)}`;
  state.done.add('review');
  update();
  document.querySelector<HTMLElement>('#step-heading')?.focus();
}

function addressStep() {
  const a = state.address;
  return html`<form
    id="step-form"
    class="ex-form-grid"
    @submit=${(e: Event) => {
      e.preventDefault();
      next();
    }}
  >
    <ui-input
      class="ex-span-2"
      name="email"
      type="email"
      label="Email"
      autocomplete="email"
      required
      .value=${a.email ?? ''}
      hint="For the order confirmation and delivery updates."
    ></ui-input>
    <ui-input
      name="given"
      label="First name"
      autocomplete="given-name"
      required
      .value=${a.given ?? ''}
    ></ui-input>
    <ui-input
      name="family"
      label="Last name"
      autocomplete="family-name"
      required
      .value=${a.family ?? ''}
    ></ui-input>
    <ui-input
      class="ex-span-2"
      name="street"
      label="Street and number"
      autocomplete="address-line1"
      required
      .value=${a.street ?? ''}
    ></ui-input>
    <ui-input
      name="postal"
      label="Postal code"
      autocomplete="postal-code"
      required
      pattern="[0-9A-Za-z \\-]{3,10}"
      .value=${a.postal ?? ''}
    ></ui-input>
    <ui-input
      name="city"
      label="City"
      autocomplete="address-level2"
      required
      .value=${a.city ?? ''}
    ></ui-input>
    <ui-select
      class="ex-span-2"
      name="country"
      label="Country"
      required
      placeholder="Choose a country"
      .value=${a.country ?? ''}
    >
      ${['Austria', 'Belgium', 'France', 'Germany', 'Ireland', 'Netherlands', 'Spain'].map((c) => html`<ui-option value=${c}>${c}</ui-option>`)}
    </ui-select>
    <ui-input
      class="ex-span-2"
      name="phone"
      type="tel"
      label="Phone"
      autocomplete="tel"
      hint="Optional. Only for the courier."
      .value=${a.phone ?? ''}
    ></ui-input>
  </form>`;
}

function deliveryStep() {
  return html`<form
    id="step-form"
    class="ex-stack"
    @submit=${(e: Event) => {
      e.preventDefault();
      next();
    }}
  >
    <ui-radio-group
      name="delivery"
      label="Delivery option"
      required
      .value=${state.delivery}
      @change=${(e: Event) => {
        state.delivery = (e.target as HTMLInputElement).value as Delivery;
        update();
      }}
    >
      ${(Object.keys(deliveries) as Delivery[]).map((k) => {
        const d = deliveries[k];
        return html`<ui-radio
          value=${k}
          label=${`${d.label}, ${d.price ? money.format(d.price) : 'free'}`}
        >
          <span slot="label"
            >${d.label} · <strong>${d.price ? money.format(d.price) : 'Free'}</strong><br /><span
              class="ex-muted"
              >${d.detail}</span
            ></span
          >
        </ui-radio>`;
      })}
    </ui-radio-group>
  </form>`;
}

function paymentStep() {
  const p = state.payment;
  return html`<form
    id="step-form"
    class="ex-form-grid"
    @submit=${(e: Event) => {
      e.preventDefault();
      next();
    }}
  >
    <ui-input
      class="ex-span-2"
      name="cardName"
      label="Name on card"
      autocomplete="cc-name"
      required
      .value=${p.cardName ?? ''}
    ></ui-input>
    <ui-input
      class="ex-span-2"
      name="card"
      label="Card number"
      autocomplete="cc-number"
      inputmode="numeric"
      required
      pattern="[0-9 ]{12,23}"
      placeholder="1234 5678 9012 3456"
      .value=${p.card ?? ''}
    >
      <ui-icon slot="prefix" name="lock"></ui-icon>
    </ui-input>
    <ui-input
      name="expiry"
      label="Expiry date"
      autocomplete="cc-exp"
      required
      pattern="(0[1-9]|1[0-2])/[0-9]{2}"
      placeholder="MM/YY"
      .value=${p.expiry ?? ''}
    ></ui-input>
    <ui-input
      name="cvc"
      label="Security code"
      autocomplete="cc-csc"
      inputmode="numeric"
      required
      pattern="[0-9]{3,4}"
      hint="3 or 4 digits on the back"
      .value=${p.cvc ?? ''}
    ></ui-input>
    <ui-checkbox
      class="ex-span-2"
      name="billingSame"
      label="Billing address is the same as the delivery address"
      ?checked=${p.billingSame !== undefined || !p.cardName}
    ></ui-checkbox>
    <p class="ex-muted ex-span-2">
      This is an example: nothing is charged and nothing leaves the page.
    </p>
  </form>`;
}

function reviewStep() {
  const a = state.address;
  const d = deliveries[state.delivery];
  const card = (state.payment.card ?? '').replace(/\s/g, '');
  if (state.placed) {
    return html`<ui-alert variant="success" label=${`Order ${state.placed} is confirmed`}>
      Thank you, ${a.given}. We sent the confirmation to ${a.email}.
      ${state.delivery === 'pickup' ? 'We will tell you when it is ready to pick up.' : `It arrives in ${d.detail.toLowerCase()}.`}
      <ui-button slot="actions" size="sm" variant="secondary" href="/catalog.html"
        >Continue shopping</ui-button
      >
    </ui-alert>`;
  }
  const edit = (step: Step) =>
    html`<ui-button size="sm" variant="tertiary" @click=${() => go(step)}
      >Edit<span class="ex-sr">
        ${steps.find((s) => s.value === step)!.label.toLowerCase()}</span
      ></ui-button
    >`;
  return html`<div class="ex-stack">
    <div class="ex-split">
      <h3>Delivery address</h3>
      ${edit('address')}
    </div>
    <ui-description-list>
      <dt>Name</dt>
      <dd>${a.given} ${a.family}</dd>
      <dt>Address</dt>
      <dd>${a.street}, ${a.postal} ${a.city}, ${a.country}</dd>
      <dt>Email</dt>
      <dd>${a.email}</dd>
    </ui-description-list>
    <ui-divider></ui-divider>
    <div class="ex-split">
      <h3>Delivery</h3>
      ${edit('delivery')}
    </div>
    <p>${d.label}, ${d.detail.toLowerCase()}</p>
    <ui-divider></ui-divider>
    <div class="ex-split">
      <h3>Payment</h3>
      ${edit('payment')}
    </div>
    <p>Card ending in ${card.slice(-4)}, expires ${state.payment.expiry}</p>
  </div>`;
}

function summary() {
  return html`<ui-card class="ex-summary">
    <h2 slot="header">Order summary</h2>
    <ul class="ex-plain-list">
      ${state.lines.map(
        (l, i) =>
          html`<li class="ex-split">
            <div>
              <strong>${l.product.name}</strong>
              <div class="ex-muted">${money.format(l.product.price)}</div>
            </div>
            ${
              state.placed
                ? html`<span>× ${l.quantity}</span>`
                : html`<ui-number-input
                    class="ex-qty"
                    size="sm"
                    min="1"
                    max="9"
                    .value=${String(l.quantity)}
                    @change=${(e: Event) => {
                      state.lines[i]!.quantity = Math.max(
                        1,
                        Number((e.target as HTMLInputElement).value) || 1,
                      );
                      update();
                    }}
                    ><span slot="label"
                      >Quantity<span class="ex-sr"> of ${l.product.name}</span></span
                    ></ui-number-input
                  >`
            }
          </li>`,
      )}
    </ul>
    <ui-divider></ui-divider>
    <ui-description-list class="ex-totals">
      <dt>Subtotal</dt>
      <dd>${money.format(subtotal())}</dd>
      <dt>Delivery</dt>
      <dd>${shipping() ? money.format(shipping()) : 'Free'}</dd>
      <dt>VAT (19%)</dt>
      <dd>${money.format(tax())}</dd>
      <dt><strong>Total</strong></dt>
      <dd><strong>${money.format(total())}</strong></dd>
    </ui-description-list>
  </ui-card>`;
}

function update() {
  const index = steps.findIndex((s) => s.value === state.step);
  const body = {
    address: addressStep,
    delivery: deliveryStep,
    payment: paymentStep,
    review: reviewStep,
  }[state.step]();
  render(
    html`<div class="ex-page-head">
        <div>
          <h1>Checkout</h1>
          <p>
            ${state.lines.reduce((n, l) => n + l.quantity, 0)} items from the catalogue example.
          </p>
        </div>
      </div>
      <ui-stepper
        label="Checkout steps"
        linear
        .value=${state.step}
        @ui-change=${(e: CustomEvent<StepperChangeDetail>) => {
          // Moving forward validates the current step first; going back never does.
          const target = steps.findIndex((s) => s.value === e.detail.value);
          if (state.placed || (target > index && !saveStep())) {
            e.preventDefault();
            return;
          }
          if (target <= index) saveStep();
          go(e.detail.value as Step);
        }}
      >
        ${steps.map(
          (s) =>
            html`<ui-step
              value=${s.value}
              status=${state.done.has(s.value) ? 'complete' : 'incomplete'}
              >${s.label}</ui-step
            >`,
        )}
      </ui-stepper>
      <div class="ex-checkout">
        <ui-card>
          <h2 slot="header" id="step-heading" tabindex="-1">
            ${index + 1}. ${steps[index]!.label}
          </h2>
          ${body}
          ${
            state.placed
              ? null
              : html`<div slot="footer" class="ex-split ex-step-actions">
                  ${index > 0 ? html`<ui-button @click=${() => go(steps[index - 1]!.value)}>Back</ui-button>` : html`<ui-button href="/catalog.html">Back to the catalogue</ui-button>`}
                  ${
                    state.step === 'review'
                      ? html`<ui-button variant="primary" ?loading=${state.placing} @click=${place}
                          >Place order, ${money.format(total())}</ui-button
                        >`
                      : html`<ui-button variant="primary" type="submit" form="step-form"
                          >Continue</ui-button
                        >`
                  }
                </div>`
          }
        </ui-card>
        ${summary()}
      </div>`,
    document.getElementById('page')!,
  );
}

frame();
update();
