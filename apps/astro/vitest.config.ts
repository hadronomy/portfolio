import { fileURLToPath } from 'node:url';
import { packageTests } from '@portfolio/vitest-config';
export default packageTests(import.meta.dirname, {
  resolve: { alias: { '~': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: {
    setupFiles: ['test/support/setup.mjs'],
    // Each test's spies come off when it ends, as node:test's t.mock did.
    restoreMocks: true,
  },
});
