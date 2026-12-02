import { css, html } from 'lit';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { fixture } from 'test-utils/fixture';
import { PresenceController, animationsFinished } from './presence.js';
import { UiElement } from './ui-element.js';

class TestPresence extends UiElement {
  static override styles = css`
    .box {
      opacity: 0;
      transition: opacity 80ms linear;
    }
    .box.shown {
      opacity: 1;
    }
    .spin {
      animation: spin 1s linear infinite;
    }
    @keyframes spin {
      to {
        rotate: 1turn;
      }
    }
  `;
  readonly internals = this.attachInternals();
  readonly presence = new PresenceController(this, {
    target: () => this.box,
    internals: this.internals,
  });
  get box() {
    return this.renderRoot.querySelector<HTMLElement>('.box')!;
  }
  override render() {
    return html`<div class="box"><span class="spin"></span></div>`;
  }
}
customElements.define('test-presence', TestPresence);

async function render() {
  const el = await fixture<TestPresence>(html`<test-presence></test-presence>`);
  void getComputedStyle(el.box).opacity; // compute the before-change style so transitions start
  return el;
}
const show = (el: TestPresence) => () => el.box.classList.add('shown');
const hide = (el: TestPresence) => () => el.box.classList.remove('shown');

afterEach(() => {
  vi.restoreAllMocks();
});

describe('PresenceController', () => {
  test('starts closed', async () => {
    const el = await render();
    expect(el.presence.status).toBe('closed');
  });

  test('enter() runs the action, reports opening, and resolves open after the transition', async () => {
    const el = await render();
    const done = el.presence.enter(show(el));
    expect(el.presence.status).toBe('opening');
    expect(el.matches(':state(opening)')).toBe(true);
    const transitions = el.box.getAnimations().filter((a) => a instanceof CSSTransition);
    expect(transitions).toHaveLength(1);
    await expect(done).resolves.toBe(true);
    expect(transitions[0]!.playState).toBe('finished');
    expect(el.presence.status).toBe('open');
    expect(el.matches(':state(open)')).toBe(true);
    expect(el.matches(':state(opening)')).toBe(false);
  });

  test('exit() reports closing, then closed with no custom state', async () => {
    const el = await render();
    await el.presence.enter(show(el));
    const done = el.presence.exit(hide(el));
    expect(el.presence.status).toBe('closing');
    expect(el.matches(':state(closing)')).toBe(true);
    await expect(done).resolves.toBe(true);
    expect(el.presence.status).toBe('closed');
    expect(el.matches(':state(open)')).toBe(false);
    expect(el.matches(':state(closing)')).toBe(false);
  });

  test('a new cycle supersedes a running one', async () => {
    const el = await render();
    await el.presence.enter(show(el));
    const exit = el.presence.exit(hide(el));
    const enter = el.presence.enter(show(el));
    await expect(exit).resolves.toBe(false);
    await expect(enter).resolves.toBe(true);
    expect(el.presence.status).toBe('open');
  });

  test('does not wait under prefers-reduced-motion', async () => {
    const el = await render();
    vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true } as MediaQueryList);
    await el.presence.enter(show(el));
    const running = el.box.getAnimations().filter((a) => a instanceof CSSTransition);
    expect(running.map((a) => a.playState)).toEqual(['running']);
  });

  test('works without a target or internals, waiting on the host', async () => {
    const el = await render();
    const bare = new PresenceController(el);
    await expect(bare.enter(() => undefined)).resolves.toBe(true);
    expect(bare.status).toBe('open');
  });

  test('resets to closed and drops a pending cycle on disconnect', async () => {
    const el = await render();
    const done = el.presence.enter(show(el));
    el.remove();
    expect(el.presence.status).toBe('closed');
    await expect(done).resolves.toBe(false);
    el.presence.hostDisconnected();
    expect(el.presence.status).toBe('closed');
  });
});

describe('animationsFinished()', () => {
  test('ignores infinite animations', async () => {
    const el = await render();
    expect(el.box.getAnimations({ subtree: true }).length).toBeGreaterThan(0);
    await expect(animationsFinished(el.box)).resolves.toBeUndefined();
  });

  test('settles when an animation is cancelled', async () => {
    const el = await render();
    const animation = el.box.animate([{ opacity: 0 }, { opacity: 1 }], 10_000);
    const done = animationsFinished(el.box);
    animation.cancel();
    await expect(done).resolves.toBeUndefined();
  });
});
