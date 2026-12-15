'use client';
import { useState, version } from 'react';
import {
  Alert,
  Button,
  Checkbox,
  Dialog,
  Drawer,
  Input,
  Menu,
  MenuItem,
  Popover,
  Tooltip,
} from '@heliumui/react';
import { confirm } from '@heliumui/ui/dialog';
import { toast } from '@heliumui/ui/toast';

/**
 * Scenario `/scenarios/overlays` (e2e/README.md): a `Popover` whose `open` property is bound to
 * state (set from its `onUiOpen`/`onUiClose` events, and from code by two buttons), and a
 * `Tooltip` on a button, a `Menu` whose checkbox item's `checked` is bound to state (set from
 * `onUiSelect`), a `Dialog` whose `open` is bound to state, a non-modal `Drawer` whose `open` is
 * bound to state, `confirm()`, `toast()` (with an
 * action, and from inside the open dialog), and a dismissible `Alert` whose `hidden` is bound to state, with every user
 * event logged. Shared by the Vite (React 18 and 19) and Next.js builds.
 */
export function Overlays() {
  const [open, setOpen] = useState(false);
  const [alertShown, setAlertShown] = useState(true);
  const [grid, setGrid] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [confirmed, setConfirmed] = useState('');
  const [toastResult, setToastResult] = useState('');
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
      <section className="actions">
        <Button type="button" onClick={() => setDialogOpen(true)}>
          Edit profile
        </Button>
        <Dialog
          label="Edit profile"
          open={dialogOpen}
          onUiClose={(e) => {
            setDialogOpen(false);
            log(`dialog-close:${e.detail.source}`);
          }}
        >
          <p>Changes apply to every project.</p>
          <Input label="Display name"></Input>
          <Button slot="footer" onClick={() => toast({ message: 'Draft saved', duration: 0 })}>
            Save draft
          </Button>
          <Button slot="footer" variant="primary" onClick={() => setDialogOpen(false)}>
            Save
          </Button>
        </Dialog>
        <Button
          type="button"
          onClick={async () =>
            setConfirmed(
              String(
                await confirm({
                  label: 'Delete project?',
                  message: 'You cannot undo this.',
                  confirmLabel: 'Delete',
                  danger: true,
                }),
              ),
            )
          }
        >
          Delete project
        </Button>
        <Button
          type="button"
          onClick={() =>
            toast({
              message: 'Project archived',
              action: { label: 'Undo', onClick: () => setToastResult('undo') },
            })
          }
        >
          Archive project
        </Button>
      </section>
      <section className="actions">
        <Button type="button" onClick={() => setDrawerOpen(true)}>
          Order details
        </Button>
        <Drawer
          label="Order details"
          nonModal
          open={drawerOpen}
          onUiClose={(e) => {
            setDrawerOpen(false);
            log(`drawer-close:${e.detail.source}`);
          }}
        >
          <p>Order 1042 ships tomorrow.</p>
          <Checkbox label="Gift wrap"></Checkbox>
          <Button slot="footer" variant="primary" onClick={() => setDrawerOpen(false)}>
            Done
          </Button>
        </Drawer>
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
        <dt>Dialog open (bound)</dt>
        <dd>
          <output data-testid="dialog-open">{String(dialogOpen)}</output>
        </dd>
        <dt>Drawer open (bound)</dt>
        <dd>
          <output data-testid="drawer-open">{String(drawerOpen)}</output>
        </dd>
        <dt>Confirm result</dt>
        <dd>
          <output data-testid="confirm-result">{confirmed}</output>
        </dd>
        <dt>Toast action</dt>
        <dd>
          <output data-testid="toast-result">{toastResult}</output>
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
