# examples

Example pages built with heliumui the way a product team would build them (P1-32, pilot app support). Private workspace package, not published. The pages use only heliumui components, tokens and icons, plus Lit's `html` and `svg` templates for rendering. The data is made up and seeded, so every load looks the same.

| Page | What it shows | Main components |
| --- | --- | --- |
| [Product catalogue](catalog.html) | Search, filters, sorting and paging over 36 products; add to cart with a toast; the cart in a drawer with quantities; an empty state when nothing matches | `card`, `checkbox-group`, `radio-group`, `switch`, `select`, `pagination`, `drawer`, `number-input`, `toast`, `empty-state`, `breadcrumbs` |
| [Operations dashboard](operations.html) | A fulfilment team's day: KPIs, a dismissible incident banner, orders per hour, warehouse capacity that updates live, recent activity and a work queue by status | `stat`, `alert`, `progress`, `tabs`, `table`, `badge`, `relative-time` |
| [Analytics dashboard](analytics.html) | A period picker with presets and a day/week switch; KPIs with sparklines; a trend per metric against the previous period; channel mix; a conversion funnel; top pages. Every chart has its numbers in a table | `date-range-picker`, `segmented-control`, `stat`, `tabs`, `details`, `table`, `progress` |
| [Team management](team.html) | An admin screen: a data grid of people with column filters, sorting, resizing and selection; bulk role changes and removal (with `confirm()` and undo); an invite dialog with a validated form; details in a drawer | `data-grid`, `dialog`, `drawer`, `menu`, `multi-select`, `textarea`, `description-list`, `avatar`, `switch` |
| [Checkout](checkout.html) | A linear four-step wizard. Each step is a native `<form>`: the browser checks it, and the stepper's cancelable `ui-change` blocks moving on with errors. Order summary, review with edit links, and a confirmation | `stepper`, `input`, `select`, `radio-group`, `checkbox`, `number-input`, `description-list`, `divider`, `alert` |

Every page has a light and dark theme (the header button; the choice is kept in `localStorage`) and works from 320 px wide.

heliumui has no chart component, so the dashboards draw small SVG charts in app code (`src/charts.ts`), coloured with tokens and readable in forced colours.

## Run

From the repository root, after `pnpm build`:

```sh
pnpm --filter examples dev       # http://localhost:4210
pnpm --filter examples build     # type-check, then a production build in dist/
```

## Layout

| File | Purpose |
| --- | --- |
| `*.html` | One entry per page: an empty `<ui-app-shell>` and the page's module |
| `src/setup.ts` | Shared by every page: theme, component styles, icon registration, the header and side navigation |
| `src/pages/*.ts` | One module per page: imports the components it uses and renders the page with Lit |
| `src/data.ts` | The product data shared by the catalogue and checkout |
| `src/charts.ts` | Line, bar and sparkline charts as Lit `svg` templates |
| `src/examples.css` | Page layout: tokens and logical properties only |

## Notes for pilot teams

What came up while building these pages:

- `aria-label` on `<ui-button>` does not reach the native button inside it. To give repeated buttons distinct names ("Add to cart" on every product), put visually hidden text in the button, as `catalog.ts` does. Still open: forwarding the attribute does not fit the button's size budget yet.
- Fixed in coderArchitech/heliumui#30: a toast used to cover the footer of an open modal drawer. Toasts now stack above the drawer's footer.
- Fixed in coderArchitech/heliumui#30: `<ui-input>` now has an `inputmode` attribute. The checkout's card number and security code fields use `inputmode="numeric"`, so phones show the number keypad.
