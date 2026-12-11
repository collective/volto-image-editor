import type { APIRequestContext, Locator, Page } from '@playwright/test';
import { createContent } from './content';
import { makePNG } from './images';
import { expect } from './test';

type FilePayload = { name: string; mimeType: string; buffer: Buffer };

function apiURL() {
  const hostname = process.env.BACKEND_HOST || '127.0.0.1';
  const siteId = process.env.SITE_ID || 'plone';
  return process.env.API_PATH || `http://${hostname}:55001/${siteId}`;
}

/** Opens the add form of an Image through the toolbar, as an editor does. */
export async function openAddImageForm(page: Page) {
  await page.goto('/');
  await page.locator('#toolbar-add').click();
  await page.locator('#toolbar-add-image').click();
  await expect(page.locator('#toolbar-save')).toBeVisible();
}

/** Drops a file on the image field and waits for its preview. */
export async function uploadImage(page: Page, file: FilePayload) {
  await page.locator('input#field-image').setInputFiles(file);
  await expect(page.locator('#field-image-image')).toBeVisible();
}

/** Creates an Image content item with a generated PNG. */
export async function createImage(
  request: APIRequestContext,
  id: string,
  width: number,
  height: number,
) {
  await createContent(request, {
    contentType: 'Image',
    contentId: id,
    contentTitle: id,
    bodyModifier: (body) => ({
      ...body,
      image: {
        data: makePNG(width, height).toString('base64'),
        encoding: 'base64',
        filename: `${id}.png`,
        'content-type': 'image/png',
      },
    }),
  });
}

/** The editor's dialog. */
export function editor(page: Page): Locator {
  return page.locator('dialog.ie-editor');
}

/** Opens the image editor and waits until it shows its canvas. */
export async function openEditor(page: Page) {
  await page.getByRole('button', { name: 'Edit image' }).click();
  const dialog = editor(page);
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('.ie-page')).toBeVisible();
  // The canvas is fitted once the dialog has its size.
  await expect
    .poll(
      async () => (await dialog.locator('.ie-page').boundingBox())?.width ?? 0,
    )
    .toBeGreaterThan(50);
  return dialog;
}

/** The layers list of the editor. */
export function layers(page: Page): Locator {
  return editor(page).getByRole('navigation', { name: 'Layers' });
}

/** Selects a layer from the list by the start of its name. */
export async function selectLayer(page: Page, name: string) {
  await layers(page)
    .getByRole('button', { name: new RegExp(`^${name}`) })
    .click();
}

/** Clicks the editor's save button and waits for the dialog to close. */
export async function saveEditor(page: Page) {
  await editor(page).getByRole('button', { name: 'Save', exact: true }).click();
  await expect(editor(page)).toHaveCount(0);
}

/** The source and natural size of the image shown in the field's preview. */
export async function previewImage(page: Page) {
  return page.locator('#field-image-image').evaluate(async (element) => {
    const image = element as HTMLImageElement;
    await image.decode();
    return {
      src: image.currentSrc || image.src,
      width: image.naturalWidth,
      height: image.naturalHeight,
    };
  });
}

/** Saves the content form and returns the path of the saved content. */
export async function saveContent(page: Page) {
  await page.locator('#toolbar-save').click();
  await expect(page).not.toHaveURL(/\/(add|edit)(\?.*)?$/);
  await expect(page.locator('#toolbar-save')).toBeHidden();
  return new URL(page.url()).pathname;
}

/** Reads the stored image field of a content item through the REST API. */
export async function storedImage(request: APIRequestContext, path: string) {
  const response = await request.get(`${apiURL()}${path}`, {
    headers: {
      Accept: 'application/json',
      Authorization: `Basic ${Buffer.from('admin:secret').toString('base64')}`,
    },
  });
  expect(response.ok()).toBeTruthy();
  const body = (await response.json()) as {
    image: { width: number; height: number; 'content-type': string };
  };
  return body.image;
}
