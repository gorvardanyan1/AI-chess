import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    // Engine analysis of a whole game is genuinely multi-second work, so the
    // 5s default trips on tests that exercise the real search rather than a stub.
    testTimeout: 60000,
  },
});
