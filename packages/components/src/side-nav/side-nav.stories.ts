// Storybook stories for ui-side-nav, ui-side-nav-group and ui-side-nav-item (TDD §22). Args,
// controls and API tables come from the Custom Elements Manifest. Each story is also an axe
// test. Testing Library queries do not cross shadow roots, so play functions find the hosts and
// assert on their shadow parts.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { html } from 'lit';
import { expect, fn, userEvent } from 'storybook/test';

import '../icon/define.js';
import './define.js';
import type { UiSideNav, UiSideNavGroup, UiSideNavItem } from './define.js';

const { args, argTypes, template } = getStorybookHelpers('ui-side-nav');

/** Links go to `#` targets, so clicking one in Storybook does not leave the story. */
const items = html`
  <ui-side-nav-item href="#home"><ui-icon slot="icon" name="home"></ui-icon>Home</ui-side-nav-item>
  <ui-side-nav-group label="Orders" expanded>
    <ui-icon slot="icon" name="folder"></ui-icon>
    <ui-side-nav-item href="#open" current>Open orders</ui-side-nav-item>
    <ui-side-nav-item href="#returns">Returns</ui-side-nav-item>
    <ui-side-nav-item href="#archive">Archive</ui-side-nav-item>
  </ui-side-nav-group>
  <ui-side-nav-group label="Customers">
    <ui-icon slot="icon" name="users"></ui-icon>
    <ui-side-nav-item href="#accounts">Accounts</ui-side-nav-item>
    <ui-side-nav-item href="#contacts">Contacts</ui-side-nav-item>
  </ui-side-nav-group>
  <ui-side-nav-item href="#reports"
    ><ui-icon slot="icon" name="file"></ui-icon>Reports</ui-side-nav-item
  >
  <ui-side-nav-item href="#settings"
    ><ui-icon slot="icon" name="settings"></ui-icon>Settings</ui-side-nav-item
  >
`;

const meta: Meta = {
  title: 'Navigation/Side navigation',
  component: 'ui-side-nav',
  args: { ...args, label: 'Main' },
  argTypes,
  render: (a) => html`<div style="max-inline-size: 16rem">${template(a, items)}</div>`,
};
export default meta;

type Story = StoryObj;

const nav = (root: HTMLElement) => root.querySelector<UiSideNav>('ui-side-nav')!;
const control = (el: UiSideNavItem | UiSideNavGroup) =>
  el.shadowRoot!.querySelector<HTMLElement>('[part="control"]')!;

/** Playground: change the controls. "Open orders" is the current page, inside an expanded group. */
export const Default: Story = {};

/** `collapsed`: a rail of icons; the names are the accessible names and the tooltips. */
export const Collapsed: Story = {
  args: { collapsed: true },
  play: async ({ canvasElement }) => {
    const el = nav(canvasElement);
    const home = el.querySelector<UiSideNavItem>('ui-side-nav-item')!;
    await home.updateComplete;
    await expect(home.matches(':state(rail)')).toBe(true);
    await expect(control(home)).toHaveAttribute('title', 'Home');
    await expect(control(home)).toHaveAccessibleName('Home');
  },
};

/**
 * A group is a disclosure: its button shows and hides its items and fires a cancelable
 * `ui-open` or `ui-close`. Setting `expanded` from code fires nothing.
 */
export const Groups: Story = {
  args: { onOpen: fn() },
  render: ({ onOpen }) => html`
    <div style="max-inline-size: 16rem" @ui-open=${onOpen as () => void}>
      <ui-side-nav label="Settings">
        <ui-side-nav-group label="Account">
          <ui-side-nav-item href="#profile">Profile</ui-side-nav-item>
          <ui-side-nav-item href="#security">Security</ui-side-nav-item>
        </ui-side-nav-group>
        <ui-side-nav-group label="Workspace">
          <ui-side-nav-item href="#members">Members</ui-side-nav-item>
          <ui-side-nav-group label="Billing">
            <ui-side-nav-item href="#plan">Plan</ui-side-nav-item>
            <ui-side-nav-item href="#invoices" current>Invoices</ui-side-nav-item>
          </ui-side-nav-group>
        </ui-side-nav-group>
      </ui-side-nav>
    </div>
  `,
  play: async ({ args, canvasElement }) => {
    const [account, workspace, billing] = [
      ...canvasElement.querySelectorAll<UiSideNavGroup>('ui-side-nav-group'),
    ];
    await userEvent.click(control(workspace!));
    await expect(workspace!.expanded).toBe(true);
    await expect(control(workspace!)).toHaveAttribute('aria-expanded', 'true');
    await expect(args.onOpen).toHaveBeenCalledOnce();
    billing!.expanded = true;
    await billing!.updateComplete;
    await expect(args.onOpen).toHaveBeenCalledOnce();
    await expect(account!.expanded).toBe(false);
  },
};

/** Without icons: the names alone, and long names end with an ellipsis. */
export const TextOnly: Story = {
  render: () => html`
    <div style="max-inline-size: 12rem">
      <ui-side-nav label="Documentation">
        <ui-side-nav-item href="#start" current>Getting started</ui-side-nav-item>
        <ui-side-nav-item href="#install"
          >Installation and configuration for every framework</ui-side-nav-item
        >
        <ui-side-nav-item href="#theming">Theming</ui-side-nav-item>
      </ui-side-nav>
    </div>
  `,
};

/** Right to left: icons on the right, nested items indented from the right. */
export const RTL: Story = {
  globals: { dir: 'rtl' },
  render: () => html`
    <div style="max-inline-size: 16rem">
      <ui-side-nav label="رئيسي">
        <ui-side-nav-item href="#home"
          ><ui-icon slot="icon" name="home"></ui-icon>الرئيسية</ui-side-nav-item
        >
        <ui-side-nav-group label="الطلبات" expanded>
          <ui-icon slot="icon" name="folder"></ui-icon>
          <ui-side-nav-item href="#open" current>الطلبات المفتوحة</ui-side-nav-item>
          <ui-side-nav-item href="#archive">الأرشيف</ui-side-nav-item>
        </ui-side-nav-group>
      </ui-side-nav>
    </div>
  `,
};
