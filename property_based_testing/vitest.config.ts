import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// SRC_DIR にテストするコードのフォルダ（src/buggy、src/fixed など）を、
// TEST_DIR に走らせるテストのフォルダ（test/after、test/property など）を指定する
const srcDir = process.env.SRC_DIR ?? 'src/buggy';
const testDir = process.env.TEST_DIR ?? 'test/property';

export default defineConfig({
  resolve: {
    // テストの import '@/price' を SRC_DIR のファイルにする
    alias: { '@': fileURLToPath(new URL(srcDir, import.meta.url)) },
  },
  test: {
    include: [`${testDir}/**/*.test.ts`],
    setupFiles: ['test/setup.ts'],
    reporters: ['verbose'],
    coverage: {
      provider: 'v8',
      include: [`${srcDir}/**/*.ts`],
      reporter: ['text'],
    },
  },
});
