import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['packages/**/src/**/*.test.ts'],
    environment: 'jsdom', // 需要 browser-like 环境测试 detect
    globals: true,
  },
});
