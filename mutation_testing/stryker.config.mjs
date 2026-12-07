import { basename } from 'node:path';

const srcDir = process.env.SRC_DIR ?? 'src/buggy';
const testDir = process.env.TEST_DIR ?? 'test/before';

/** @type {import('@stryker-mutator/api/core').PartialStrykerOptions} */
export default {
  testRunner: 'vitest',
  mutate: [`${srcDir}/**/*.ts`],
  reporters: ['clear-text', 'html', 'progress'],
  htmlReporter: {
    fileName: `reports/mutation/${basename(srcDir)}-${basename(testDir)}.html`,
  },
};
