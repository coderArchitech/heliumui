import { ChangeDetectionStrategy, Component } from '@angular/core';

import { DataGridComponent } from './data-grid';
import { OverlaysComponent } from './overlays';
import { PilotFormComponent } from './pilot-form';
import { SettingsFormComponent } from './settings-form';

/** Renders the scenario for the current path (no router: one page per scenario). */
@Component({
  selector: 'app-root',
  imports: [DataGridComponent, OverlaysComponent, PilotFormComponent, SettingsFormComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @switch (path) {
      @case ('/scenarios/pilot-form') {
        <app-pilot-form />
      }
      @case ('/scenarios/settings-form') {
        <app-settings-form />
      }
      @case ('/scenarios/overlays') {
        <app-overlays />
      }
      @case ('/scenarios/data-grid') {
        <app-data-grid />
      }
      @default {
        <h1>Angular playground</h1>
        <ul>
          <li><a href="/scenarios/pilot-form">Pilot form</a></li>
          <li><a href="/scenarios/settings-form">Settings form</a></li>
          <li><a href="/scenarios/overlays">Overlays</a></li>
          <li><a href="/scenarios/data-grid">Data grid</a></li>
        </ul>
      }
    }
  `,
})
export class AppComponent {
  readonly path = location.pathname.replace(/\/$/, '');
}
