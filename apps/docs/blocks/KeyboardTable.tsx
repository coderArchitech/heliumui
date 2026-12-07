import { findElement, type KeyboardEntry } from './lib/manifest.ts';
import { manifest } from './data.ts';
import './blocks.css';

export interface KeyboardTableProps {
  /** Read the keyboard map the manifest records for this element (`keyboardMap`). */
  tag?: string;
  /** Or pass the exported map itself, for example `tabsKeyboard`. */
  map?: readonly KeyboardEntry[];
}

const KEY_NAMES: Record<string, string> = { ' ': 'Space' };

/** The component's keyboard map as a table (TDD §12): the same data the code and tests use. */
export function KeyboardTable({ tag, map }: KeyboardTableProps) {
  const entries =
    map ?? (tag ? findElement(manifest, tag)?.element.keyboardMap?.entries : undefined);
  if (!entries || entries.length === 0) {
    return <p className="hb-empty">No keyboard interaction beyond standard Tab focus.</p>;
  }
  return (
    <table className="hb-table">
      <caption>Keyboard</caption>
      <thead>
        <tr>
          <th scope="col">Keys</th>
          <th scope="col">Action</th>
        </tr>
      </thead>
      <tbody>
        {entries.map((entry) => (
          <tr key={`${entry.keys.join('|')}:${entry.action}`}>
            <td>
              {entry.keys.map((key, i) => (
                <span key={key}>
                  {i > 0 && ' or '}
                  {(key.length > 1 ? key.split('+') : [key]).map((part, j) => (
                    <span key={part}>
                      {j > 0 && '+'}
                      <kbd>{KEY_NAMES[part] ?? part}</kbd>
                    </span>
                  ))}
                </span>
              ))}
            </td>
            <td>{entry.action}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
