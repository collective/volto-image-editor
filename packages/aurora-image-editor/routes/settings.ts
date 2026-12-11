import { RouterContextProvider, type LoaderFunctionArgs } from 'react-router';
import { ploneClientContext } from '@plone/aurora/app/middleware.server';

/**
 * `/@image-editor-settings`: the editor's settings of the site, from
 * `collective.imageeditor`. Without the backend add-on, the status of the
 * failed request (usually 404) and `null`: the editor then uses its defaults.
 */
export async function loader({
  context,
}: LoaderFunctionArgs<RouterContextProvider>) {
  const cli = context.get(ploneClientContext);
  try {
    const { data } = await cli.getImageEditorSettings();
    return Response.json(data);
  } catch (error) {
    const status = Number((error as { status?: unknown } | null)?.status);
    return Response.json(null, {
      status: status >= 400 && status < 600 ? status : 502,
    });
  }
}
