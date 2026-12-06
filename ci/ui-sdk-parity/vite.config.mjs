import { defineConfig } from 'vite';

export default defineConfig({
  resolve: { dedupe: ['react', 'react-dom', '@base-ui/react'] },
  optimizeDeps: {
    include: [
      'react',
      'react-dom/client',
      '@cloudflare/kumo/code',
      '@cloudflare/kumo/components/clipboard-text',
      '@cloudflare/kumo/components/code',
      '@cloudflare/kumo/components/dialog',
      '@cloudflare/kumo/components/field',
      '@cloudflare/kumo/components/flow',
      '@cloudflare/kumo/components/inline-copy-text',
      '@cloudflare/kumo/components/input',
      '@cloudflare/kumo/components/pagination',
      '@cloudflare/kumo/components/popover',
      '@cloudflare/kumo/components/sensitive-input',
      '@cloudflare/kumo/components/table',
      '@cloudflare/kumo/components/table-of-contents',
      '@base-ui/react/direction-provider',
      '@cloudflare/kumo/components/badge',
      '@cloudflare/kumo/components/button',
      '@cloudflare/kumo/components/button-group',
      '@cloudflare/kumo/components/banner',
      '@cloudflare/kumo/components/breadcrumbs',
      '@cloudflare/kumo/components/empty',
      '@cloudflare/kumo/components/grid',
      '@cloudflare/kumo/components/layer-card',
      '@cloudflare/kumo/components/loader',
      '@cloudflare/kumo/components/surface',
      '@cloudflare/kumo/components/checkbox',
      '@cloudflare/kumo/components/cloudflare-logo',
      '@cloudflare/kumo/components/collapsible',
      '@cloudflare/kumo/components/label',
      '@cloudflare/kumo/components/link',
      '@cloudflare/kumo/components/meter',
      '@cloudflare/kumo/components/radio',
      '@cloudflare/kumo/components/slider',
      '@cloudflare/kumo/components/switch',
      '@cloudflare/kumo/components/tabs',
      '@cloudflare/kumo/components/tag-input',
      '@cloudflare/kumo/components/text',
      '@cloudflare/kumo/components/toolbar',
      '@cloudflare/kumo/components/tooltip'
    ]
  }
});
