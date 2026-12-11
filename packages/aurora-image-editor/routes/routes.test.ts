import { afterEach, describe, expect, it, vi } from 'vitest';
import { RouterContextProvider } from 'react-router';
import { ploneClientContext } from '@plone/aurora/app/middleware.server';
import { loader as settingsLoader } from './settings';
import { action as removeBackgroundAction } from './removeBackground';
import { loader as assetLoader } from './asset';

// The root middleware of the app sets the client; here, a fake one.
vi.mock('@plone/aurora/app/middleware.server', async () => {
  const { createContext } = await import('react-router');
  return { ploneClientContext: createContext() };
});

const SHA = 'f'.repeat(64);

const contextWith = (client: Record<string, unknown>) => {
  const context = new RouterContextProvider();
  // A stand-in with only the methods the routes call.
  context.set(ploneClientContext, client as never);
  return context;
};

const args = (
  request: Request,
  context: RouterContextProvider,
  splat?: string,
) =>
  ({
    request,
    context,
    params: splat === undefined ? {} : { '*': splat },
    pattern: '',
    url: new URL(request.url),
  }) as never;

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('@image-editor-settings', () => {
  it('answers the settings of the site', async () => {
    const getImageEditorSettings = vi
      .fn()
      .mockResolvedValue({ status: 200, data: { max_canvas_size: 100 } });
    const response = await settingsLoader(
      args(
        new Request('http://localhost/@image-editor-settings'),
        contextWith({ getImageEditorSettings }),
      ),
    );
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ max_canvas_size: 100 });
  });

  it('answers null with the status of the failure', async () => {
    const getImageEditorSettings = vi
      .fn()
      .mockRejectedValue({ status: 404, data: {} });
    const response = await settingsLoader(
      args(
        new Request('http://localhost/@image-editor-settings'),
        contextWith({ getImageEditorSettings }),
      ),
    );
    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toBeNull();
  });
});

describe('@image-editor-remove-background', () => {
  const post = (body: unknown) =>
    new Request('http://localhost/@image-editor-remove-background/news/a', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

  it('removes the background in the context of the content', async () => {
    const removeImageBackground = vi
      .fn()
      .mockResolvedValue({ status: 200, data: { image: 'data:image/png,1' } });
    const response = await removeBackgroundAction(
      args(
        post({ image: 'data:image/png;base64,AA==' }),
        contextWith({ removeImageBackground }),
        'news/a',
      ),
    );
    expect(removeImageBackground).toHaveBeenCalledWith({
      path: '/news/a',
      image: 'data:image/png;base64,AA==',
    });
    await expect(response.json()).resolves.toEqual({
      image: 'data:image/png,1',
    });
  });

  it('refuses a payload without an image', async () => {
    const removeImageBackground = vi.fn();
    const response = await removeBackgroundAction(
      args(
        post({ image: 'http://example.com/a.png' }),
        contextWith({ removeImageBackground }),
        'news/a',
      ),
    );
    expect(response.status).toBe(400);
    expect(removeImageBackground).not.toHaveBeenCalled();
  });

  it("passes on the backend's error", async () => {
    const removeImageBackground = vi.fn().mockRejectedValue({
      status: 503,
      data: { error: { type: 'ServiceUnavailable', message: 'It is off' } },
    });
    const response = await removeBackgroundAction(
      args(
        post({ image: 'data:image/png;base64,AA==' }),
        contextWith({ removeImageBackground }),
        'news/a',
      ),
    );
    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toEqual({ message: 'It is off' });
  });
});

describe('@image-editor-asset', () => {
  const client = {
    config: { apiPath: 'http://backend:8080/Plone', token: 'secret' },
  };

  it('streams an asset of a design with the credentials of the user', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response('PNG', {
        status: 200,
        headers: {
          'Content-Type': 'image/png',
          'Cache-Control': 'private, max-age=31536000',
          'Set-Cookie': 'x=1',
        },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);
    const splat = `news/a/@@image-design-asset/${SHA}`;
    const response = await assetLoader(
      args(
        new Request(`http://localhost/@image-editor-asset/${splat}`, {
          headers: { 'If-None-Match': '"1"' },
        }),
        contextWith(client),
        splat,
      ),
    );
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`http://backend:8080/Plone/${splat}`);
    expect(init.headers.get('Authorization')).toBe('Bearer secret');
    expect(init.headers.get('If-None-Match')).toBe('"1"');
    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Type')).toBe('image/png');
    expect(response.headers.get('Cache-Control')).toBe(
      'private, max-age=31536000',
    );
    expect(response.headers.get('Set-Cookie')).toBeNull();
    await expect(response.text()).resolves.toBe('PNG');
  });

  it('serves nothing but the assets of designs', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    for (const splat of [
      'news/a/@@images/image',
      `news/a/@@image-design-asset/${SHA}/more`,
      'news/a/@@image-design-asset/not-a-hash',
    ]) {
      const response = await assetLoader(
        args(
          new Request(`http://localhost/@image-editor-asset/${splat}`),
          contextWith(client),
          splat,
        ),
      );
      expect(response.status).toBe(404);
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('passes on a missing asset without its body', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('<html>', { status: 404 })),
    );
    const splat = `a/@@image-design-asset/${SHA}`;
    const response = await assetLoader(
      args(
        new Request(`http://localhost/@image-editor-asset/${splat}`),
        contextWith({ config: { apiPath: 'http://backend' } }),
        splat,
      ),
    );
    expect(response.status).toBe(404);
    await expect(response.text()).resolves.toBe('');
  });
});
