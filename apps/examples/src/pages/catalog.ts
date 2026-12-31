// Product catalogue: filters in a side column, a sorted and paged grid of product cards, and a
// cart in a drawer. Filtering is plain array work on the client; a real app would send the same
// state to its search API.
import '@heliumui/ui/badge';
import '@heliumui/ui/breadcrumbs';
import '@heliumui/ui/button';
import '@heliumui/ui/card';
import '@heliumui/ui/checkbox';
import '@heliumui/ui/checkbox-group';
import '@heliumui/ui/drawer';
import '@heliumui/ui/empty-state';
import '@heliumui/ui/input';
import '@heliumui/ui/number-input';
import '@heliumui/ui/pagination';
import '@heliumui/ui/radio-group';
import '@heliumui/ui/select';
import '@heliumui/ui/switch';

import type { UiCheckboxGroup } from '@heliumui/ui/checkbox-group';
import type { UiDrawer } from '@heliumui/ui/drawer';
import { toast } from '@heliumui/ui/toast';
import { html, render } from 'lit';

import { categories, products, type Product } from '../data.ts';
import { frame, money } from '../setup.ts';

const prices = {
  any: [0, Infinity],
  'under-100': [0, 100],
  '100-300': [100, 300],
  'over-300': [300, Infinity],
} as const;
type PriceRange = keyof typeof prices;

const sorts: Record<string, (a: Product, b: Product) => number> = {
  featured: (a, b) => b.rating * b.reviews - a.rating * a.reviews,
  newest: (a, b) => b.added.localeCompare(a.added),
  'price-asc': (a, b) => a.price - b.price,
  'price-desc': (a, b) => b.price - a.price,
  rating: (a, b) => b.rating - a.rating,
};

const state = {
  query: '',
  categories: [] as string[],
  price: 'any' as PriceRange,
  inStock: false,
  sort: 'featured',
  page: 1,
  pageSize: 9,
  cart: new Map<string, number>(),
};

const hue: Record<string, string> = {
  Desks: 'brand',
  Chairs: 'amber',
  Lighting: 'green',
  Storage: 'blue',
  Accessories: 'red',
};
const icon: Record<string, string> = {
  Desks: 'layout-grid',
  Chairs: 'user',
  Lighting: 'eye',
  Storage: 'folder',
  Accessories: 'attachment',
};

function results(): Product[] {
  const q = state.query.trim().toLowerCase();
  const [min, max] = prices[state.price];
  return products
    .filter(
      (p) =>
        (!q || p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)) &&
        (state.categories.length === 0 || state.categories.includes(p.category)) &&
        p.price >= min &&
        p.price < max &&
        (!state.inStock || p.stock > 0),
    )
    .sort(sorts[state.sort]);
}

function set(patch: Partial<typeof state>) {
  Object.assign(state, { page: 1 }, patch);
  update();
}

function addToCart(p: Product) {
  state.cart.set(p.id, (state.cart.get(p.id) ?? 0) + 1);
  update();
  toast({
    message: `${p.name} added to your cart.`,
    variant: 'success',
    action: { label: 'View cart', onClick: openCart },
  });
}

function setQuantity(id: string, quantity: number) {
  if (quantity > 0) state.cart.set(id, quantity);
  else state.cart.delete(id);
  update();
}

const drawer = () => document.querySelector<UiDrawer>('#cart')!;
function openCart() {
  drawer().open = true;
}

const cartCount = () => [...state.cart.values()].reduce((a, b) => a + b, 0);
const cartTotal = () =>
  [...state.cart].reduce((sum, [id, n]) => sum + products.find((p) => p.id === id)!.price * n, 0);

function productCard(p: Product) {
  return html`<ui-card>
    <div
      slot="media"
      class="ex-product-media"
      style="--tone: var(--ui-color-${hue[p.category]}-100); --ink: var(--ui-color-${hue[p.category]}-700)"
    >
      <ui-icon name=${icon[p.category]}></ui-icon>
    </div>
    <div slot="header" class="ex-split">
      <h2>${p.name}</h2>
      ${p.was ? html`<ui-badge variant="danger">Sale</ui-badge>` : null}
    </div>
    <div class="ex-stack ex-product-body">
      <span class="ex-muted">${p.category} · ★ ${p.rating} (${p.reviews} reviews)</span>
      <span class="ex-price">
        <strong>${money.format(p.price)}</strong>
        ${
          p.was
            ? html`<s class="ex-muted"><span class="ex-sr">Was </span>${money.format(p.was)}</s>`
            : null
        }
      </span>
      ${
        p.stock === 0
          ? html`<ui-badge variant="neutral">Out of stock</ui-badge>`
          : p.stock < 5
            ? html`<ui-badge variant="warning">Only ${p.stock} left</ui-badge>`
            : null
      }
    </div>
    <div slot="footer">
      <ui-button variant="primary" ?disabled=${p.stock === 0} @click=${() => addToCart(p)}
        >Add to cart<span class="ex-sr">: ${p.name}</span></ui-button
      >
    </div>
  </ui-card>`;
}

function filters() {
  return html`<ui-card>
    <h2 slot="header">Filters</h2>
    <div class="ex-stack">
      <ui-input
        type="search"
        label="Search"
        placeholder="Desk, lamp…"
        clearable
        .value=${state.query}
        @input=${(e: Event) => set({ query: (e.target as HTMLInputElement).value })}
      >
        <ui-icon slot="prefix" name="search"></ui-icon>
      </ui-input>
      <ui-checkbox-group
        label="Category"
        .values=${state.categories}
        @change=${(e: Event) => set({ categories: [...(e.target as UiCheckboxGroup).values] })}
      >
        ${categories.map(
          (c) =>
            html`<ui-checkbox
              value=${c}
              label=${`${c} (${products.filter((p) => p.category === c).length})`}
            ></ui-checkbox>`,
        )}
      </ui-checkbox-group>
      <ui-radio-group
        label="Price"
        .value=${state.price}
        @change=${(e: Event) => set({ price: (e.target as HTMLInputElement).value as PriceRange })}
      >
        <ui-radio value="any" label="Any price"></ui-radio>
        <ui-radio value="under-100" label="Under $100"></ui-radio>
        <ui-radio value="100-300" label="$100 to $300"></ui-radio>
        <ui-radio value="over-300" label="Over $300"></ui-radio>
      </ui-radio-group>
      <ui-switch
        label="In stock only"
        .checked=${state.inStock}
        @change=${(e: Event) => set({ inStock: (e.target as HTMLInputElement).checked })}
      ></ui-switch>
      <ui-button
        variant="tertiary"
        @click=${() => set({ query: '', categories: [], price: 'any', inStock: false })}
        >Clear filters</ui-button
      >
    </div>
  </ui-card>`;
}

function cart() {
  const lines = [...state.cart].map(([id, n]) => ({ p: products.find((p) => p.id === id)!, n }));
  return html`${
      lines.length === 0
        ? html`<ui-empty-state label="Your cart is empty" size="sm">
            <ui-icon slot="icon" name="file"></ui-icon>
            Add products from the catalogue and they show up here.
          </ui-empty-state>`
        : html`<ul class="ex-plain-list">
            ${lines.map(
              ({ p, n }) =>
                html`<li class="ex-split">
                  <div>
                    <strong>${p.name}</strong>
                    <div class="ex-muted">${money.format(p.price)} each</div>
                  </div>
                  <ui-number-input
                    class="ex-qty"
                    size="sm"
                    min="0"
                    max=${Math.max(p.stock, n)}
                    .value=${String(n)}
                    @change=${(e: Event) =>
                      setQuantity(p.id, Number((e.target as HTMLInputElement).value))}
                    ><span slot="label"
                      >Quantity<span class="ex-sr"> of ${p.name}</span></span
                    ></ui-number-input
                  >
                </li>`,
            )}
          </ul>`
    }
    <div slot="footer" class="ex-split ex-cart-footer">
      <span>Subtotal <strong>${money.format(cartTotal())}</strong></span>
      <ui-button variant="primary" href="/checkout.html" ?disabled=${lines.length === 0}
        >Check out</ui-button
      >
    </div>`;
}

const page = document.getElementById('page')!;
const cartButton = document.createElement('span');
cartButton.className = 'ex-cart-button';
frame(cartButton);

function update() {
  const all = results();
  const pageCount = Math.max(1, Math.ceil(all.length / state.pageSize));
  state.page = Math.min(state.page, pageCount);
  const shown = all.slice((state.page - 1) * state.pageSize, state.page * state.pageSize);
  const count = cartCount();

  render(
    html`<ui-icon-button
        icon="file"
        variant="ghost"
        label=${count ? `Cart, ${count} items` : 'Cart, empty'}
        @click=${openCart}
      ></ui-icon-button>
      ${count ? html`<ui-badge count=${count} variant="info" aria-hidden="true"></ui-badge>` : null}`,
    cartButton,
  );

  render(
    html`<ui-breadcrumbs label="Breadcrumb">
        <ui-breadcrumb-item href="/">Home</ui-breadcrumb-item>
        <ui-breadcrumb-item href="/catalog.html">Office</ui-breadcrumb-item>
        <ui-breadcrumb-item>All products</ui-breadcrumb-item>
      </ui-breadcrumbs>
      <div class="ex-page-head">
        <div>
          <h1>Office furniture</h1>
          <p>Desks, chairs and everything around them.</p>
        </div>
      </div>
      <div class="ex-sidebar-layout">
        ${filters()}
        <section class="ex-stack" aria-labelledby="results-heading">
          <div class="ex-split">
            <h2 id="results-heading" class="ex-section-title" aria-live="polite">
              ${all.length} ${all.length === 1 ? 'product' : 'products'}
            </h2>
            <ui-select
              label="Sort by"
              size="sm"
              class="ex-sort"
              .value=${state.sort}
              @change=${(e: Event) => set({ sort: (e.target as HTMLInputElement).value })}
            >
              <ui-option value="featured">Featured</ui-option>
              <ui-option value="newest">Newest</ui-option>
              <ui-option value="price-asc">Price, low to high</ui-option>
              <ui-option value="price-desc">Price, high to low</ui-option>
              <ui-option value="rating">Best rated</ui-option>
            </ui-select>
          </div>
          ${
            shown.length
              ? html`<div class="ex-product-grid">${shown.map(productCard)}</div>
                  <ui-pagination
                    label="Product pages"
                    .page=${state.page}
                    .pageSize=${state.pageSize}
                    .total=${all.length}
                    .pageSizes=${[9, 18, 36]}
                    @ui-change=${(e: CustomEvent<{ page: number; pageSize: number }>) => {
                      state.page = e.detail.page;
                      state.pageSize = e.detail.pageSize;
                      update();
                      document.getElementById('results-heading')!.scrollIntoView();
                    }}
                  ></ui-pagination>`
              : html`<ui-empty-state label="No products match these filters">
                  <ui-icon slot="icon" name="search"></ui-icon>
                  Try another search word, or clear the filters.
                  <ui-button
                    slot="actions"
                    @click=${() => set({ query: '', categories: [], price: 'any', inStock: false })}
                    >Clear filters</ui-button
                  >
                </ui-empty-state>`
          }
        </section>
      </div>
      <ui-drawer id="cart" label="Your cart" light-dismiss>${cart()}</ui-drawer>`,
    page,
  );
}

update();
