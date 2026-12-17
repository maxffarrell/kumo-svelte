<script lang="ts">
  import { indexFileTree, sortDirectories, visibleRows, parents } from './file-tree-model';
  import type { Snippet } from 'svelte';
  let { paths, selected, select, icon }: { paths: readonly string[]; selected?: string | null; select: (path: string) => void; icon?: Snippet<[string]> } = $props();
  let open = $state(new Set<string>());
  const index = $derived(sortDirectories(indexFileTree(paths)));
  const rows = $derived(visibleRows(index, open, true, 240, label => label.length * 8).rows);
  $effect(() => { if (selected) open = new Set(parents(selected)); });
  function toggle(path: string) {
    const next = new Set(open);
    if (!next.delete(path)) next.add(path);
    open = next;
  }
</script>
<nav aria-label="Repository files" class="max-h-120 overflow-auto">
  {#each rows as row (row.path)}
    <button class="block w-full truncate rounded py-1 text-start hover:bg-kumo-tint" style:padding-inline-start={row.depth * 14 + 6 + 'px'}
      aria-expanded={row.directory ? row.expanded : undefined} aria-current={selected === row.path ? 'page' : undefined}
      onclick={() => row.directory ? toggle(row.path) : select(row.path)}>
      {#if row.directory}{row.expanded ? '▾' : '▸'}{:else if icon}{@render icon(row.path)}{:else}▤{/if} {row.label}
    </button>
  {/each}
</nav>
