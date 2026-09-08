import { defineConfig } from 'vitest/config';
import { loadEnv } from 'vite';

export default defineConfig(() => {
  const env = loadEnv('test', process.cwd(), '');

  return {
    test: {
      environment: 'node',
      include: ['src/test/integration/**/*.test.js'],
      env: {
        ...env,
        DATABASE_URL: env.DATABASE_URL || 'mysql://test_user:test123@localhost:3307/nrw_monitor_test',
        ACCESS_TOKEN_SECRET: env.ACCESS_TOKEN_SECRET || 'test-access-secret-change-in-production',
        REFRESH_TOKEN_SECRET: env.REFRESH_TOKEN_SECRET || 'test-refresh-secret-change-in-production',
        NODE_ENV: 'test',
        WORKER_ENABLED: 'false',
      },
      testTimeout: 30000,
      hookTimeout: 30000,
      poolOptions: {
        threads: {
          singleThread: true,
        },
      },
    },
  };
});
