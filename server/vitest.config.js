import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Do not let Vite walk up the tree and pick up unrelated PostCSS configs
  css: { postcss: { plugins: [] } },
  test: {
    // Each test file runs sequentially in its own process: isolated module
    // registries (so env overrides do not leak) and one in-memory Mongo each.
    fileParallelism: false,
    testTimeout: 60000,
    hookTimeout: 120000,
  },
});
