import {
  createImage,
  editor,
  layers,
  openEditor,
  saveContent,
  saveEditor,
  storedImage,
} from './editor';
import { login } from './login';
import { expect, test } from './test';

// These tests need collective.imageeditor on the backend: its acceptance
// layer keeps the layers of an image in `image_design`, and serves the
// settings of its control panel at `@image-editor-settings`.
test.describe('With collective.imageeditor', () => {
  test.beforeEach(async ({ page }) => {
    await login(page);
  });

  test('The layers of a saved image come back in the next edit', async ({
    page,
    request,
  }) => {
    await createImage(request, 'layered', 400, 300);
    await page.goto('/layered/edit');
    let dialog = await openEditor(page);
    await dialog.getByRole('button', { name: 'Add text' }).click();
    await dialog.getByLabel('Content').fill('Kept layer');
    await saveEditor(page);
    await expect(
      page.getByText('The image keeps 2 layers to edit it again.'),
    ).toBeVisible();
    await saveContent(page);

    await page.goto('/layered/edit');
    await expect(
      page.getByText('The image keeps 2 layers to edit it again.'),
    ).toBeVisible();
    dialog = await openEditor(page);
    await expect(layers(page).getByRole('listitem')).toHaveCount(2);
    await expect(layers(page).getByRole('listitem').first()).toContainText(
      'Kept layer',
    );
  });

  test('A canvas preset added in the control panel sizes the saved image', async ({
    page,
    request,
  }) => {
    await page.goto('/controlpanel/image-editor');
    const presets = page.getByLabel('Canvas presets', { exact: true });
    await presets.fill('Acceptance banner|1200|300');
    await presets.press('Enter');
    const saved = page.waitForResponse(
      (response) =>
        response.url().includes('@controlpanels/image-editor') &&
        response.request().method() === 'PATCH',
    );
    await page.locator('#toolbar-save').click();
    expect((await saved).ok()).toBeTruthy();

    await createImage(request, 'to-resize', 400, 300);
    await page.goto('/to-resize/edit');
    const dialog = await openEditor(page);
    await dialog.getByLabel('Preset').selectOption('Acceptance banner');
    await expect(dialog.getByLabel('Width')).toHaveValue('1200');
    await expect(dialog.getByLabel('Height')).toHaveValue('300');
    await saveEditor(page);
    await expect(editor(page)).toHaveCount(0);

    const path = await saveContent(page);
    const image = await storedImage(request, path);
    expect([image.width, image.height]).toEqual([1200, 300]);
  });
});
