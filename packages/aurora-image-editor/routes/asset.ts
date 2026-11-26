import { RouterContextProvider, type LoaderFunctionArgs } from 'react-router';
import { ploneClientContext } from '@plone/aurora/app/middleware.server';

/** `<content path>/@@image-design-asset/<sha256>`, and nothing else. */
const ASSET_PATH = /^(\/[^?#]+)?\/@@image-design-asset\/[0-9a-f]{64}$/;

/** The response headers worth passing on to the browser. */
const PASSED_HEADERS = [
  'cache-control',
  'content-disposition',
  'content-type',
  'etag',
  'expires',
  'last-modified',
];

/** The request headers that let the backend answer 304. */
const CONDITIONAL_HEADERS = ['if-none-match', 'if-modified-since'];

/**
 * `/@image-editor-asset/<content path>/@@image-design-asset/<sha256>`: a
 * picture stored with a design, by `collective.imageeditor`, streamed from
 * the backend with the credentials of the request. The editor loads the
 * pictures of a saved design from here, on the frontend's origin.
 */
export async function loader({
  params,
  request,
  context,
}: LoaderFunctionArgs<RouterContextProvider>) {
  const path = `/${params['*'] || ''}`;
  if (!ASSET_PATH.test(path)) {
    return new Response('Not Found', { status: 404 });
  }

  const cli = context.get(ploneClientContext);
  const headers = new Headers();
  for (const name of CONDITIONAL_HEADERS) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  if (cli.config.token) {
    headers.set('Authorization', `Bearer ${cli.config.token}`);
  }

  const upstream = await fetch(`${cli.config.apiPath}${path}`, {
    headers,
    signal: request.signal,
  });
  if (!upstream.ok && upstream.status !== 304) {
    // The backend's error page is no use to the editor.
    await upstream.body?.cancel();
    return new Response(null, { status: upstream.status });
  }
  const passed = new Headers();
  for (const name of PASSED_HEADERS) {
    const value = upstream.headers.get(name);
    if (value) passed.set(name, value);
  }
  return new Response(upstream.status === 304 ? null : upstream.body, {
    status: upstream.status,
    headers: passed,
  });
}
