import { RouterContextProvider, type ActionFunctionArgs } from 'react-router';
import { ploneClientContext } from '@plone/aurora/app/middleware.server';

/**
 * `POST /@image-editor-remove-background/<content path>` with
 * `{"image": "<data URL>"}`: the image without its background, by the
 * `@remove-background` endpoint of `collective.imageeditor` in the context of
 * that content. Its errors (503 when it is off, 413 when the image is too
 * large) are passed on.
 */
/** What the Plone client throws when the backend answers with an error. */
type ClientError = {
  status?: unknown;
  data?: { message?: string; error?: { message?: string } };
};

export async function action({
  params,
  request,
  context,
}: ActionFunctionArgs<RouterContextProvider>) {
  if (request.method !== 'POST') {
    return Response.json(
      { message: 'Method not allowed' },
      { status: 405, headers: { Allow: 'POST' } },
    );
  }
  const body = (await request.json().catch(() => null)) as {
    image?: unknown;
  } | null;
  if (typeof body?.image !== 'string' || !body.image.startsWith('data:')) {
    return Response.json(
      { message: 'Invalid payload: expected an "image" data URL' },
      { status: 400 },
    );
  }

  const cli = context.get(ploneClientContext);
  try {
    const { data } = await cli.removeImageBackground({
      path: `/${params['*'] || ''}`,
      image: body.image,
    });
    return Response.json(data);
  } catch (error) {
    const failure = error as ClientError | null;
    const status = Number(failure?.status);
    return Response.json(
      {
        message:
          failure?.data?.error?.message ||
          failure?.data?.message ||
          'Could not remove the background',
      },
      { status: status >= 400 && status < 600 ? status : 502 },
    );
  }
}
