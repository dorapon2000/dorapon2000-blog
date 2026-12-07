import { basename } from 'node:path';

const testDir = process.env.TEST_DIR ?? 'test/before';

/** @type {import('@stryker-mutator/api/core').PartialStrykerOptions} */
export default {
  testRunner: 'vitest',
  mutate: ['src/**/*.ts'],
  reporters: ['clear-text', 'html', 'progress'],
  htmlReporter: { fileName: `reports/mutation/${basename(testDir)}.html` },
};
