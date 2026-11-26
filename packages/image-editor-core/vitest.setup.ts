import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

// jsdom has no canvas: say so quietly instead of logging "not implemented".
HTMLCanvasElement.prototype.getContext = (() =>
  null) as unknown as HTMLCanvasElement['getContext'];

afterEach(() => cleanup());
