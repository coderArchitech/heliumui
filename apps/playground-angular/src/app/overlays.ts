import { ChangeDetectionStrategy, Component, VERSION, signal } from '@angular/core';
import { UiModule } from '@heliumui/angular';
import type { OverlayCloseDetail } from '@heliumui/ui/popover';

/**
 * Scenario `/scenarios/overlays` (e2e/README.md): `ui-popover` with `[open]` bound to a signal
 * that its `(uiOpen)`/`(uiClose)` outputs and two buttons set, `ui-tooltip` on a button, and a
 * dismissible `ui-alert` with `[hidden]` bound to a signal, with every user event logged.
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
  readonly events = signal<string[]>([]);

  log(event: string): void {
    this.events.update((list) => [...list, event]);
  }

  onClose(event: CustomEvent<OverlayCloseDetail>): void {
    this.open.set(false);
    this.log(`ui-close:${event.detail.source}`);
  }
}
