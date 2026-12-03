import {
  contrastFor,
  contrastSummary,
  filterTokens,
  hexIn,
  modesOf,
  valueIn,
  type TokenDoc,
  type TokenFilter,
} from './lib/tokens.ts';
import { tokensDocs } from './data.ts';
import './blocks.css';

export interface TokenTableProps extends TokenFilter {
  /** Table caption; defaults to the prefix. */
  caption?: string;
  /** Show the contrast results where these tokens are the foreground (colour tokens only). */
  contrast?: boolean;
}

const MODE_LABELS: Record<string, string> = { 'high-contrast': 'High contrast' };
const label = (mode: string) => MODE_LABELS[mode] ?? mode.charAt(0).toUpperCase() + mode.slice(1);

function Value({ token, mode }: { token: TokenDoc; mode?: string }) {
  const value = valueIn(token, mode);
  if (token.type !== 'color') return <code>{value}</code>;
  const hex = hexIn(token, mode);
  return (
    <span className="hb-swatch-cell">
      <span className="hb-swatch" style={{ background: value }} aria-hidden="true" />
      <code>{hex ?? value}</code>
    </span>
  );
}

/**
 * Tokens from `@heliumui/tokens/tokens.docs.json` with live swatches (one column per theme or
 * density when the tokens vary by mode) and, for text and UI colours, contrast ratios (TDD §6, §22).
 */
export function TokenTable({ prefix, tier, type, caption, contrast = true }: TokenTableProps) {
  const tokens = filterTokens(tokensDocs, { prefix, tier, type });
  if (tokens.length === 0) {
    return (
      <p className="hb-empty">{`No tokens match ${prefix ?? tier ?? type ?? 'this filter'}.`}</p>
    );
  }
  const modes = modesOf(tokensDocs, tokens);
  const showContrast = contrast && tokens.some((t) => contrastFor(tokensDocs, t.path).length > 0);
  return (
    <table className="hb-table">
      <caption>{caption ?? prefix ?? 'Tokens'}</caption>
      <thead>
        <tr>
          <th scope="col">Token</th>
          {modes.length > 0 ? (
            modes.map((m) => (
              <th scope="col" key={m}>
                {label(m)}
              </th>
            ))
          ) : (
            <th scope="col">Value</th>
          )}
          {showContrast ? <th scope="col">Lowest contrast per theme</th> : null}
        </tr>
      </thead>
      <tbody>
        {tokens.map((token) => (
          <tr key={token.path}>
            <th scope="row">
              <code>{token.name}</code>
              {token.description ? <div>{token.description}</div> : null}
            </th>
            {modes.length > 0 ? (
              modes.map((m) => (
                <td key={m}>
                  <Value token={token} mode={m} />
                </td>
              ))
            ) : (
              <td>
                <Value token={token} />
              </td>
            )}
            {showContrast ? (
              <td>
                <ul className="hb-contrast">
                  {contrastSummary(tokensDocs, token.path).map((c) => (
                    <li key={c.theme} className={c.pass ? 'hb-pass' : 'hb-fail'}>
                      {`${label(c.theme)}: ${c.worst.ratio.toFixed(2)}:1 (min ${c.worst.min}) on ${c.worst.bg.replace(/^color\./, '')}${c.pass ? '' : ' FAIL'}`}
                    </li>
                  ))}
                </ul>
              </td>
            ) : null}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
