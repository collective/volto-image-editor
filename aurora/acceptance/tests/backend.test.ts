import type { APIRequestContext, Page } from '@playwright/test';
import { createContent } from './content';
import { makePNG } from './images';
import { login } from './login';
import { expect, test } from './test';

// These tests need collective.imageeditor on the backend: its acceptance
// layer keeps the layers of an image in `image_design`, and serves the
// settings of its control panel at `@image-editor-settings`.

const API_PATH = process.env.API_PATH || 'http://127.0.0.1:55001/plone';
const AUTH = `Basic ${Buffer.from('admin:secret').toString('base64')}`;

/** Reads a path of the backend's REST API as the site owner. */
async function api(request: APIRequestContext, path: string) {
  const response = await request.get(`${API_PATH}${path}`, {
    headers: { Accept: 'application/json', Authorization: AUTH },
  });
  expect(response.ok()).toBeTruthy();
  return response.json();
}

/** Creates an Image with a generated PNG, and opens its edit form. */
async function editNewImage(page: Page, id: string) {
  await createContent(page, {
    contentType: 'Image',
    contentId: id,
    contentTitle: id,
    bodyModifier: (body) => ({
      ...body,
      image: {
        data: makePNG(400, 300).toString('base64'),
        encoding: 'base64',
        filename: `${id}.png`,
        'content-type': 'image/png',
      },
    }),
  });
  await page.goto(`/@@edit/${id}`);
}

/** Opens the editor from the image field, once its canvas is shown. */
async function openEditor(page: Page) {
  await page.getByRole('button', { name: 'Edit image' }).click();
  const dialog = page.locator('dialog.ie-editor');
  await expect(dialog.locator('.ie-page')).toBeVisible();
  return dialog;
}

/** Saves the editor, then the edit form, and waits for the content's view. */
async function saveEditorAndForm(page: Page) {
  const dialog = page.locator('dialog.ie-editor');
  await dialog.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(dialog).toBeHidden();
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page).not.toHaveURL(/@@edit/);
}

test.describe('With collective.imageeditor', () => {
  test.beforeEach(async ({ page }) => {
    await login(page);
  });

  test('the layers of a saved image come back in the next edit', async ({
    page,
  }) => {
    await editNewImage(page, 'layered');
    let dialog = await openEditor(page);
    await dialog.getByRole('button', { name: 'Add text' }).click();
    await dialog.getByLabel('Content').fill('Kept layer');
    await saveEditorAndForm(page);

    await page.goto('/@@edit/layered');
    await expect(
      page.getByText('The image keeps 2 layers to edit it again.'),
    ).toBeVisible();
    dialog = await openEditor(page);
    const rows = dialog
      .getByRole('navigation', { name: 'Layers' })
      .getByRole('listitem');
    await expect(rows).toHaveCount(2);
    await expect(rows.first()).toContainText('Kept layer');
  });

  test('a canvas preset added in the control panel sizes the saved image', async ({
    page,
    request,
  }) => {
    await page.goto('/@@controlpanel/image-editor');
    const presets = page.getByRole('combobox', { name: 'Canvas presets' });
    await presets.fill('Acceptance banner|1200|300');
    await presets.press('Enter');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect
      .poll(async () =>
        (
          (await api(request, '/@image-editor-settings')) as {
            canvas_presets: { label: string }[];
          }
        ).canvas_presets.map((preset) => preset.label),
      )
      .toContain('Acceptance banner');

    await editNewImage(page, 'to-resize');
    const dialog = await openEditor(page);
    await dialog.getByLabel('Preset').selectOption('Acceptance banner');
    await expect(dialog.getByLabel('Width')).toHaveValue('1200');
    await expect(dialog.getByLabel('Height')).toHaveValue('300');
    await saveEditorAndForm(page);

    const content = (await api(request, '/to-resize')) as {
      image: { width: number; height: number };
    };
    expect([content.image.width, content.image.height]).toEqual([1200, 300]);
  });
});
