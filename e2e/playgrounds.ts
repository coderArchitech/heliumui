/**
 * The playgrounds the e2e suite runs against (TDD §15 matrix, §21): one Playwright project per
 * framework build, each served from its production build on a fixed port. Build them first with
 * `pnpm turbo run build --filter=./apps/playground-*`.
 */
export interface Playground {
  /** Playwright project name (TDD §21). */
  name: string;
  /** Workspace app that builds it. */
  app: string;
  port: number;
  /** Serves the built app; runs in the repo root. */
  command: string;
  env?: Record<string, string>;
}

/**
 * The strict policy from TDD §26 for the plain-HTML page. Lit's Trusted Types policy is
 * `lit-html`; the only other one is `heliumui-icons`, ui-icon's SVG parser. jsDelivr stays
 * allowed for published pages.
 */
export const CSP = [
  "default-src 'self'",
  "script-src 'self' https://cdn.jsdelivr.net",
  "style-src 'self' https://cdn.jsdelivr.net",
  "img-src 'self' data:",
  "require-trusted-types-for 'script'",
  'trusted-types lit-html heliumui-icons',
  'report-uri /csp-report',
].join('; ');

const serve = (dir: string, port: number, extra = '') =>
  `node e2e/serve.ts ${dir} ${port}${extra ? ` ${extra}` : ''}`;

export const PLAYGROUNDS: Playground[] = [
  {
    name: 'react19',
    app: 'playground-react',
    port: 4201,
    command: 'pnpm --dir apps/playground-react exec vite preview',
  },
  {
    name: 'react18',
    app: 'playground-react',
    port: 4202,
    command: 'pnpm --dir apps/playground-react exec vite preview --mode react18',
  },
  {
    name: 'next',
    app: 'playground-react',
    port: 4203,
    command: 'pnpm --dir apps/playground-react exec next start -p 4203 -H 127.0.0.1',
    env: { NEXT_TELEMETRY_DISABLED: '1' },
  },
  {
    name: 'angular',
    app: 'playground-angular',
    port: 4205,
    command: serve('apps/playground-angular/dist/zone/browser', 4205),
  },
  {
    name: 'angular-zoneless',
    app: 'playground-angular',
    port: 4204,
    command: serve('apps/playground-angular/dist/zoneless/browser', 4204),
  },
  {
    name: 'vue',
    app: 'playground-vue',
    port: 4206,
    command: 'pnpm --dir apps/playground-vue exec vite preview',
  },
  {
    name: 'nuxt',
    app: 'playground-vue',
    port: 4207,
    command: 'node apps/playground-vue/.output/server/index.mjs',
    env: { PORT: '4207', HOST: '127.0.0.1', NUXT_TELEMETRY_DISABLED: '1' },
  },
  {
    name: 'html-cdn',
    app: 'playground-html',
    port: 4208,
    command: serve(
      'apps/playground-html',
      4208,
      [
        `--header "Content-Security-Policy: ${CSP}"`,
        '--mount /cdn/ui/dist/=packages/components/dist',
        '--mount /cdn/ui/cdn/=packages/components/cdn',
        '--mount /cdn/tokens/=packages/tokens/dist',
        '--route /scenarios/pilot-form=scenarios/pilot-form.html',
        '--route /scenarios/settings-form=scenarios/settings-form.html',
        '--route /scenarios/overlays=scenarios/overlays.html',
        '--route /scenarios/data-grid=scenarios/data-grid.html',
        '--route /scenarios/date-form=scenarios/date-form.html',
        '--route /scenarios/order-form=scenarios/order-form.html',
        '--route /scenarios/icons=scenarios/icons.html',
        '--reports',
      ].join(' '),
    ),
  },
];

/** Projects named with `--project` (all when none), so only their servers start. */
export function selectedProjects(argv: string[]): Set<string> {
  const names: string[] = [];
  argv.forEach((arg, i) => {
    if (arg === '--project' && argv[i + 1]) names.push(argv[i + 1]!);
    else if (arg.startsWith('--project=')) names.push(arg.slice('--project='.length));
  });
  return new Set(
    names.length ? names.flatMap((n) => n.split(',')) : PLAYGROUNDS.map((p) => p.name),
  );
}

/** `node e2e/playgrounds.ts serve <project>`: serves one built playground, as the suite does. */
if (import.meta.url === `file://${process.argv[1]}`) {
  const { spawn } = await import('node:child_process');
  const { fileURLToPath } = await import('node:url');
  const [command, name] = process.argv.slice(2);
  const playground = PLAYGROUNDS.find((p) => p.name === name);
  if (command !== 'serve' || !playground) {
    throw new Error(
      `usage: node e2e/playgrounds.ts serve <${PLAYGROUNDS.map((p) => p.name).join('|')}>`,
    );
  }
  console.log(`${playground.name}: http://127.0.0.1:${playground.port}/scenarios/pilot-form`);
  spawn(playground.command, {
    shell: true,
    stdio: 'inherit',
    cwd: fileURLToPath(new URL('..', import.meta.url)),
    env: { ...process.env, ...playground.env },
  });
}
