const suite = process.env.SUITE ?? 'before';

/** @type {import('@stryker-mutator/api/core').PartialStrykerOptions} */
export default {
  testRunner: 'vitest',
  mutate: ['src/**/*.ts'],
  reporters: ['clear-text', 'html', 'progress'],
  htmlReporter: { fileName: `reports/mutation/${suite}.html` },
};
