import {
  createImage,
  editor,
  layers,
  openAddImageForm,
  openEditor,
  previewImage,
  saveContent,
  saveEditor,
  selectLayer,
  storedImage,
  uploadImage,
} from './editor';
import { pngFile } from './images';
import { login } from './login';
import { expect, test } from './test';

test.describe('Image editor', () => {
  test.beforeEach(async ({ page }) => {
    await login(page);
  });

  test('The Edit image button appears only after an image is uploaded', async ({
    page,
  }) => {
    await openAddImageForm(page);
    await expect(page.getByRole('button', { name: 'Edit image' })).toHaveCount(
      0,
    );

    await uploadImage(page, pngFile(400, 300));
    await expect(
      page.getByRole('button', { name: 'Edit image' }),
    ).toBeVisible();
  });

  test('The editor is a dialog with its tools and the image as a layer', async ({
    page,
  }) => {
    await openAddImageForm(page);
    await uploadImage(page, pngFile(400, 300, 'photo.png'));
    const dialog = await openEditor(page);

    await expect(page.getByRole('dialog', { name: 'photo.png' })).toBeVisible();
    await expect(
      dialog.getByRole('toolbar', { name: 'Editor tools' }),
    ).toBeVisible();
    await expect(layers(page).getByRole('listitem')).toHaveCount(1);
    await expect(dialog.getByRole('button', { name: 'Undo' })).toBeDisabled();
    // Nothing selected: the canvas's properties.
    await expect(dialog.getByRole('heading', { name: 'Canvas' })).toBeVisible();
    await expect(dialog.getByLabel('Width')).toHaveValue('400');
  });

  test('Text and shapes are added as layers and saved in the image', async ({
    page,
  }) => {
    await openAddImageForm(page);
    await uploadImage(page, pngFile(400, 300));
    const before = await previewImage(page);
    const dialog = await openEditor(page);

    await dialog.getByRole('button', { name: 'Add text' }).click();
    await dialog.getByLabel('Content').fill('Hello Plone');
    await dialog.getByRole('button', { name: 'Add a shape' }).click();
    await dialog.getByRole('menuitem', { name: 'Star' }).click();
    await expect(layers(page).getByRole('listitem')).toHaveCount(3);
    await expect(layers(page).getByRole('listitem').first()).toContainText(
      'Star',
    );
    await saveEditor(page);

    const after = await previewImage(page);
    expect(after.src).not.toBe(before.src);
    expect([after.width, after.height]).toEqual([400, 300]);
  });

  test('A crop made with the keyboard changes the saved image', async ({
    page,
    request,
  }) => {
    await createImage(request, 'to-crop', 400, 200);
    await page.goto('/to-crop/edit');
    const dialog = await openEditor(page);

    await selectLayer(page, 'Image');
    await dialog.getByRole('button', { name: 'Crop' }).click();
    const frame = dialog.getByRole('application', { name: 'Crop frame' });
    await expect(frame).toBeFocused();
    await dialog.getByText('1:1', { exact: true }).click();
    await frame.focus();
    await page.keyboard.press('Enter');
    await expect(dialog.getByLabel('Width')).toHaveValue('200');

    await saveEditor(page);
    const path = await saveContent(page);
    const image = await storedImage(request, path);
    expect([image.width, image.height]).toEqual([200, 200]);
  });

  test('Layers move with the keyboard and the move can be undone', async ({
    page,
  }) => {
    await openAddImageForm(page);
    await uploadImage(page, pngFile(400, 300));
    const dialog = await openEditor(page);

    await dialog.getByRole('button', { name: 'Add a shape' }).click();
    await dialog.getByRole('menuitem', { name: 'Rectangle' }).click();
    const x = Number(
      await dialog.getByLabel('X', { exact: true }).inputValue(),
    );
    await dialog
      .getByRole('toolbar', { name: 'Editor tools' })
      .getByRole('button', { name: 'Undo' })
      .focus();
    await page.keyboard.press('Shift+ArrowRight');
    await expect(dialog.getByLabel('X', { exact: true })).toHaveValue(
      String(x + 10),
    );
    await page.keyboard.press('Control+z');
    await expect(dialog.getByLabel('X', { exact: true })).toHaveValue(
      String(x),
    );

    // Alt with an arrow moves the selected layer in the stack.
    await layers(page)
      .getByRole('button', { name: /^Rectangle/ })
      .focus();
    await page.keyboard.press('Alt+ArrowDown');
    await expect(layers(page).getByRole('listitem').first()).toContainText(
      'Image',
    );
  });

  test('Cancel closes the editor and keeps the image', async ({ page }) => {
    await openAddImageForm(page);
    await uploadImage(page, pngFile(400, 300));
    const before = await previewImage(page);
    await openEditor(page);

    await page.keyboard.press('Escape');
    await expect(editor(page)).toHaveCount(0);
    await expect(
      page.getByRole('button', { name: 'Edit image' }),
    ).toBeFocused();

    await openEditor(page);
    await editor(page).getByRole('button', { name: 'Add text' }).click();
    page.once('dialog', (question) => question.accept());
    await editor(page).getByRole('button', { name: 'Cancel' }).click();
    await expect(editor(page)).toHaveCount(0);
    expect((await previewImage(page)).src).toBe(before.src);
  });

  test('Text takes the color chosen in the color picker', async ({ page }) => {
    await openAddImageForm(page);
    await uploadImage(page, pngFile(400, 300));
    const dialog = await openEditor(page);

    await dialog.getByRole('button', { name: 'Add text' }).click();
    await dialog.getByRole('button', { name: /^Color: #/ }).click();
    // Plone's color picker opens inside the editor's dialog.
    const popover = dialog.locator('.ie-plone-color-popover');
    await expect(popover).toBeVisible();
    const hex = popover.getByRole('textbox', { name: 'Hex' });
    await hex.fill('#b3261e');
    await hex.press('Enter');
    await expect(dialog.locator('.ie-layer-text svg text').first()).toHaveCSS(
      'fill',
      'rgb(179, 38, 30)',
    );
    await expect(
      dialog.getByRole('button', { name: 'Color: #b3261e' }),
    ).toBeVisible();
  });

  test('Layers move up and down with their arrow buttons', async ({ page }) => {
    await openAddImageForm(page);
    await uploadImage(page, pngFile(400, 300));
    const dialog = await openEditor(page);

    await dialog.getByRole('button', { name: 'Add text' }).click();
    const rows = layers(page).getByRole('listitem');
    await expect(rows.first()).toContainText('Your text');
    await expect(
      layers(page).getByRole('button', { name: 'Move Your text up' }),
    ).toBeDisabled();
    await layers(page)
      .getByRole('button', { name: 'Move Your text down' })
      .click();
    await expect(rows.first()).not.toContainText('Your text');
    await expect(rows.last()).toContainText('Your text');
    await layers(page)
      .getByRole('button', { name: 'Move Your text up' })
      .click();
    await expect(rows.first()).toContainText('Your text');
  });
});
