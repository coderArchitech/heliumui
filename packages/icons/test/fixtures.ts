/**
 * Malicious and malformed SVGs, each with the issue code the validator must report.
 * Shared by validate.test.ts, pipeline.test.ts and check.test.ts.
 */
import type { IssueCode } from '../scripts/validate.ts';

const NS = 'xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"';
const svg = (inner: string, attrs = '') => `<svg ${NS}${attrs}>${inner}</svg>`;

export const SAFE = svg(
  '<path d="M4 12h16" stroke="currentColor"/>',
  ' fill="none" stroke-width="2"',
);

export interface Fixture {
  name: string;
  svg: string;
  code: IssueCode;
}

export const UNSAFE: readonly Fixture[] = [
  // Script execution
  { name: 'script element', svg: svg('<script>alert(1)</script>'), code: 'script' },
  {
    name: 'uppercase SCRIPT (the HTML parser lowercases it)',
    svg: svg('<SCRIPT>alert(1)</SCRIPT>'),
    code: 'script',
  },
  {
    name: 'prefixed svg:script',
    svg: svg('<svg:script xmlns:svg="http://www.w3.org/2000/svg">alert(1)</svg:script>'),
    code: 'forbidden-element',
  },
  {
    name: 'onload on the root',
    svg: svg('<path d="M0 0"/>', ' onload="alert(1)"'),
    code: 'event-handler',
  },
  {
    name: 'uppercase ONCLICK',
    svg: svg('<path d="M0 0" ONCLICK="alert(1)"/>'),
    code: 'event-handler',
  },
  { name: 'onbegin on a group', svg: svg('<g onbegin="alert(1)"/>'), code: 'event-handler' },
  {
    name: 'URL with the javascript: scheme in a value',
    svg: svg('<path d="M0 0" transform="javascript:alert(1)"/>'),
    code: 'javascript-url',
  },
  {
    name: 'entity-encoded javascript: URL',
    svg: svg('<path d="M0 0" transform="java&#115;cript:alert(1)"/>'),
    code: 'javascript-url',
  },
  // Embedded documents and markup
  {
    name: 'foreignObject with HTML',
    svg: svg(
      '<foreignObject><img xmlns="http://www.w3.org/1999/xhtml" src="x" onerror="alert(1)"/></foreignObject>',
    ),
    code: 'foreign-object',
  },
  { name: 'iframe', svg: svg('<iframe src="https://evil.example"/>'), code: 'external-reference' },
  {
    name: 'CDATA in title (mXSS through the HTML parser)',
    svg: svg('<title><![CDATA[><img src=x onerror=alert(1)>]]></title>'),
    code: 'cdata',
  },
  {
    name: 'escaped markup in title',
    svg: svg('<title>&lt;img src=x onerror=alert(1)&gt;</title>'),
    code: 'text',
  },
  { name: 'text element', svg: svg('<text>hello</text>'), code: 'forbidden-element' },
  { name: 'stray text', svg: svg('<g>hello</g>'), code: 'text' },
  // External references
  {
    name: 'use with an external href',
    svg: svg('<use href="https://evil.example/sprite.svg#a"/>'),
    code: 'external-reference',
  },
  {
    name: 'xlink:href on a path',
    svg: svg(
      '<path d="M0 0" xlink:href="https://evil.example"/>',
      ' xmlns:xlink="http://www.w3.org/1999/xlink"',
    ),
    code: 'external-reference',
  },
  {
    name: 'image with a data URL',
    svg: svg('<image href="data:image/svg+xml;base64,PHN2Zz4="/>'),
    code: 'external-reference',
  },
  {
    name: 'link with javascript:',
    svg: svg('<a href="javascript:alert(1)"><path d="M0 0"/></a>'),
    code: 'external-reference',
  },
  {
    name: 'feImage',
    svg: svg('<feImage href="https://evil.example/x.png"/>'),
    code: 'external-reference',
  },
  {
    name: 'src attribute',
    svg: svg('<path d="M0 0" src="https://evil.example"/>'),
    code: 'external-reference',
  },
  // CSS injection
  {
    name: 'style element with @import',
    svg: svg('<style>@import url(https://evil.example/x.css);</style>'),
    code: 'style',
  },
  {
    name: 'style attribute',
    svg: svg('<path d="M0 0" style="background:url(https://evil.example)"/>'),
    code: 'style',
  },
  {
    name: 'external url() in fill',
    svg: svg('<path d="M0 0" fill="url(https://evil.example/p.svg#g)"/>'),
    code: 'url',
  },
  {
    name: 'external url() in clip-path',
    svg: svg('<path d="M0 0" clip-path="url(https://evil.example/#c)"/>'),
    code: 'url',
  },
  {
    name: 'local url() outside clip-path',
    svg: svg('<path d="M0 0" fill="url(#p)"/>'),
    code: 'url',
  },
  {
    name: 'CSS smuggled into a colour',
    svg: svg('<path d="M0 0" fill="red;background:red"/>'),
    code: 'invalid-value',
  },
  {
    name: 'quote breaking out of an attribute',
    svg: svg('<path d="M0 0&quot; onload=&quot;alert(1)"/>'),
    code: 'invalid-value',
  },
  {
    name: 'markup characters in a value',
    svg: svg('<path d="M0 0" transform="rotate(1)&lt;/svg&gt;"/>'),
    code: 'invalid-value',
  },
  {
    name: 'unknown transform function',
    svg: svg('<path d="M0 0" transform="expression(alert(1))"/>'),
    code: 'invalid-value',
  },
  // Animation (can rewrite href or event attributes after load)
  {
    name: 'animate',
    svg: svg('<animate attributeName="href" to="javascript:alert(1)"/>'),
    code: 'animation',
  },
  { name: 'set', svg: svg('<set attributeName="onmouseover" to="alert(1)"/>'), code: 'animation' },
  // Parser attacks
  {
    name: 'DOCTYPE with entities (billion laughs)',
    svg: `<!DOCTYPE svg [<!ENTITY a "aaaaaaaaaa"><!ENTITY b "&a;&a;&a;&a;&a;">]>${svg('<path d="M0 0"/>')}`,
    code: 'doctype',
  },
  {
    name: 'external entity (XXE)',
    svg: `<!DOCTYPE svg [<!ENTITY x SYSTEM "file:///etc/passwd">]>${svg('<title>&x;</title>')}`,
    code: 'doctype',
  },
  {
    name: 'xml-stylesheet instruction',
    svg: `<?xml-stylesheet href="https://evil.example/x.css"?>${svg('<path d="M0 0"/>')}`,
    code: 'processing-instruction',
  },
  {
    name: 'malformed XML',
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M0 0"></svg>',
    code: 'parse-error',
  },
  {
    name: 'oversized file',
    svg: svg(`<path d="M0 0${' L1 1'.repeat(4000)}"/>`),
    code: 'too-large',
  },
  // Structure
  { name: 'nested svg', svg: svg(`<svg ${NS}><path d="M0 0"/></svg>`), code: 'root' },
  {
    name: 'root that is not svg',
    svg: '<g xmlns="http://www.w3.org/2000/svg"><path d="M0 0"/></g>',
    code: 'root',
  },
  {
    name: 'missing SVG namespace',
    svg: '<svg viewBox="0 0 24 24"><path d="M0 0"/></svg>',
    code: 'root',
  },
  {
    name: 'wrong grid',
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><path d="M0 0"/></svg>',
    code: 'view-box',
  },
  {
    name: 'unknown attribute',
    svg: svg('<path d="M0 0" class="x"/>'),
    code: 'forbidden-attribute',
  },
  {
    name: 'xml:base',
    svg: svg('<g xml:base="https://evil.example/"/>'),
    code: 'forbidden-attribute',
  },
];
