// Team management, an admin screen: a data grid of people with filters, sorting and
// selection; an invite dialog with a validated form; a details drawer (open a row with Enter
// or a double-click); and bulk actions on the selection, with a confirmation before removal.
import '@heliumui/ui/alert';
import '@heliumui/ui/avatar';
import '@heliumui/ui/badge';
import '@heliumui/ui/button';
import '@heliumui/ui/card';
import '@heliumui/ui/data-grid';
import '@heliumui/ui/description-list';
import '@heliumui/ui/dialog';
import '@heliumui/ui/drawer';
import '@heliumui/ui/input';
import '@heliumui/ui/menu';
import '@heliumui/ui/multi-select';
import '@heliumui/ui/select';
import '@heliumui/ui/stat';
import '@heliumui/ui/switch';
import '@heliumui/ui/textarea';

import type { ColumnDef } from '@heliumui/ui/data-grid';
import { confirm, type UiDialog } from '@heliumui/ui/dialog';
import type { MenuSelectDetail } from '@heliumui/ui/menu';
import { toast } from '@heliumui/ui/toast';
import { html, render } from 'lit';

import { frame, seeded } from '../setup.ts';

type Role = 'Owner' | 'Admin' | 'Editor' | 'Viewer';
type Status = 'Active' | 'Invited' | 'Suspended';
interface Person {
  id: string;
  name: string;
  email: string;
  role: Role;
  teams: string[];
  status: Status;
  lastActive: string;
  twoFactor: boolean;
}

const random = seeded(99);
const first = [
  'Amira',
  'Ben',
  'Chen',
  'Dalia',
  'Emil',
  'Fatima',
  'Gus',
  'Hana',
  'Ivan',
  'Jade',
  'Kofi',
  'Lena',
  'Mateo',
  'Nia',
  'Omar',
  'Priya',
  'Quinn',
  'Rosa',
  'Sven',
  'Tara',
  'Umar',
  'Vera',
  'Wen',
  'Yara',
];
const last = [
  'Haddad',
  'Okafor',
  'Novak',
  'Silva',
  'Larsen',
  'Rahman',
  'Ito',
  'Moreau',
  'Kowalski',
  'Mensah',
  'Fischer',
  'Costa',
];
const teams = ['Design', 'Engineering', 'Marketing', 'Sales', 'Support', 'Finance'];
const roles: Role[] = ['Owner', 'Admin', 'Editor', 'Viewer'];
const pick = <T>(xs: readonly T[]) => xs[Math.floor(random() * xs.length)]!;

let people: Person[] = first.flatMap((f, i) =>
  [0, 1].map((k) => {
    const name = `${f} ${last[(i + k * 5) % last.length]}`;
    const status: Status = random() < 0.1 ? 'Invited' : random() < 0.06 ? 'Suspended' : 'Active';
    return {
      id: `u${i}${k}`,
      name,
      email: `${name.toLowerCase().replace(' ', '.')}@acme.example`,
      role:
        i === 0 && k === 0
          ? 'Owner'
          : pick(['Admin', 'Editor', 'Editor', 'Viewer', 'Viewer'] as const),
      teams: [...new Set([pick(teams), ...(random() < 0.3 ? [pick(teams)] : [])])],
      status,
      lastActive: new Date(Date.UTC(2026, 11, 30) - Math.floor(random() * 60) * 86_400_000)
        .toISOString()
        .slice(0, 10),
      twoFactor: random() < 0.75,
    };
  }),
);

const statusBadge: Record<Status, string> = {
  Active: 'success',
  Invited: 'info',
  Suspended: 'warning',
};
const date = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});
const initials = (name: string) =>
  name
    .split(' ')
    .map((p) => p[0])
    .join('');

const columns: ColumnDef<Person>[] = [
  {
    id: 'name',
    header: 'Name',
    width: 240,
    filter: 'text',
    pinned: 'start',
    cell: (p) =>
      html`<span class="ex-person">
        <ui-avatar size="sm" initials=${initials(p.name)}></ui-avatar>${p.name}
      </span>`,
  },
  { id: 'email', header: 'Email', width: 280, filter: 'text' },
  { id: 'role', header: 'Role', width: 120, filter: 'set' },
  { id: 'teams', header: 'Teams', width: 200, accessor: (p) => p.teams.join(', '), filter: 'text' },
  {
    id: 'status',
    header: 'Status',
    width: 130,
    filter: 'set',
    cell: (p) => html`<ui-badge variant=${statusBadge[p.status]}>${p.status}</ui-badge>`,
  },
  {
    id: 'lastActive',
    header: 'Last active',
    width: 140,
    filter: 'date',
    format: (v) => date.format(Date.parse(v as string)),
  },
  { id: 'twoFactor', header: '2FA', width: 90, align: 'center', format: (v) => (v ? 'On' : 'Off') },
];

let selected: string[] = [];
let detail: Person | undefined;
let inviteError = '';

const dialog = () => document.querySelector<UiDialog>('#invite')!;

function setRole(ids: string[], role: Role) {
  people = people.map((p) => (ids.includes(p.id) && p.role !== 'Owner' ? { ...p, role } : p));
  update();
  toast({
    message: `Role changed to ${role} for ${ids.length} ${ids.length === 1 ? 'person' : 'people'}.`,
    variant: 'success',
  });
}

async function remove(ids: string[]) {
  const names = people.filter((p) => ids.includes(p.id)).map((p) => p.name);
  const ok = await confirm({
    label: ids.length === 1 ? `Remove ${names[0]}?` : `Remove ${ids.length} people?`,
    message: 'They lose access to every workspace right away. You can invite them again later.',
    confirmLabel: 'Remove',
    danger: true,
  });
  if (!ok) return;
  const before = people;
  people = people.filter((p) => !ids.includes(p.id) || p.role === 'Owner');
  selected = [];
  detail = undefined;
  update();
  toast({
    message: `${ids.length === 1 ? names[0] : `${ids.length} people`} removed.`,
    action: {
      label: 'Undo',
      onClick: () => {
        people = before;
        update();
      },
    },
  });
}

function invite(form: HTMLFormElement) {
  const data = new FormData(form);
  const email = String(data.get('email') ?? '')
    .trim()
    .toLowerCase();
  if (people.some((p) => p.email === email)) {
    inviteError = `${email} is already in the team.`;
    update();
    return;
  }
  const name = email
    .split('@')[0]!
    .replace(/[._-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
  people = [
    {
      id: `n${Date.now()}`,
      name,
      email,
      role: (data.get('role') as Role) || 'Viewer',
      teams: data.getAll('teams').map(String),
      status: 'Invited',
      lastActive: '2026-12-30',
      twoFactor: false,
    },
    ...people,
  ];
  inviteError = '';
  dialog().open = false;
  form.reset();
  update();
  toast({ message: `Invitation sent to ${email}.`, variant: 'success' });
}

function inviteDialog() {
  return html`<ui-dialog
    id="invite"
    label="Invite people"
    @ui-close=${() => {
      inviteError = '';
      update();
    }}
  >
    <form
      id="invite-form"
      class="ex-stack"
      @submit=${(e: SubmitEvent) => {
        e.preventDefault();
        invite(e.target as HTMLFormElement);
      }}
    >
      ${inviteError ? html`<ui-alert variant="danger">${inviteError}</ui-alert>` : null}
      <ui-input
        name="email"
        type="email"
        label="Email"
        autocomplete="off"
        required
        placeholder="name@acme.example"
      ></ui-input>
      <ui-select
        name="role"
        label="Role"
        value="Viewer"
        hint="Admins can invite people and change roles."
      >
        ${roles.filter((r) => r !== 'Owner').map((r) => html`<ui-option value=${r}>${r}</ui-option>`)}
      </ui-select>
      <ui-multi-select
        name="teams"
        label="Teams"
        placeholder="Type to search"
        .options=${teams.map((t) => ({ value: t, label: t }))}
      ></ui-multi-select>
      <ui-textarea
        name="message"
        label="Personal message"
        hint="Optional. Added to the invitation email."
        rows="3"
        maxlength="300"
      ></ui-textarea>
    </form>
    <div slot="footer">
      <ui-button @click=${() => (dialog().open = false)}>Cancel</ui-button>
      <ui-button variant="primary" type="submit" form="invite-form">Send invitation</ui-button>
    </div>
  </ui-dialog>`;
}

function detailsDrawer() {
  const p = detail;
  return html`<ui-drawer
    id="details"
    label=${p?.name ?? 'Person'}
    light-dismiss
    ?open=${!!p}
    @ui-close=${() => {
      detail = undefined;
    }}
  >
    ${
      p
        ? html`<div class="ex-stack">
              <div class="ex-person ex-person-lg">
                <ui-avatar size="lg" initials=${initials(p.name)}></ui-avatar>
                <div>
                  <strong>${p.name}</strong>
                  <div class="ex-muted">${p.email}</div>
                </div>
              </div>
              <ui-description-list orientation="vertical">
                <dt>Status</dt>
                <dd><ui-badge variant=${statusBadge[p.status]}>${p.status}</ui-badge></dd>
                <dt>Teams</dt>
                <dd>${p.teams.join(', ') || 'None'}</dd>
                <dt>Last active</dt>
                <dd>${date.format(Date.parse(p.lastActive))}</dd>
              </ui-description-list>
              <ui-select
                label="Role"
                .value=${p.role}
                ?disabled=${p.role === 'Owner'}
                hint=${p.role === 'Owner' ? 'Transfer ownership in the billing settings.' : ''}
                @change=${(e: Event) => setRole([p.id], (e.target as HTMLInputElement).value as Role)}
              >
                ${roles.map((r) => html`<ui-option value=${r} ?disabled=${r === 'Owner'}>${r}</ui-option>`)}
              </ui-select>
              <ui-switch
                label="Require two-factor sign-in"
                hint="They are asked to set it up at their next sign-in."
                .checked=${p.twoFactor}
                @change=${(e: Event) => {
                  const on = (e.target as HTMLInputElement).checked;
                  people = people.map((x) => (x.id === p.id ? { ...x, twoFactor: on } : x));
                  detail = people.find((x) => x.id === p.id);
                  update();
                }}
              ></ui-switch>
            </div>
            <div slot="footer">
              <ui-button
                variant="danger"
                ?disabled=${p.role === 'Owner'}
                @click=${() => remove([p.id])}
                >Remove from team</ui-button
              >
            </div>`
        : null
    }
  </ui-drawer>`;
}

function update() {
  const active = people.filter((p) => p.status === 'Active').length;
  const pending = people.filter((p) => p.status === 'Invited').length;
  const no2fa = people.filter((p) => !p.twoFactor && p.status === 'Active').length;
  render(
    html`<div class="ex-page-head">
        <div>
          <h1>Team</h1>
          <p>People in the Acme workspace and what they can do.</p>
        </div>
        <ui-button variant="primary" @click=${() => (dialog().open = true)}>
          <ui-icon slot="prefix" name="plus"></ui-icon>Invite people
        </ui-button>
      </div>
      <div class="ex-kpis">
        <ui-card
          ><ui-stat
            label="Members"
            value=${String(people.length)}
            hint=${`${active} active`}
          ></ui-stat
        ></ui-card>
        <ui-card
          ><ui-stat
            label="Pending invitations"
            value=${String(pending)}
            hint="expire after 7 days"
          ></ui-stat
        ></ui-card>
        <ui-card
          ><ui-stat
            label="Seats left"
            value=${String(Math.max(0, 60 - people.length))}
            hint="of 60 on the Business plan"
          ></ui-stat
        ></ui-card>
        <ui-card
          ><ui-stat
            label="Without 2FA"
            value=${String(no2fa)}
            sentiment=${no2fa ? 'negative' : 'neutral'}
            hint="active members"
          ></ui-stat
        ></ui-card>
      </div>
      <ui-card>
        <div slot="header" class="ex-split">
          <h2 aria-live="polite">${selected.length ? `${selected.length} selected` : 'Members'}</h2>
          <div class="ex-row">
            <ui-menu
              label="Change role"
              @ui-select=${(e: CustomEvent<MenuSelectDetail>) => setRole(selected, e.detail.value as Role)}
            >
              <ui-button slot="trigger" size="sm" ?disabled=${!selected.length}>
                Change role<ui-icon slot="suffix" name="chevron-down"></ui-icon>
              </ui-button>
              ${roles.filter((r) => r !== 'Owner').map((r) => html`<ui-menu-item value=${r}>${r}</ui-menu-item>`)}
            </ui-menu>
            <ui-button
              size="sm"
              variant="danger"
              ?disabled=${!selected.length}
              @click=${() => remove(selected)}
            >
              <ui-icon slot="prefix" name="trash"></ui-icon>Remove
            </ui-button>
          </div>
        </div>
        <p class="ex-muted ex-hint">
          Filter from the column headers. Press Enter on a row, or double-click it, to see the
          person's details.
        </p>
        <ui-data-grid
          label="Members"
          selection="multiple"
          resizable
          class="ex-team-grid"
          .columns=${columns}
          .rows=${people}
          .selected=${selected}
          .sort=${[{ id: 'name', direction: 'asc' }]}
          @ui-selection-change=${(e: CustomEvent<{ selected: string[] }>) => {
            selected = e.detail.selected;
            update();
          }}
          @ui-row-activate=${(e: CustomEvent<{ row: Person }>) => {
            detail = e.detail.row;
            update();
          }}
        ></ui-data-grid>
      </ui-card>
      ${inviteDialog()} ${detailsDrawer()}`,
    document.getElementById('page')!,
  );
}

frame();
update();
