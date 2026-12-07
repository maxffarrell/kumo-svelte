<script lang="ts">
  import BookOpenIcon from 'phosphor-svelte/lib/BookOpenIcon';
  import CubeIcon from 'phosphor-svelte/lib/CubeIcon';
  import MagnifyingGlassIcon from 'phosphor-svelte/lib/MagnifyingGlassIcon';
  import SquaresFourIcon from 'phosphor-svelte/lib/SquaresFourIcon';
  import StackIcon from 'phosphor-svelte/lib/StackIcon';
  import { matchSorter } from 'match-sorter';
  import { fade, scale } from 'svelte/transition';
  import { Badge } from '#lib/components/badge/index.js';
  import { cn } from '#lib/utils/cn.js';
  import { CANONICAL_DOCS } from './canonicalDocs';
  import { componentItems, blockItems } from './nav';
  import { registrySearchEntries } from 'virtual:kumo-registry-search';

  interface SearchItem {
    name: string;
    type: 'component' | 'block' | 'layout' | 'page';
    description: string;
    category: string;
    url: string;
    searchTerms?: string;
  }

  interface SearchGroup {
    label: string;
    items: SearchItem[];
  }

  interface Props {
    open: boolean;
    onOpenChange: (open: boolean) => void;
  }

  const STATIC_PAGES: SearchItem[] = [
    {
      name: 'Installation',
      description: 'How to install and set up Kumo in your project.',
      url: '/installation',
      category: 'Getting Started',
      type: 'page'
    },
    {
      name: 'Contributing',
      description: 'Guidelines for contributing to the Kumo component library.',
      url: '/contributing',
      category: 'Getting Started',
      type: 'page'
    },
    {
      name: 'Accessibility',
      description: 'Accessibility standards and best practices in Kumo components.',
      url: '/accessibility',
      category: 'Getting Started',
      type: 'page'
    },
    {
      name: 'Components vs Blocks',
      description: 'Understanding the difference between components and blocks.',
      url: '/components-vs-blocks',
      category: 'Getting Started',
      type: 'page'
    },
    {
      name: 'Colors',
      description: "Explore Kumo's semantic color tokens and theming system.",
      url: CANONICAL_DOCS.colors,
      category: 'Guides',
      type: 'page'
    },
    {
      name: 'Chart Colors',
      description: 'Semantic, categorical, and sequential color guidance for charts.',
      url: '/charts/colors',
      category: 'Charts',
      type: 'page'
    },
    {
      name: 'CLI',
      description: 'Use the Kumo CLI to add components and blocks to your project.',
      url: '/cli',
      category: 'Guides',
      type: 'page'
    },
    {
      name: 'Streaming',
      description: 'Server-side rendering and streaming support in Kumo.',
      url: '/streaming',
      category: 'Guides',
      type: 'page'
    },
    {
      name: 'Figma',
      description: 'Using Kumo components in Figma with the Kumo Figma plugin.',
      url: CANONICAL_DOCS.figma,
      category: 'Guides',
      type: 'page'
    },
    {
      name: 'Design skill',
      description: 'Cloudflare product design guidance for building and reviewing Kumo interfaces.',
      url: CANONICAL_DOCS.skill,
      category: 'Guides',
      type: 'page'
    },
    {
      name: 'Component Registry',
      description: 'Browse and explore the full Kumo component registry.',
      url: '/registry',
      category: 'Guides',
      type: 'page'
    },
    {
      name: 'CodeHighlighted',
      description: 'Syntax-highlighted code blocks powered by Shiki.',
      url: '/components/code-highlighted',
      category: 'Components',
      type: 'component'
    },
    {
      name: 'Flow',
      description: 'A diagram component for visualizing sequential and parallel workflows.',
      url: '/components/flow',
      category: 'Components',
      type: 'component'
    }
  ];

  const CHART_PAGES: SearchItem[] = [
    {
      name: 'Charts',
      description: 'Charts built on ECharts.',
      url: '/charts',
      category: 'Charts',
      type: 'page'
    },
    {
      name: 'Maps',
      description: 'Map chart components for visualizing geographic data with GeoJSON.',
      url: '/charts/maps',
      category: 'Charts',
      type: 'page'
    },
    {
      name: 'Custom Chart',
      description: 'Build custom charts with the base Chart component.',
      url: '/charts/custom',
      category: 'Charts',
      type: 'page'
    }
  ];

  const COMPONENT_DESCRIPTIONS: Record<string, string> = {
    autocomplete: 'A text input with filtered suggestions.',
    badge: 'Displays a small label for status, categorization, or metadata.',
    banner: 'Displays contextual inline messages for informational, alert, or error states.',
    breadcrumbs: "Shows the current page's location within a navigational hierarchy.",
    button: 'Displays a button or a component that looks like a button.',
    checkbox: 'A control that allows the user to toggle between checked and not checked.',
    'clipboard-text': 'A text component with a copy-to-clipboard button.',
    'inline-copy-text': 'A compact, borderless copy control for short inline values.',
    'cloudflare-logo': 'Cloudflare brand mark component.',
    'code-highlighted': 'Syntax-highlighted code blocks powered by Shiki.',
    collapsible: 'A vertically stacked set of interactive headings that each reveal content.',
    combobox: 'A searchable select component for filtering and selecting from options.',
    'command-palette': 'A keyboard-driven command menu for searching and navigating.',
    'date-picker': 'Date selection controls.',
    dialog: 'A modal window overlaid on the primary window or another dialog.',
    dropdown: 'Displays a menu of actions or functions triggered by a button.',
    empty: 'A placeholder component for empty states with illustration and actions.',
    flow: 'A diagram component for visualizing sequential and parallel workflows.',
    grid: 'Layout primitives for responsive grids.',
    input: 'A text input field with built-in label, description, and error support.',
    'input-area': 'A multi-line text input for longer content.',
    'input-group': 'Grouped input controls with labels, addons, and suffixes.',
    label: 'A label component for form fields with required/optional indicators.',
    'layer-card': 'A card with a layered visual effect for navigation or highlights.',
    link: 'Text link styling.',
    loader: 'A loading spinner to indicate loading state.',
    meter: 'A visual indicator showing a value within a known range.',
    pagination: 'Navigation controls for paginated content.',
    popover: 'An accessible popup anchored to a trigger element.',
    radio: 'A control that allows selecting one option from a set.',
    select: 'Displays a list of options for the user to pick from.',
    'sensitive-input': 'A masked input for sensitive values like API keys and passwords.',
    sidebar: 'A composable sidebar navigation component.',
    'skeleton-line': 'A skeleton loading placeholder for text content.',
    switch: 'A two-state toggle button that can be either on or off.',
    table: 'A table component for displaying tabular data with selection support.',
    'table-of-contents': 'Presentational section navigation with active indicators.',
    tabs: 'Layered sections of content displayed one at a time.',
    text: 'A typography component for various heading and copy styles.',
    toast: 'Displays brief, non-intrusive notifications that appear temporarily.',
    tooltip: 'A popup that displays information on hover or focus.'
  };

  let { open, onOpenChange }: Props = $props();
  let query = $state('');
  let activeIndex = $state(0);
  let inputRef = $state<HTMLInputElement>();

  const componentRoutes: Record<string, string> = {
    DropdownMenu: '/components/dropdown',
    Toast: '/components/toast',
    ResourceListPage: '/blocks/resource-list',
    TimeseriesChart: '/charts/timeseries',
    SankeyChart: '/charts/sankey',
    BubbleMap: '/charts/maps#bubble-map',
    ChoroplethMap: '/charts/maps#choropleth-map',
    GlobeMap: '/charts/maps#cloudflare-availability-locations'
  };
  const documentedUrls = new Set([
    ...componentItems.map((item) => item.href),
    ...blockItems.map((item) => item.href),
    ...Object.values(componentRoutes)
  ]);
  const staticItems = [...STATIC_PAGES, ...CHART_PAGES];
  const staticUrls = new Set(staticItems.map((item) => item.url));

  const allItems: SearchItem[] = [
    ...staticItems,
    ...registrySearchEntries.flatMap(({ name, type, category, description }) => {
      const slug = name.replace(/([a-z])([A-Z])/g, '$1-$2').replace(/\s+/g, '-').toLowerCase();
      const url = componentRoutes[name] ?? `/${type === 'block' ? 'blocks' : 'components'}/${slug}`;
      if (!documentedUrls.has(url) || staticUrls.has(url)) return [];
      const docSlug = url.split('/').at(-1) ?? slug;
      return [{
        name: name === 'Toast' ? 'Toasty' : name,
        type,
        category: type === 'block' ? 'Blocks' : category || 'Other',
        searchTerms: `${name.replace(/([a-z0-9])([A-Z])/g, '$1 $2')} ${docSlug.replaceAll('-', ' ')}`,
        description: COMPONENT_DESCRIPTIONS[docSlug] ?? description,
        url
      }];
    })
  ];

  function groupByCategory(items: SearchItem[]): SearchGroup[] {
    const grouped = new Map<string, SearchItem[]>();
    for (const item of items) grouped.set(item.category, [...(grouped.get(item.category) ?? []), item]);
    const order = (category: string) => {
      if (category === 'Getting Started') return 0;
      if (category === 'Guides') return 1;
      if (category === 'Layout') return 100;
      if (category === 'Blocks') return 101;
      return 50;
    };
    return [...grouped.entries()]
      .sort(([a], [b]) => order(a) - order(b) || a.localeCompare(b))
      .map(([label, items]) => ({ label, items }));
  }

  const keys = (['name', 'searchTerms', 'description', 'category'] as const).map((key) => ({
    key,
    threshold: matchSorter.rankings.CONTAINS
  }));

  function search(value: string) {
    const trimmed = value.trim();
    if (!trimmed) return allItems;
    const matches = matchSorter(allItems, trimmed, { keys });
    if (matches.length) return matches;
    const tokens = trimmed.split(/\s+/);
    return tokens.length > 1
      ? tokens.reduce((items, token) => matchSorter(items, token, { keys }), allItems)
      : [];
  }

  const filtered = $derived(search(query));

  const groups = $derived(query.trim() ? (filtered.length ? [{ label: 'Results', items: filtered }] : []) : groupByCategory(filtered));
  const flatItems = $derived(groups.flatMap((group) => group.items));
  const totalResults = $derived(flatItems.length);

  $effect(() => {
    if (open) {
      query = '';
      activeIndex = 0;
      setTimeout(() => inputRef?.focus(), 0);
    }
  });

  function close() {
    onOpenChange(false);
  }

  function openItem(item: SearchItem, newTab = false) {
    if (newTab) {
      window.open(item.url, '_blank');
    } else {
      window.location.href = item.url;
    }
    close();
  }

  function handleKeydown(event: KeyboardEvent) {
    if (event.isComposing || event.keyCode === 229) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      activeIndex = Math.min(activeIndex + 1, Math.max(flatItems.length - 1, 0));
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      activeIndex = Math.max(activeIndex - 1, 0);
      return;
    }
    if (event.key === 'Enter' && flatItems[activeIndex]) {
      event.preventDefault();
      openItem(flatItems[activeIndex], event.metaKey || event.ctrlKey);
    }
  }

  function highlight(text: string, value: string) {
    const q = value.trim();
    if (!q) return [{ text, hit: false }];
    const lowerText = text.toLowerCase();
    const terms = lowerText.includes(q.toLowerCase()) ? [q] : q.split(/\s+/);
    const hits = Array.from({ length: text.length }, () => false);
    for (const term of terms) {
      const needle = term.toLowerCase();
      for (let start = lowerText.indexOf(needle); start !== -1; start = lowerText.indexOf(needle, start + needle.length)) {
        hits.fill(true, start, start + needle.length);
      }
    }
    const parts: { text: string; hit: boolean }[] = [];
    for (let start = 0; start < text.length;) {
      let end = start + 1;
      while (end < text.length && hits[start] === hits[end]) end += 1;
      parts.push({ text: text.slice(start, end), hit: hits[start] });
      start = end;
    }
    return parts;
  }
</script>

{#if open}
  <div
    class="fixed inset-0 z-[60] px-4"
    role="dialog"
    aria-modal="true"
    tabindex="-1"
    onkeydown={handleKeydown}
  >
    <button
      class="fixed inset-0 cursor-default bg-kumo-overlay opacity-80 transition-all duration-150"
      aria-label="Close search"
      onclick={close}
      transition:fade={{ duration: 150 }}
    ></button>
    <div
      class={cn(
        'fixed top-[10vh] left-1/2 w-full max-w-2xl -translate-x-1/2',
        'overflow-hidden rounded-lg bg-kumo-base shadow-xs ring ring-kumo-line',
        'duration-150'
      )}
      transition:scale={{ duration: 150, start: 0.9, opacity: 0 }}
    >
      <div class="flex max-h-[60vh] flex-col overflow-hidden rounded-lg bg-kumo-elevated">
      <div class="flex items-center gap-3 bg-kumo-base px-4 py-3 focus-within:ring-2 focus-within:ring-kumo-brand">
        <MagnifyingGlassIcon size={16} weight="bold" class="h-4 w-4 shrink-0 text-kumo-subtle" />
        <input
          bind:this={inputRef}
          bind:value={query}
          oninput={() => (activeIndex = 0)}
          class="flex-1 border-none bg-transparent text-base kumo-input-placeholder outline-none"
          placeholder="Search docs..."
          aria-label="Search docs"
        />
      </div>

      <div class="relative min-h-0 flex-1 overflow-y-auto rounded-b-lg bg-kumo-base px-2 py-2 scroll-py-2 ring-1 ring-kumo-hairline">
        {#if groups.length === 0}
          <div class="p-8 text-center">
            <p class="text-kumo-subtle">
              {query.trim() ? `No results found for "${query}"` : 'Type to search docs'}
            </p>
          </div>
        {:else}
          <div class="space-y-3">
          {#each groups as group (group.label)}
            <div class="space-y-0.5">
              <div class="mb-2 px-2 pt-1 text-xs font-semibold text-kumo-subtle">{group.label}</div>
              <div>
                {#each group.items as item (item.url)}
                  {@const index = flatItems.indexOf(item)}
                  <button
                    class={cn(
                      'group flex w-full items-center gap-3 px-2 py-1.5 text-left text-base transition-colors',
                      'cursor-pointer rounded-lg',
                      index === activeIndex ? 'bg-kumo-fill' : undefined
                    )}
                    onmouseenter={() => (activeIndex = index)}
                    onclick={(event) => openItem(item, event.metaKey || event.ctrlKey)}
                  >
                    <div class="flex w-full items-center gap-3">
                      <div class="flex-shrink-0 text-kumo-subtle">
                        {#if item.type === 'block'}
                          <StackIcon size={16} weight="duotone" />
                        {:else if item.type === 'layout'}
                          <SquaresFourIcon size={16} weight="duotone" />
                        {:else if item.type === 'page'}
                          <BookOpenIcon size={16} weight="duotone" />
                        {:else}
                          <CubeIcon size={16} weight="duotone" />
                        {/if}
                      </div>
                      <div class="min-w-0 flex-1">
                        <div class="flex items-center gap-2">
                        <span class="text-base font-medium text-kumo-default">
                          {#each highlight(item.name, query) as part, partIndex (partIndex)}
                            {#if part.hit}<mark class="rounded-sm bg-kumo-warning/50 text-kumo-default">{part.text}</mark>{:else}{part.text}{/if}
                          {/each}
                        </span>
                        {#if query.trim() && item.type !== 'component'}
                          <Badge variant="neutral">{item.type === 'page' ? 'Guide' : item.type[0].toUpperCase() + item.type.slice(1)}</Badge>
                        {/if}
                        </div>
                        <span class="block truncate text-sm text-kumo-subtle">
                        {#each highlight(item.description, query) as part, partIndex (partIndex)}
                          {#if part.hit}<mark class="rounded-sm bg-kumo-warning/50 text-kumo-default">{part.text}</mark>{:else}{part.text}{/if}
                        {/each}
                        </span>
                      </div>
                    </div>
                  </button>
                {/each}
              </div>
            </div>
          {/each}
          </div>
        {/if}
      </div>

      <div class="flex items-center justify-between rounded-b-lg bg-kumo-elevated px-4 py-3 text-xs text-kumo-subtle">
        <span class="text-kumo-subtle">{totalResults ? `${totalResults} result${totalResults === 1 ? '' : 's'}` : ''}</span>
        <div class="flex items-center gap-4">
          <span class="flex items-center gap-1"><kbd class="rounded border border-kumo-hairline bg-kumo-base px-1.5 py-0.5">↑</kbd><kbd class="rounded border border-kumo-hairline bg-kumo-base px-1.5 py-0.5">↓</kbd><span>navigate</span></span>
          <span class="flex items-center gap-1"><kbd class="rounded border border-kumo-hairline bg-kumo-base px-1.5 py-0.5">↵</kbd><span>open</span></span>
          <span class="flex items-center gap-1"><kbd class="rounded border border-kumo-hairline bg-kumo-base px-1.5 py-0.5">⌘↵</kbd><span>new tab</span></span>
          <span class="flex items-center gap-1"><kbd class="rounded border border-kumo-hairline bg-kumo-base px-1.5 py-0.5">esc</kbd><span>close</span></span>
        </div>
      </div>
      </div>
    </div>
  </div>
{/if}
