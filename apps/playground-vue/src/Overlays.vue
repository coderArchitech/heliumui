<script setup lang="ts">
// Scenario `/scenarios/overlays` (e2e/README.md): `ui-popover` used natively (no wrapper: it has
// no v-model), `:open` bound to a ref that its `@ui-open`/`@ui-close` events and two buttons
// set, `ui-tooltip` on a button, `ui-menu` with a checkbox item whose `:checked` is bound to a ref
// (set from `@ui-select`), `ui-dialog` with `:open` bound to a ref, a non-modal `ui-drawer` with
// `:open` bound to a ref, `confirm()`, `toast()` (with an action, and from
// inside the open dialog), and a dismissible `ui-alert` with `:hidden` bound to a ref, with every
// user event logged. Shared by the Vite and Nuxt builds.
import { ref, version } from 'vue';
import type { OverlayCloseDetail } from '@heliumui/ui/popover';
import type { MenuSelectDetail } from '@heliumui/ui/menu';
import { confirm } from '@heliumui/ui/dialog';
import { toast } from '@heliumui/ui/toast';
import { UiInput } from '@heliumui/vue';
// Elements without a wrapper are used natively; import them to define them.
import '@heliumui/ui/alert';
import '@heliumui/ui/button';
import '@heliumui/ui/checkbox';
import '@heliumui/ui/drawer';
import '@heliumui/ui/menu';
import '@heliumui/ui/popover';
import '@heliumui/ui/tooltip';

const open = ref(false);
const alertShown = ref(true);
const grid = ref(false);
const dialogOpen = ref(false);
const drawerOpen = ref(false);
const confirmed = ref('');
const toastResult = ref('');

const archiveProject = () =>
  toast({
    message: 'Project archived',
    action: { label: 'Undo', onClick: () => (toastResult.value = 'undo') },
  });
const saveDraft = () => toast({ message: 'Draft saved', duration: 0 });

function onDialogClose(event: Event) {
  dialogOpen.value = false;
  log(`dialog-close:${(event as CustomEvent<OverlayCloseDetail>).detail.source}`);
}

function onDrawerClose(event: Event) {
  drawerOpen.value = false;
  log(`drawer-close:${(event as CustomEvent<OverlayCloseDetail>).detail.source}`);
}

async function deleteProject() {
  confirmed.value = String(
    await confirm({
      label: 'Delete project?',
      message: 'You cannot undo this.',
      confirmLabel: 'Delete',
      danger: true,
    }),
  );
}
const events = ref<string[]>([]);
const log = (event: string) => events.value.push(event);

function onOpen() {
  open.value = true;
  log('ui-open');
}

function onClose(event: Event) {
  open.value = false;
  log(`ui-close:${(event as CustomEvent<OverlayCloseDetail>).detail.source}`);
}

function onMenuSelect(event: Event) {
  const { value, checked } = (event as CustomEvent<MenuSelectDetail>).detail;
  if (value === 'grid') grid.value = !!checked;
  log(`menu-select:${value}`);
}

const onTooltipClose = (event: Event) =>
  log(`tooltip-close:${(event as CustomEvent<OverlayCloseDetail>).detail.source}`);
</script>

<template>
  <h1>Overlays</h1>
  <p data-testid="framework">Vue {{ version }}</p>
  <section class="actions">
    <ui-popover label="Filters" :open="open" @ui-open="onOpen" @ui-close="onClose">
      <ui-button slot="trigger">Filters</ui-button>
      <p>Show only open orders.</p>
      <ui-button type="button" @click="open = false">Apply</ui-button>
    </ui-popover>
    <ui-button type="button" @click="open = true">Open from code</ui-button>
    <ui-tooltip
      content="Download the table as CSV"
      @ui-open="log('tooltip-open')"
      @ui-close="onTooltipClose"
    >
      <ui-button slot="trigger">Export</ui-button>
    </ui-tooltip>
    <ui-menu @ui-select="onMenuSelect">
      <ui-button slot="trigger">Actions</ui-button>
      <ui-menu-item value="rename">Rename</ui-menu-item>
      <ui-menu-item type="checkbox" value="grid" :checked="grid">Show grid</ui-menu-item>
      <ui-menu-item value="share">
        Share
        <ui-menu-item slot="submenu" value="email">Email</ui-menu-item>
        <ui-menu-item slot="submenu" value="link">Copy link</ui-menu-item>
      </ui-menu-item>
    </ui-menu>
  </section>
  <section class="actions">
    <ui-button type="button" @click="dialogOpen = true">Edit profile</ui-button>
    <ui-dialog label="Edit profile" :open="dialogOpen" @ui-close="onDialogClose">
      <p>Changes apply to every project.</p>
      <UiInput label="Display name" />
      <ui-button slot="footer" @click="saveDraft">Save draft</ui-button>
      <ui-button slot="footer" variant="primary" @click="dialogOpen = false">Save</ui-button>
    </ui-dialog>
    <ui-button type="button" @click="deleteProject">Delete project</ui-button>
    <ui-button type="button" @click="archiveProject">Archive project</ui-button>
  </section>
  <section class="actions">
    <ui-button type="button" @click="drawerOpen = true">Order details</ui-button>
    <ui-drawer label="Order details" non-modal :open="drawerOpen" @ui-close="onDrawerClose">
      <p>Order 1042 ships tomorrow.</p>
      <ui-checkbox label="Gift wrap"></ui-checkbox>
      <ui-button slot="footer" variant="primary" @click="drawerOpen = false">Done</ui-button>
    </ui-drawer>
  </section>
  <ui-alert
    variant="danger"
    label="Export failed"
    dismissible
    :hidden="!alertShown"
    @ui-close="
      alertShown = false;
      log('alert-close');
    "
  >
    The server did not answer.
  </ui-alert>
  <ui-button type="button" @click="alertShown = true">Show alert</ui-button>
  <dl>
    <dt>Popover open (bound)</dt>
    <dd>
      <output data-testid="popover-open">{{ open }}</output>
    </dd>
    <dt>Dialog open (bound)</dt>
    <dd>
      <output data-testid="dialog-open">{{ dialogOpen }}</output>
    </dd>
    <dt>Drawer open (bound)</dt>
    <dd>
      <output data-testid="drawer-open">{{ drawerOpen }}</output>
    </dd>
    <dt>Confirm result</dt>
    <dd>
      <output data-testid="confirm-result">{{ confirmed }}</output>
    </dd>
    <dt>Toast action</dt>
    <dd>
      <output data-testid="toast-result">{{ toastResult }}</output>
    </dd>
    <dt>Grid shown (bound)</dt>
    <dd>
      <output data-testid="grid-shown">{{ grid }}</output>
    </dd>
    <dt>Alert shown (bound)</dt>
    <dd>
      <output data-testid="alert-shown">{{ alertShown }}</output>
    </dd>
    <dt>Events</dt>
    <dd>
      <output data-testid="event-log">{{ events.join(' ') }}</output>
    </dd>
  </dl>
</template>
