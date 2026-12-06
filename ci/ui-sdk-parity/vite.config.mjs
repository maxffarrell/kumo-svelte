import { defineConfig } from 'vite';

export default defineConfig({
  resolve: { dedupe: ['react', 'react-dom', '@base-ui/react'] },
  optimizeDeps: {
    include: [
      'react',
      'react-dom/client',
      '@base-ui/react/direction-provider',
      '@cloudflare/kumo/components/badge',
      '@cloudflare/kumo/components/checkbox',
      '@cloudflare/kumo/components/cloudflare-logo',
      '@cloudflare/kumo/components/collapsible',
      '@cloudflare/kumo/components/link',
      '@cloudflare/kumo/components/meter',
      '@cloudflare/kumo/components/radio',
      '@cloudflare/kumo/components/switch',
      '@cloudflare/kumo/components/tabs',
      '@cloudflare/kumo/components/text',
      '@cloudflare/kumo/components/tooltip'
    ]
  }
});
