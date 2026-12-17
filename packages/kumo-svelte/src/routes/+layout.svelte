<script lang="ts">
  import { page } from '$app/state';
  import '../styles-with-preflight.css';
  import SidebarNav from '#lib/docs/SidebarNav.svelte';
  import { TooltipProvider } from '#lib/components/tooltip/index.js';
  import { provideKumoRandom } from '#lib/utils/random.js';
  import { onMount, type Snippet } from 'svelte';

  provideKumoRandom();
  onMount(() => {
    document.documentElement.setAttribute('data-hydrated', '');
  });

  let { children }: { children: Snippet } = $props();
  const isVisualRegressionRoute = $derived(page.url.pathname.startsWith('/vrt'));
</script>

<svelte:head>
  <title>Kumo Svelte</title>
  <meta name="description" content="Kumo - a modern component library" />
  <meta name="kumo-version" content={__KUMO_VERSION__} />
  <meta name="docs-version" content={__DOCS_VERSION__} />
  <meta name="build-date" content={__BUILD_DATE__} />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="color-scheme" content="light dark" />
  <script>
    (function () {
      const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');

      function resolveTheme(theme) {
        return theme === 'system' ? (systemTheme.matches ? 'dark' : 'light') : theme;
      }

      function setTheme(theme) {
        const resolvedTheme = resolveTheme(theme);
        localStorage.setItem('theme', theme);
        document.documentElement.setAttribute('data-mode', resolvedTheme);
        window.dispatchEvent(
          new CustomEvent('kumo:theme-change', { detail: { theme, resolvedTheme } })
        );
      }

      function applyStoredTheme() {
        const stored = localStorage.getItem('theme');
        const theme = ['light', 'dark', 'system'].includes(stored) ? stored : 'system';
        document.documentElement.setAttribute('data-mode', resolveTheme(theme));
      }

      applyStoredTheme();

      if (!window.__kumoThemeInit) {
        window.__kumoThemeInit = true;
        systemTheme.addEventListener('change', () => {
          const stored = localStorage.getItem('theme');
          if (!stored || stored === 'system') setTheme('system');
        });

        document.addEventListener('keydown', (event) => {
          if (event.defaultPrevented || event.repeat) return;
          if (event.metaKey || event.ctrlKey || event.altKey) return;
          if (event.key?.toLowerCase() !== 'd') return;

          const target = event.target;
          if (
            target instanceof HTMLElement &&
            (target.isContentEditable || target.closest('input, textarea, select, [contenteditable]'))
          ) return;

          event.preventDefault();
          const current = localStorage.getItem('theme');
          const nextTheme = current === 'light' ? 'dark' : current === 'dark' ? 'system' : 'light';
          setTheme(nextTheme);
        });
      }
    })();
  </script>
</svelte:head>

{#if isVisualRegressionRoute}
  {@render children()}
{:else}
  <TooltipProvider>
    <div class="isolate min-h-screen bg-kumo-canvas text-kumo-default">
      <SidebarNav />
      <div id="main-content" class="main-content mt-12 md:mt-0 md:ml-12 transition-[margin] duration-300">
        {@render children()}
      </div>
    </div>
  </TooltipProvider>
{/if}

<style>
  @media (min-width: 768px) {
    :global(body:has(aside[data-sidebar-open='true']) .main-content) {
      margin-left: 304px;
    }

    :global(body:has(aside[data-sidebar-open='false']) .main-content) {
      margin-left: 48px;
    }
  }
  @font-face {
    font-family: Inter;
    font-weight: 100 900;
    font-display: optional;
    src: url('@fontsource-variable/inter/files/inter-latin-wght-normal.woff2') format('woff2');
  }
</style>
