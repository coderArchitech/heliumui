/**
 * Static file server for built playgrounds (Angular, HTML/CDN): serves a directory, falls back
 * to `index.html` for unknown paths without an extension (client-side routes), and can add
 * response headers such as a Content-Security-Policy and extra mounted directories.
 *
 * Usage: node e2e/serve.ts <dir> <port> [--header 'Name: value']... [--mount /prefix/=<dir>]...
 *        [--route /path=<file under dir>]... [--reports]
 *
 * `--reports` stores the body of every POST (CSP `report-uri` reports) and serves them as a
 * JSON array at `GET /__reports`, so a test can assert there were none.
 */
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import type { IncomingMessage, Server, ServerResponse } from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { parseArgs } from 'node:util';

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.map': 'application/json',
  '.txt': 'text/plain; charset=utf-8',
};

export interface ServeOptions {
  root: string;
  port: number;
  /** Headers added to every response. */
  headers?: Record<string, string>;
  /** URL prefix → directory, for example `{ '/vendor/ui/': 'packages/components/cdn' }`. */
  mounts?: Record<string, string>;
  /** Exact path → file under `root` (instead of the `index.html` fallback). */
  routes?: Record<string, string>;
  /** Called for POST requests (for example CSP reports); answered with 204. */
  onPost?: (url: string, body: string) => void;
  /** Collects POST bodies; served at `GET /__reports`. */
  reports?: { path: string; body: string }[];
}

/** Resolves `rel` under `dir`, or `undefined` if it escapes it. */
function inside(dir: string, rel: string): string | undefined {
  const base = resolve(dir);
  const file = normalize(join(base, decodeURIComponent(rel)));
  return file === base || file.startsWith(base + sep) ? file : undefined;
}

export function serve(options: ServeOptions): Promise<Server> {
  const { root, port, headers = {}, mounts = {}, routes = {} } = options;
  const handler = (req: IncomingMessage, res: ServerResponse) => {
    const url = new URL(req.url ?? '/', 'http://localhost');
    if (req.method === 'GET' && url.pathname === '/__reports' && options.reports) {
      res
        .writeHead(200, { 'Content-Type': 'application/json' })
        .end(JSON.stringify(options.reports));
      return;
    }
    if (req.method === 'POST') {
      let body = '';
      req.on('data', (chunk: Buffer) => (body += chunk.toString()));
      req.on('end', () => {
        options.onPost?.(url.pathname, body);
        options.reports?.push({ path: url.pathname, body });
        res.writeHead(204).end();
      });
      return;
    }
    let file: string | undefined;
    const mount = Object.keys(mounts).find((prefix) => url.pathname.startsWith(prefix));
    const route = routes[url.pathname.replace(/\/$/, '') || '/'];
    if (mount) file = inside(mounts[mount]!, url.pathname.slice(mount.length));
    else if (route) file = inside(root, route);
    else file = inside(root, url.pathname);
    if (file && existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
    if (!file || !existsSync(file)) {
      if (mount || extname(url.pathname)) {
        res.writeHead(404, headers).end('Not found');
        return;
      }
      file = join(resolve(root), 'index.html');
    }
    res.writeHead(200, {
      ...headers,
      'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream',
      'Cache-Control': 'no-store',
    });
    createReadStream(file).pipe(res);
  };
  return new Promise((done) => {
    const server = createServer(handler);
    server.listen(port, '127.0.0.1', () => done(server));
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      header: { type: 'string', multiple: true, default: [] },
      mount: { type: 'string', multiple: true, default: [] },
      route: { type: 'string', multiple: true, default: [] },
      reports: { type: 'boolean', default: false },
    },
  });
  const [dir, port] = positionals;
  if (!dir || !port) throw new Error('usage: node e2e/serve.ts <dir> <port> [options]');
  const pairs = (list: string[], sep: string) =>
    Object.fromEntries(
      list.map((item) => {
        const at = item.indexOf(sep);
        return [item.slice(0, at).trim(), item.slice(at + sep.length).trim()];
      }),
    );
  await serve({
    root: dir,
    port: Number(port),
    headers: pairs(values.header, ':'),
    mounts: pairs(values.mount, '='),
    routes: pairs(values.route, '='),
    reports: values.reports ? [] : undefined,
    onPost: (path, body) => console.log(`POST ${path} ${body}`),
  });
  console.log(`serving ${dir} on http://127.0.0.1:${port}`);
}
