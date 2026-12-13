import { define } from '@heliumui/core/define';
import { UiFileUpload } from './file-upload.js';

export * from './file-upload.js';

define('ui-file-upload', UiFileUpload);

declare global {
  interface HTMLElementTagNameMap {
    'ui-file-upload': UiFileUpload;
  }
}
