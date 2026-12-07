import { defineConfig } from 'vitest/config';

// TEST_DIR に、走らせるテストのフォルダ（test/before か test/after）を指定する
const testDir = process.env.TEST_DIR ?? 'test/before';

export default defineConfig({
  test: {
    include: [`${testDir}/**/*.test.ts`],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      reporter: ['text'],
    },
  },
});
