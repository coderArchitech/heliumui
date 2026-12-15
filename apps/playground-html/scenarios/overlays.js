// Scenario `/scenarios/overlays` (e2e/README.md) without a framework: listeners stand in for
// bindings, the outputs read the elements' properties. No inline script and no markup sinks
// (textContent only), so it runs under the strict CSP with Trusted Types.
// The dialog module from the CDN (the same URL the autoloader loads) also exports confirm().
import { confirm } from '/cdn/ui/cdn/components/dialog.js';
import { toast } from '/cdn/ui/cdn/components/toast.js';

const $ = (selector) => document.querySelector(selector);
const out = (id) => $(`[data-testid="${id}"]`);
const popover = $('ui-popover');
const events = [];

const log = (event) => {
  events.push(event);
  out('event-log').textContent = events.join(' ');
};
const sync = () => {
  out('popover-open').textContent = String(popover.open);
};

popover.addEventListener('ui-open', () => {
  sync();
  log('ui-open');
});
// A cancelable ui-close fires before the panel closes, so `open` is still true here; like the
// framework playgrounds, the state follows the event.
popover.addEventListener('ui-close', (event) => {
  out('popover-open').textContent = 'false';
  log(`ui-close:${event.detail.source}`);
});
const tooltip = $('ui-tooltip');
tooltip.addEventListener('ui-open', () => log('tooltip-open'));
tooltip.addEventListener('ui-close', (event) => log(`tooltip-close:${event.detail.source}`));
$('[data-action="apply"]').addEventListener('click', () => {
  popover.open = false;
  sync();
});
$('[data-action="open"]').addEventListener('click', () => {
  popover.open = true;
  sync();
});
$('ui-menu').addEventListener('ui-select', (event) => {
  const { value, checked } = event.detail;
  if (value === 'grid') out('grid-shown').textContent = String(checked);
  log(`menu-select:${value}`);
});
const dialog = $('ui-dialog');
const setDialog = (open) => {
  dialog.open = open;
  out('dialog-open').textContent = String(open);
};
dialog.addEventListener('ui-close', (event) => {
  out('dialog-open').textContent = 'false';
  log(`dialog-close:${event.detail.source}`);
});
$('[data-action="edit-profile"]').addEventListener('click', () => setDialog(true));
$('[data-action="save"]').addEventListener('click', () => setDialog(false));
const drawer = $('ui-drawer');
const setDrawer = (open) => {
  drawer.open = open;
  out('drawer-open').textContent = String(open);
};
drawer.addEventListener('ui-close', (event) => {
  out('drawer-open').textContent = 'false';
  log(`drawer-close:${event.detail.source}`);
});
$('[data-action="order-details"]').addEventListener('click', () => setDrawer(true));
$('[data-action="done"]').addEventListener('click', () => setDrawer(false));
$('[data-action="delete-project"]').addEventListener('click', async () => {
  const ok = await confirm({
    label: 'Delete project?',
    message: 'You cannot undo this.',
    confirmLabel: 'Delete',
    danger: true,
  });
  out('confirm-result').textContent = String(ok);
});
$('[data-action="archive-project"]').addEventListener('click', () =>
  toast({
    message: 'Project archived',
    action: {
      label: 'Undo',
      onClick: () => {
        out('toast-result').textContent = 'undo';
      },
    },
  }),
);
$('[data-action="save-draft"]').addEventListener('click', () =>
  toast({ message: 'Draft saved', duration: 0 }),
);
const alert = $('ui-alert');
// The alert hides itself on dismiss (its default action), so `hidden` is already set after it.
alert.addEventListener('ui-close', () => {
  out('alert-shown').textContent = 'false';
  log('alert-close');
});
$('[data-action="show-alert"]').addEventListener('click', () => {
  alert.hidden = false;
  out('alert-shown').textContent = 'true';
});
