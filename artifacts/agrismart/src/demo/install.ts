import { handleApiRequest } from './api';

let installed = false;

/**
 * Routes every same-origin `/api/*` request to the in-browser API instead of
 * the network, so the existing generated React Query hooks work unchanged.
 */
export function installDemoApi(): void {
  if (installed || typeof window === 'undefined') return;
  installed = true;

  const realFetch = window.fetch.bind(window);
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');

  window.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const request = typeof Request !== 'undefined' && input instanceof Request ? input : null;
    const rawUrl = request ? request.url : input instanceof URL ? input.toString() : String(input);
    const url = new URL(rawUrl, window.location.origin);

    let pathname = url.pathname;
    if (base && pathname.startsWith(`${base}/api/`)) pathname = pathname.slice(base.length);

    if (url.origin !== window.location.origin || !pathname.startsWith('/api/')) {
      return realFetch(input, init);
    }

    const method = (init?.method ?? request?.method ?? 'GET').toUpperCase();
    const rawBody = init?.body ?? (request ? await request.clone().text() : undefined);
    let body: unknown;
    if (typeof rawBody === 'string' && rawBody.trim() !== '') {
      try {
        body = JSON.parse(rawBody);
      } catch {
        return new Response(JSON.stringify({ error: 'Invalid JSON body' }), {
          status: 400,
          headers: { 'content-type': 'application/json' },
        });
      }
    }

    const result = await handleApiRequest(method, pathname.slice('/api'.length), url.searchParams, body);

    if (result.status === 204 || result.body === undefined) {
      return new Response(null, { status: result.status });
    }
    return new Response(JSON.stringify(result.body), {
      status: result.status,
      headers: { 'content-type': 'application/json' },
    });
  };
}
