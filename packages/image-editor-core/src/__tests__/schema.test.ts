import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// The core ships schema.json, and collective.imageeditor validates designs
// against its own copy: the two must stay the same file.
const read = (path: string): unknown =>
  JSON.parse(readFileSync(join(__dirname, path), 'utf8'));

describe('schema.json', () => {
  it('is the same as the backend copy', () => {
    expect(read('../../schema.json')).toEqual(
      read('../../../../backend/src/collective/imageeditor/design/schema.json'),
    );
  });
});
