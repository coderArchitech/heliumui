import type { ReactNode } from 'react';

import { describe, findElement, isPublicMember, type ElementDoc } from './lib/manifest.ts';
import { manifest } from './data.ts';
import './blocks.css';

const code = (text: string | undefined) => (text ? <code>{text}</code> : null);

interface Column<T> {
  label: string;
  cell: (row: T) => ReactNode;
}

function Table<T>({
  caption,
  rows,
  columns,
}: {
  caption: string;
  rows: T[];
  columns: Column<T>[];
}) {
  if (rows.length === 0) return null;
  return (
    <table className="hb-table">
      <caption>{caption}</caption>
      <thead>
        <tr>
          {columns.map((c) => (
            <th scope="col" key={c.label}>
              {c.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, i) => (
          <tr key={i}>
            {columns.map((c) => (
              <td key={c.label}>{c.cell(row)}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const deprecated = (d: boolean | string | undefined) =>
  d ? <strong> Deprecated{typeof d === 'string' ? `: ${d}` : ''}.</strong> : null;

/** Every public API table for one element, from the Custom Elements Manifest (TDD §14, §22). */
export function ApiTables({ tag }: { tag: string }) {
  const info = findElement(manifest, tag);
  if (!info)
    return <p className="hb-empty">{`<${tag}> is not in the Custom Elements Manifest.`}</p>;
  const el: ElementDoc = info.element;
  const members = (el.members ?? []).filter(isPublicMember);
  const fields = members.filter((m) => m.kind === 'field');
  const methods = members.filter((m) => m.kind === 'method');
  const name = (n: string) => <code>{n === '' ? '(default)' : n}</code>;

  return (
    <div>
      <Table
        caption="Properties"
        rows={fields}
        columns={[
          { label: 'Property', cell: (m) => code(m.name) },
          {
            label: 'Attribute',
            cell: (m) =>
              m.attribute ? (
                <>
                  {code(m.attribute)}
                  {m.reflects ? ' (reflects)' : ''}
                </>
              ) : (
                '–'
              ),
          },
          { label: 'Type', cell: (m) => code(m.type?.text) },
          { label: 'Default', cell: (m) => code(m.default) },
          {
            label: 'Description',
            cell: (m) => (
              <>
                {describe(m)}
                {m.readonly ? ' Read-only.' : ''}
                {deprecated(m.deprecated)}
              </>
            ),
          },
        ]}
      />
      <Table
        caption="Attributes"
        rows={el.attributes ?? []}
        columns={[
          { label: 'Attribute', cell: (a) => code(a.name) },
          { label: 'Property', cell: (a) => code(a.fieldName) },
          { label: 'Type', cell: (a) => code(a.type?.text) },
          { label: 'Default', cell: (a) => code(a.default) },
        ]}
      />
      <Table
        caption="Events"
        rows={el.events ?? []}
        columns={[
          { label: 'Event', cell: (e) => code(e.name) },
          { label: 'Type', cell: (e) => code(e.type?.text) },
          { label: 'Description', cell: (e) => describe(e) },
        ]}
      />
      <Table
        caption="Slots"
        rows={el.slots ?? []}
        columns={[
          { label: 'Slot', cell: (s) => name(s.name) },
          { label: 'Description', cell: (s) => describe(s) },
        ]}
      />
      <Table
        caption="CSS parts"
        rows={el.cssParts ?? []}
        columns={[
          { label: 'Part', cell: (p) => code(p.name) },
          { label: 'Description', cell: (p) => describe(p) },
        ]}
      />
      <Table
        caption="CSS custom properties"
        rows={el.cssProperties ?? []}
        columns={[
          { label: 'Property', cell: (p) => code(p.name) },
          { label: 'Default', cell: (p) => code(p.default) },
          { label: 'Description', cell: (p) => describe(p) },
        ]}
      />
      <Table
        caption="Custom states"
        rows={el.cssStates ?? []}
        columns={[
          { label: 'State', cell: (s) => code(`:state(${s.name})`) },
          { label: 'Description', cell: (s) => describe(s) },
        ]}
      />
      <Table
        caption="Methods"
        rows={methods}
        columns={[
          {
            label: 'Method',
            cell: (m) =>
              code(
                `${m.name}(${(m.parameters ?? []).map((p) => `${p.name}${p.optional ? '?' : ''}: ${p.type?.text ?? 'unknown'}`).join(', ')}): ${m.return?.type?.text ?? 'void'}`,
              ),
          },
          {
            label: 'Description',
            cell: (m) => (
              <>
                {describe(m)}
                {deprecated(m.deprecated)}
              </>
            ),
          },
        ]}
      />
      {el.model ? (
        <p>
          Two-way binding (<code>@model</code>): property {code(el.model.property)}, updated on{' '}
          {code(el.model.event)}.
        </p>
      ) : null}
    </div>
  );
}
