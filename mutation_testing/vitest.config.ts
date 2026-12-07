import { defineConfig } from 'vitest/config';

// SUITE=before でテストを足す前、SUITE=after で足した後のテストを走らせる
const suite = process.env.SUITE ?? 'before';

export default defineConfig({
  test: {
    include: [`test/${suite}/**/*.test.ts`],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      reporter: ['text'],
    },
  },
});
