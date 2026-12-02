import { ChangeDetectionStrategy, Component } from '@angular/core';

import { PilotFormComponent } from './pilot-form';

/** Renders the scenario for the current path (no router: one page per scenario). */
@Component({
  selector: 'app-root',
  imports: [PilotFormComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @switch (path) {
      @case ('/scenarios/pilot-form') {
        <app-pilot-form />
      }
      @default {
        <h1>Angular playground</h1>
        <ul>
          <li><a href="/scenarios/pilot-form">Pilot form</a></li>
        </ul>
      }
    }
  `,
})
export class AppComponent {
  readonly path = location.pathname.replace(/\/$/, '');
}
