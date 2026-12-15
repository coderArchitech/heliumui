import { ChangeDetectionStrategy, Component, VERSION, signal } from '@angular/core';
import { UiModule } from '@heliumui/angular';
import { confirm } from '@heliumui/ui/dialog';
import { toast } from '@heliumui/ui/toast';
import type { MenuSelectDetail } from '@heliumui/ui/menu';
import type { OverlayCloseDetail } from '@heliumui/ui/popover';

/**
 * Scenario `/scenarios/overlays` (e2e/README.md): `ui-popover` with `[open]` bound to a signal
 * that its `(uiOpen)`/`(uiClose)` outputs and two buttons set, `ui-tooltip` on a button,
 * `ui-menu` with a checkbox item whose `[checked]` is bound to a signal (set from `(uiSelect)`),
 * `ui-dialog` with `[open]` bound to a signal, a non-modal `ui-drawer` with
 * `[open]` bound to a signal, `confirm()`, `toast()` (with an action, and from
 * inside the open dialog), and a dismissible `ui-alert` with `[hidden]` bound to a signal, with every user event logged.
 * OnPush, zoneless and with Zone.js.
 */
@Component({
  selector: 'app-overlays',
  imports: [UiModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1>Overlays</h1>
    <p data-testid="framework">Angular {{ version }} ({{ zone }})</p>
    <section class="actions">
      <ui-popover
        label="Filters"
        [open]="open()"
        (uiOpen)="open.set(true); log('ui-open')"
        (uiClose)="onClose($event)"
      >
        <ui-button slot="trigger">Filters</ui-button>
        <p>Show only open orders.</p>
        <ui-button type="button" (click)="open.set(false)">Apply</ui-button>
      </ui-popover>
      <ui-button type="button" (click)="open.set(true)">Open from code</ui-button>
      <ui-tooltip
        content="Download the table as CSV"
        (uiOpen)="log('tooltip-open')"
        (uiClose)="log('tooltip-close:' + $event.detail.source)"
      >
        <ui-button slot="trigger">Export</ui-button>
      </ui-tooltip>
      <ui-menu (uiSelect)="onMenuSelect($event)">
        <ui-button slot="trigger">Actions</ui-button>
        <ui-menu-item value="rename">Rename</ui-menu-item>
        <ui-menu-item type="checkbox" value="grid" [checked]="grid()">Show grid</ui-menu-item>
        <ui-menu-item value="share">
          Share
          <ui-menu-item slot="submenu" value="email">Email</ui-menu-item>
          <ui-menu-item slot="submenu" value="link">Copy link</ui-menu-item>
        </ui-menu-item>
      </ui-menu>
    </section>
    <section class="actions">
      <ui-button type="button" (click)="dialogOpen.set(true)">Edit profile</ui-button>
      <ui-dialog
        label="Edit profile"
        [open]="dialogOpen()"
        (uiClose)="dialogOpen.set(false); log('dialog-close:' + $event.detail.source)"
      >
        <p>Changes apply to every project.</p>
        <ui-input label="Display name"></ui-input>
        <ui-button slot="footer" (click)="saveDraft()">Save draft</ui-button>
        <ui-button slot="footer" variant="primary" (click)="dialogOpen.set(false)">Save</ui-button>
      </ui-dialog>
      <ui-button type="button" (click)="deleteProject()">Delete project</ui-button>
      <ui-button type="button" (click)="archiveProject()">Archive project</ui-button>
    </section>
    <section class="actions">
      <ui-button type="button" (click)="drawerOpen.set(true)">Order details</ui-button>
      <ui-drawer
        label="Order details"
        nonModal
        [open]="drawerOpen()"
        (uiClose)="drawerOpen.set(false); log('drawer-close:' + $event.detail.source)"
      >
        <p>Order 1042 ships tomorrow.</p>
        <ui-checkbox label="Gift wrap"></ui-checkbox>
        <ui-button slot="footer" variant="primary" (click)="drawerOpen.set(false)">Done</ui-button>
      </ui-drawer>
    </section>
    <ui-alert
      variant="danger"
      label="Export failed"
      dismissible
      [hidden]="!alertShown()"
      (uiClose)="alertShown.set(false); log('alert-close')"
    >
      The server did not answer.
    </ui-alert>
    <ui-button type="button" (click)="alertShown.set(true)">Show alert</ui-button>
    <dl>
      <dt>Popover open (bound)</dt>
      <dd>
        <output data-testid="popover-open">{{ open() }}</output>
      </dd>
      <dt>Dialog open (bound)</dt>
      <dd>
        <output data-testid="dialog-open">{{ dialogOpen() }}</output>
      </dd>
      <dt>Drawer open (bound)</dt>
      <dd>
        <output data-testid="drawer-open">{{ drawerOpen() }}</output>
      </dd>
      <dt>Confirm result</dt>
      <dd>
        <output data-testid="confirm-result">{{ confirmed() }}</output>
      </dd>
      <dt>Toast action</dt>
      <dd>
        <output data-testid="toast-result">{{ toastResult() }}</output>
      </dd>
      <dt>Grid shown (bound)</dt>
      <dd>
        <output data-testid="grid-shown">{{ grid() }}</output>
      </dd>
      <dt>Alert shown (bound)</dt>
      <dd>
        <output data-testid="alert-shown">{{ alertShown() }}</output>
      </dd>
      <dt>Events</dt>
      <dd>
        <output data-testid="event-log">{{ events().join(' ') }}</output>
      </dd>
    </dl>
  `,
})
export class OverlaysComponent {
  readonly version = VERSION.full;
  readonly zone = 'Zone' in globalThis ? 'Zone.js' : 'zoneless';
  readonly open = signal(false);
  readonly alertShown = signal(true);
  readonly grid = signal(false);
  readonly dialogOpen = signal(false);
  readonly drawerOpen = signal(false);
  readonly confirmed = signal('');
  readonly toastResult = signal('');

  archiveProject(): void {
    toast({
      message: 'Project archived',
      action: { label: 'Undo', onClick: () => this.toastResult.set('undo') },
    });
  }

  saveDraft(): void {
    toast({ message: 'Draft saved', duration: 0 });
  }

  async deleteProject(): Promise<void> {
    const ok = await confirm({
      label: 'Delete project?',
      message: 'You cannot undo this.',
      confirmLabel: 'Delete',
      danger: true,
    });
    this.confirmed.set(String(ok));
  }
  readonly events = signal<string[]>([]);

  log(event: string): void {
    this.events.update((list) => [...list, event]);
  }

  onMenuSelect(event: CustomEvent<MenuSelectDetail>): void {
    const { value, checked } = event.detail;
    if (value === 'grid') this.grid.set(!!checked);
    this.log(`menu-select:${value}`);
  }

  onClose(event: CustomEvent<OverlayCloseDetail>): void {
    this.open.set(false);
    this.log(`ui-close:${event.detail.source}`);
  }
}
