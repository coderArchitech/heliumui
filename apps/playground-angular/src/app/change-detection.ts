import { provideZonelessChangeDetection } from '@angular/core';

/** Default build: zoneless change detection. `ng build -c zone` swaps in the Zone.js file. */
export const changeDetection = provideZonelessChangeDetection();
