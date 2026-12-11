import { expectNoAccessibilityViolations } from './accessibility';
import { createContent } from './content';
import { makePNG } from './images';
import { login } from './login';
import { expect, test } from './test';

/** Creates an Image with a generated PNG, and opens the fields of its edit form. */
async function editNewImage(page: import('@playwright/test').Page) {
  await login(page);
  const id = `photo-${Date.now()}`;
  await createContent(page, {
    contentType: 'Image',
    contentId: id,
    contentTitle: 'Photo',
    bodyModifier: (body) => ({
      ...body,
      image: {
        data: makePNG(64, 48).toString('base64'),
        encoding: 'base64',
        filename: `${id}.png`,
        'content-type': 'image/png',
      },
    }),
  });
  await page.goto(`/@@edit/${id}`, { waitUntil: 'networkidle' });
  // An Image has no blocks: its edit form shows its fields, the image first.
  await expect(page.getByRole('button', { name: 'Edit image' })).toBeVisible();
  return id;
}

test.describe('Image editor', () => {
  test('the image field of an Image has an Edit image button', async ({
    page,
  }) => {
    await editNewImage(page);

    await expect(
      page.getByRole('button', { name: 'Edit image' }),
    ).toBeVisible();
  });

  test('the editor opens in a dialog with the image as a layer, and closes on Cancel', async ({
    page,
  }) => {
    await editNewImage(page);

    await page.getByRole('button', { name: 'Edit image' }).click();
    const dialog = page.locator('dialog.ie-editor');
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('.ie-page')).toBeVisible();
    await expect(
      dialog.getByRole('toolbar', { name: 'Editor tools' }),
    ).toBeVisible();
    await expect(
      dialog.getByRole('navigation', { name: 'Layers' }).getByRole('listitem'),
    ).toHaveCount(1);

    await expectNoAccessibilityViolations(page, {
      include: ['dialog.ie-editor'],
    });

    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(dialog).toBeHidden();
    await expect(
      page.getByRole('button', { name: 'Edit image' }),
    ).toBeVisible();
  });

  test('text takes the color chosen in the Quanta color picker', async ({
    page,
  }) => {
    await editNewImage(page);
    await page.getByRole('button', { name: 'Edit image' }).click();
    const dialog = page.locator('dialog.ie-editor');
    await expect(dialog.locator('.ie-page')).toBeVisible();

    await dialog.getByRole('button', { name: 'Add text' }).click();
    await dialog.getByRole('button', { name: /^Color: #/ }).click();
    // The picker's popover opens inside the editor's dialog.
    const picker = dialog.getByRole('dialog', { name: 'Color' });
    await expect(picker).toBeVisible();
    await expectNoAccessibilityViolations(page, {
      include: ['.image-editor-color-dialog'],
    });

    const hex = picker.getByRole('textbox', { name: 'Hex' });
    await hex.fill('#d0220b');
    await hex.press('Enter');
    await expect(dialog.locator('.ie-layer-text svg text').first()).toHaveCSS(
      'fill',
      'rgb(208, 34, 11)',
    );
    await expect(
      dialog.getByRole('button', { name: 'Color: #d0220b' }),
    ).toBeVisible();
  });
});
