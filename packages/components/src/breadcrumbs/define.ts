import { define } from '@heliumui/core/define';
import { UiBreadcrumbItem } from './breadcrumb-item.js';
import { UiBreadcrumbs } from './breadcrumbs.js';

export * from './breadcrumb-item.js';
export * from './breadcrumbs.js';

define('ui-breadcrumbs', UiBreadcrumbs);
define('ui-breadcrumb-item', UiBreadcrumbItem);

declare global {
  interface HTMLElementTagNameMap {
    'ui-breadcrumbs': UiBreadcrumbs;
    'ui-breadcrumb-item': UiBreadcrumbItem;
  }
}
