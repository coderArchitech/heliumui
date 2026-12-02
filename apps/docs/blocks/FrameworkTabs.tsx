import { useId, useRef, useState, type KeyboardEvent } from 'react';
import { Source, useOf } from '@storybook/addon-docs/blocks';

import { FRAMEWORKS, frameworkCode, type Framework } from './lib/framework-code.ts';
import { findElement } from './lib/manifest.ts';
import { manifest } from './data.ts';
import './blocks.css';

export interface FrameworkTabsProps {
  tag: string;
  /** Story whose args to show; defaults to the page's primary story (`<Meta of>`). */
  of?: Parameters<typeof useOf>[0];
  /** Overrides or adds args. */
  args?: Record<string, unknown>;
  /** Default-slot content; defaults to the story's `default-slot` arg. */
  content?: string;
}

function useStoryArgs(of: FrameworkTabsProps['of']): Record<string, unknown> {
  try {
    const resolved = useOf(of ?? 'story', ['story']);
    return resolved.story.initialArgs ?? {};
  } catch {
    // An unattached page (no <Meta of>) and no `of`: show the element's defaults.
    return {};
  }
}

/** The story as HTML, React, Angular and Vue code (TDD §22), as an APG tabs widget. */
export function FrameworkTabs({ tag, of, args, content }: FrameworkTabsProps) {
  const storyArgs = useStoryArgs(of);
  const [selected, setSelected] = useState<Framework>('html');
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const id = useId();
  const info = findElement(manifest, tag);
  if (!info)
    return <p className="hb-empty">{`<${tag}> is not in the Custom Elements Manifest.`}</p>;

  const code = frameworkCode({
    tag,
    dir: info.dir,
    element: info.element,
    args: { ...storyArgs, ...args },
    content,
  });

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const index = FRAMEWORKS.findIndex((f) => f.id === selected);
    const rtl = getComputedStyle(event.currentTarget).direction === 'rtl';
    const step: Record<string, number> = {
      ArrowRight: rtl ? -1 : 1,
      ArrowLeft: rtl ? 1 : -1,
      Home: -index,
      End: FRAMEWORKS.length - 1 - index,
    };
    if (!(event.key in step)) return;
    event.preventDefault();
    const next = (index + step[event.key]! + FRAMEWORKS.length) % FRAMEWORKS.length;
    setSelected(FRAMEWORKS[next]!.id);
    tabs.current[next]?.focus();
  };

  return (
    <div className="hb-tabs">
      <div role="tablist" aria-label="Framework" onKeyDown={onKeyDown}>
        {FRAMEWORKS.map((f, i) => (
          <button
            key={f.id}
            ref={(el) => {
              tabs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`${id}-tab-${f.id}`}
            aria-selected={selected === f.id}
            aria-controls={`${id}-panel-${f.id}`}
            tabIndex={selected === f.id ? 0 : -1}
            onClick={() => setSelected(f.id)}
          >
            {f.label}
          </button>
        ))}
      </div>
      {FRAMEWORKS.map((f) => (
        <div
          key={f.id}
          role="tabpanel"
          id={`${id}-panel-${f.id}`}
          aria-labelledby={`${id}-tab-${f.id}`}
          hidden={selected !== f.id}
        >
          {selected === f.id ? (
            <Source code={code[f.id]} language={f.language as 'html'} dark />
          ) : null}
        </div>
      ))}
    </div>
  );
}
