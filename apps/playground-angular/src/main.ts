import { bootstrapApplication } from '@angular/platform-browser';

import { AppComponent } from './app/app';
import { changeDetection } from './app/change-detection';

bootstrapApplication(AppComponent, { providers: [changeDetection] }).catch((err: unknown) =>
  console.error(err),
);
