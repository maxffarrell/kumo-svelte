import { defineConfig } from 'vite';

export default defineConfig({
  resolve: { dedupe: ['react', 'react-dom', '@base-ui/react'] },
  optimizeDeps: {
    include: [
      'react',
      'react-dom/client',
      '@base-ui/react/direction-provider',
      '@cloudflare/kumo/components/checkbox',
      '@cloudflare/kumo/components/meter',
      '@cloudflare/kumo/components/switch',
      '@cloudflare/kumo/components/tabs'
    ]
  }
});
