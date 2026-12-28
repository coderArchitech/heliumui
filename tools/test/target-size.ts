/**
 * `targetSizeFailures()`: the WCAG 2.2 target size (minimum) check, SC 2.5.8 (TDD §12).
 *
 * Every visible, enabled pointer target under a root, through open shadow roots, must be at
 * least 24 × 24 CSS px, or meet the spacing exception: a 24 px circle centred on the target's
 * bounding box must not intersect another target, nor the circle of another undersized target.
 * Targets in a line of text (the inline exception) are skipped. A target partly scrolled out of
 * a scroll container is checked only once it is scrolled into view, and is an obstacle for the
 * others by its visible part. Otherwise this is the method of the
 * December 2026 pre-audit (`docs/accessibility/pre-audit-2026-12.md`, PA-14, PA-15).
 *
 * Plain DOM code with no test-runner import, so it runs in a Vitest test and in a Storybook
 * `afterEach` alike.
 *
 * @module
 */

/** One target that is too small and too close to another. */
export interface TargetSizeFailure {
  /** The undersized target. */
  element: Element;
  /** A readable path to it, through shadow roots (`ui-checkbox >> input[part=control]`). */
  path: string;
  /** Its size in CSS px, rounded to 0.1. */
  width: number;
  height: number;
  /** The nearest target its circle intersects, and that target's path. */
  conflict: Element;
  conflictPath: string;
}

export interface TargetSizeOptions {
  /** Minimum size and circle diameter in CSS px. Default 24 (2.5.8; 2.5.5 would be 44). */
  min?: number;
  /** Subtrees to leave out (matched with `closest()` in each tree), e.g. a test runner's UI. */
  exclude?: string;
}

/** ARIA roles a pointer user can activate or operate. */
const WIDGET_ROLES = new Set([
  'button',
  'checkbox',
  'columnheader',
  'combobox',
  'gridcell',
  'link',
  'menuitem',
  'menuitemcheckbox',
  'menuitemradio',
  'option',
  'radio',
  'row',
  'rowheader',
  'scrollbar',
  'searchbox',
  'slider',
  'spinbutton',
  'switch',
  'tab',
  'textbox',
  'treeitem',
]);

const NATIVE =
  'a[href], area[href], button, input:not([type="hidden"]), select, textarea, summary, [contenteditable]:not([contenteditable="false"])';

/** The parent in the flat tree: the slot an element is assigned to, else its parent or host. */
const flatParent = (el: Element): Element | null =>
  el.assignedSlot ?? el.parentElement ?? ((el.getRootNode() as ShadowRoot).host || null);

const isTarget = (el: Element): boolean => {
  if (el.matches(NATIVE)) return true;
  const role = el.getAttribute('role');
  if (role && WIDGET_ROLES.has(role.trim().split(/\s+/)[0]!)) {
    // Headers and rows are targets only when they take focus (sortable headers, treegrid rows).
    return !['columnheader', 'rowheader', 'row'].includes(role) || el.hasAttribute('tabindex');
  }
  const tabindex = el.getAttribute('tabindex');
  if (tabindex === null) return false;
  // Focusable in the tab order, or a roving-tab-index item (a custom element host whose role
  // is set through ElementInternals, so it is not visible as an attribute).
  return Number(tabindex) >= 0 || el.localName.includes('-');
};

const isDisabled = (el: Element): boolean =>
  el.matches(':disabled') || el.getAttribute('aria-disabled') === 'true';

/** The target sits in a line of text: inline, with text of its own parent around it. */
const isInline = (el: Element): boolean => {
  if (getComputedStyle(el).display !== 'inline') return false;
  const parent = flatParent(el);
  if (!parent) return false;
  return [...parent.childNodes].some(
    (node) => node.nodeType === Node.TEXT_NODE && node.textContent!.trim() !== '',
  );
};

/** The element's box clipped by every ancestor that clips overflow; null when nothing is left. */
const visibleRect = (el: Element, rect: DOMRect): DOMRect | null => {
  let { left, top, right, bottom } = rect;
  for (let node = flatParent(el); node; node = flatParent(node)) {
    const style = getComputedStyle(node);
    if (style.display === 'contents') continue;
    if (style.overflowX !== 'visible' || style.overflowY !== 'visible') {
      const clip = node.getBoundingClientRect();
      if (style.overflowX !== 'visible') {
        left = Math.max(left, clip.left);
        right = Math.min(right, clip.right);
      }
      if (style.overflowY !== 'visible') {
        top = Math.max(top, clip.top);
        bottom = Math.min(bottom, clip.bottom);
      }
    }
    if (right - left <= 0 || bottom - top <= 0) return null;
    // Overlays in the top layer are not clipped by the ancestors of their host.
    if (node.matches(':popover-open, dialog[open]')) break;
  }
  return new DOMRect(left, top, right - left, bottom - top);
};

interface Target {
  el: Element;
  rect: DOMRect;
  small: boolean;
  cx: number;
  cy: number;
}

/** Every visible, enabled pointer target under `root`, through open shadow roots. */
export function findTargets(root: ParentNode = document.body, options: TargetSizeOptions = {}) {
  const min = options.min ?? 24;
  const targets: Target[] = [];
  const check = (el: Element) => {
    if (options.exclude && el.closest(options.exclude)) return;
    if (el.closest('[inert]')) return;
    if (isTarget(el) && !isDisabled(el)) measure(el);
    if (el.shadowRoot) visit(el.shadowRoot);
  };
  const measure = (el: Element) => {
    const style = getComputedStyle(el);
    if (style.visibility !== 'visible' || style.pointerEvents === 'none') return;
    if (!el.checkVisibility()) return;
    const box = el.getBoundingClientRect();
    // Visually hidden (1 px and clipped), such as a skip link until it has focus.
    if (box.width <= 1 || box.height <= 1) return;
    // What can be hit: the part a scroll container has not clipped away.
    const rect = visibleRect(el, box);
    if (!rect || isInline(el)) return;
    // A target partly scrolled out of view is in a passing scroll state, not a layout: the
    // user scrolls it in to use it. It is still an obstacle for others, by its visible part.
    const clipped = rect.width < box.width - 0.5 || rect.height < box.height - 0.5;
    targets.push({
      el,
      rect,
      small: !clipped && (rect.width < min - 0.05 || rect.height < min - 0.05),
      cx: rect.left + rect.width / 2,
      cy: rect.top + rect.height / 2,
    });
  };
  const visit = (scope: ParentNode) => {
    for (const el of scope.querySelectorAll('*')) check(el);
  };
  if (root instanceof Element) check(root);
  visit(root);
  return targets;
}

/** `a` contains `b` in the flat tree (a label around its input, a host around its control). */
const flatContains = (a: Element, b: Element): boolean => {
  for (let node: Element | null = b; node; node = flatParent(node)) if (node === a) return true;
  return false;
};

/** Distance from a point to the nearest point of a rectangle (0 inside it). */
const distanceToRect = (x: number, y: number, r: DOMRect) =>
  Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom));

const pathOf = (el: Element): string => {
  const parts: string[] = [];
  for (let node: Element | null = el; node;) {
    const part = node.getAttribute('part');
    const label = node.getAttribute('aria-label') ?? node.getAttribute('label');
    parts.unshift(
      `${node.localName}${part ? `[part=${part}]` : ''}${label ? `[label="${label}"]` : ''}`,
    );
    const root = node.getRootNode();
    if (root instanceof ShadowRoot) {
      parts.unshift('>>');
      node = root.host;
    } else break;
  }
  return parts.join(' ');
};

/**
 * Undersized targets that fail the spacing exception, under `root`. An empty array passes.
 * Measure in the densest layout the page offers (compact density): the check is of the page as
 * rendered, so the result depends on the surrounding layout too.
 */
export function targetSizeFailures(
  root: ParentNode = document.body,
  options: TargetSizeOptions = {},
): TargetSizeFailure[] {
  const radius = (options.min ?? 24) / 2;
  const targets = findTargets(root, options);
  const failures: TargetSizeFailure[] = [];
  for (const a of targets) {
    if (!a.small) continue;
    let conflict: Target | undefined;
    let nearest = Infinity;
    for (const b of targets) {
      if (a === b || flatContains(a.el, b.el) || flatContains(b.el, a.el)) continue;
      // The circle may touch, but not cross, another target or another undersized target's circle.
      const gap = b.small
        ? Math.hypot(a.cx - b.cx, a.cy - b.cy) - 2 * radius
        : distanceToRect(a.cx, a.cy, b.rect) - radius;
      if (gap < -0.05 && gap < nearest) {
        nearest = gap;
        conflict = b;
      }
    }
    if (conflict) {
      failures.push({
        element: a.el,
        path: pathOf(a.el),
        width: Math.round(a.rect.width * 10) / 10,
        height: Math.round(a.rect.height * 10) / 10,
        conflict: conflict.el,
        conflictPath: pathOf(conflict.el),
      });
    }
  }
  return failures;
}

/** One line per failure, for an assertion message. */
export const formatTargetSizeFailures = (failures: TargetSizeFailure[]): string =>
  failures
    .map(
      (f) => `${f.path} is ${f.width} × ${f.height} px and its circle overlaps ${f.conflictPath}`,
    )
    .join('\n');
