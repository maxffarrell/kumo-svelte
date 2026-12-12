import tailwindcss from '@tailwindcss/vite';
import { cp, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build } from 'vite';

const packageRoot = new URL('..', import.meta.url).pathname;
const tempDir = await mkdtemp(join(tmpdir(), 'kumo-svelte-css-'));

try {
  await build({
    configFile: false,
    root: packageRoot,
    logLevel: 'warn',
    plugins: [tailwindcss()],
    build: {
      assetsDir: '.',
      emptyOutDir: true,
      outDir: tempDir,
      rollupOptions: {
        input: [
          join(packageRoot, 'src/styles-with-preflight.css'),
          join(packageRoot, 'src/lib/styles.css')
        ],
        output: {
          assetFileNames: '[name][extname]'
        }
      }
    }
  });

  await cp(join(tempDir, 'styles-with-preflight.css'), join(packageRoot, 'dist/styles.css'));
  await cp(join(tempDir, 'styles.css'), join(packageRoot, 'dist/styles-no-preflight.css'));
} finally {
  await rm(tempDir, { force: true, recursive: true });
}
