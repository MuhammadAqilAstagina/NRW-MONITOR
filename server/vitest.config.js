import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.js'],
    exclude: ['**/node_modules/**', '**/.git/**', 'src/test/integration/**'],
    setupFiles: ['./src/test/setup.js'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      exclude: [
        'src/config/**',
        'src/routes/**',
        'src/workers/**',
        'src/middleware/**',
        'src/lib/**',
        'src/utils/**',
        'src/index.js',
        'src/app.js',
        'src/test/**',
      ],
    },
    testTimeout: 30000,
    hookTimeout: 30000,
    poolOptions: {
      threads: {
        singleThread: true,
      },
    },
  },
});