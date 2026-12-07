'use client';
import { useState, version } from 'react';
import { Alert, Button, Menu, MenuItem, Popover, Tooltip } from '@heliumui/react';

/**
 * Scenario `/scenarios/overlays` (e2e/README.md): a `Popover` whose `open` property is bound to
 * state (set from its `onUiOpen`/`onUiClose` events, and from code by two buttons), and a
 * `Tooltip` on a button, a `Menu` whose checkbox item's `checked` is bound to state (set from
 * `onUiSelect`), and a dismissible `Alert` whose `hidden` is bound to state, with every user
 * event logged. Shared by the Vite (React 18 and 19) and Next.js builds.
 */
export function Overlays() {
  const [open, setOpen] = useState(false);
  const [alertShown, setAlertShown] = useState(true);
  const [grid, setGrid] = useState(false);
  const [events, setEvents] = useState<string[]>([]);
  const log = (event: string) => setEvents((list) => [...list, event]);

  return (
    <>
      <h1>Overlays</h1>
      <p data-testid="framework">React {version}</p>
      <section className="actions">
        <Popover
          label="Filters"
          open={open}
          onUiOpen={() => {
            setOpen(true);
            log('ui-open');
          }}
          onUiClose={(e) => {
            setOpen(false);
            log(`ui-close:${e.detail.source}`);
          }}
        >
          <Button slot="trigger">Filters</Button>
          <p>Show only open orders.</p>
          <Button type="button" onClick={() => setOpen(false)}>
            Apply
          </Button>
        </Popover>
        <Button type="button" onClick={() => setOpen(true)}>
          Open from code
        </Button>
        <Tooltip
          content="Download the table as CSV"
          onUiOpen={() => log('tooltip-open')}
          onUiClose={(e) => log(`tooltip-close:${e.detail.source}`)}
        >
          <Button slot="trigger">Export</Button>
        </Tooltip>
        <Menu
          onUiSelect={(e) => {
            if (e.detail.value === 'grid') setGrid(!!e.detail.checked);
            log(`menu-select:${e.detail.value}`);
          }}
        >
          <Button slot="trigger">Actions</Button>
          <MenuItem value="rename">Rename</MenuItem>
          <MenuItem type="checkbox" value="grid" checked={grid}>
            Show grid
          </MenuItem>
          <MenuItem value="share">
            Share
            <MenuItem slot="submenu" value="email">
              Email
            </MenuItem>
            <MenuItem slot="submenu" value="link">
              Copy link
            </MenuItem>
          </MenuItem>
        </Menu>
      </section>
      <Alert
        variant="danger"
        label="Export failed"
        dismissible
        hidden={!alertShown}
        onUiClose={() => {
          setAlertShown(false);
          log('alert-close');
        }}
      >
        The server did not answer.
      </Alert>
      <Button type="button" onClick={() => setAlertShown(true)}>
        Show alert
      </Button>
      <dl>
        <dt>Popover open (bound)</dt>
        <dd>
          <output data-testid="popover-open">{String(open)}</output>
        </dd>
        <dt>Grid shown (bound)</dt>
        <dd>
          <output data-testid="grid-shown">{String(grid)}</output>
        </dd>
        <dt>Alert shown (bound)</dt>
        <dd>
          <output data-testid="alert-shown">{String(alertShown)}</output>
        </dd>
        <dt>Events</dt>
        <dd>
          <output data-testid="event-log">{events.join(' ')}</output>
        </dd>
      </dl>
    </>
  );
}
