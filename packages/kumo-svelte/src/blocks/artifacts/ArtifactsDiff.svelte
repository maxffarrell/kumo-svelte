<script lang="ts">
  import type { ArtifactsRenderDiffInput } from './artifacts-types';
  import { parseUnifiedPatch, computeFileDiff, diffSourceLines, buildRows, computeWordDiffRanges, type Expansion, type DiffLine } from './artifacts-diff';

  let { path, patch, oldContents, newContents, kind = 'text', mode, onModeChange }: ArtifactsRenderDiffInput = $props();
  const diff = $derived((patch && parseUnifiedPatch(patch.startsWith('@@') ? `--- a/${path}\n+++ b/${path}\n${patch}` : patch)[0]) || computeFileDiff(oldContents ?? '', newContents ?? ''));
  let expansions = $state(new Map<number, Expansion>());
  const rows = $derived(buildRows(diff, mode, expansions, {
    oldLines: oldContents == null ? null : diffSourceLines(oldContents),
    newLines: newContents == null ? null : diffSourceLines(newContents)
  }));
  let top = $state(0);
  const start = $derived(Math.max(0, Math.min(rows.length - 40, Math.floor(top / 24) - 10)));
  function expand(gap: number, fromStart: boolean) {
    const previous = expansions.get(gap) ?? { fromStart: 0, fromEnd: 0 };
    const key = fromStart ? 'fromStart' : 'fromEnd';
    expansions = new Map(expansions).set(gap, { ...previous, [key]: previous[key] + 20 });
  }
</script>

{#snippet cell(line: DiffLine | null, pair: DiffLine | null)}
  <div class="flex h-6 flex-1 font-mono text-xs leading-6" class:bg-kumo-success-tint={line?.type === 'add'} class:bg-kumo-danger-tint={line?.type === 'del'}>
    {#if line}
      <span class="inline-block w-16 shrink-0 pe-3 text-end text-kumo-subtle select-none">{line.newNumber ?? line.oldNumber}</span>
      <span class="w-5">{line.type === 'add' ? '+' : line.type === 'del' ? '−' : ''}</span>
      {@const ranges = pair && line.type !== 'context' ? computeWordDiffRanges(line.text, pair.text).oldRanges : []}
      <code class="whitespace-pre">{#each ranges as range, i (range[0])}{line.text.slice(ranges[i-1]?.[1] ?? 0, range[0])}<mark>{line.text.slice(...range)}</mark>{/each}{line.text.slice(ranges.at(-1)?.[1] ?? 0)}</code>
    {/if}
  </div>
{/snippet}
{#if kind !== 'text'}
  <p>{kind === 'binary' ? 'Binary file' : 'File too large to display'}</p>
{:else}
  {#if onModeChange}<button onclick={() => onModeChange?.(mode === 'split' ? 'unified' : 'split')}>{mode === 'split' ? 'Unified' : 'Split'}</button>{/if}
  <div class="max-h-120 overflow-auto" onscroll={(event) => top = event.currentTarget.scrollTop}>
    <div class="min-w-full w-max" style:height={rows.length * 24 + 'px'} style:padding-top={start * 24 + 'px'}>
      {#each rows.slice(start, start + 40) as row, i (start+i)}
        {#if row.kind === 'gap'}
          <div class="h-6 bg-kumo-recessed text-xs leading-6">
            {#if row.down}<button onclick={() => expand(row.gap, true)}>↓ Expand below</button>{/if}
            {#if row.up}<button onclick={() => expand(row.gap, false)}>↑ Expand above</button>{/if}
            {row.header ?? row.hidden + ' unchanged lines'}
          </div>
        {:else if row.kind === 'split'}
          <div class="grid grid-cols-2">{@render cell(row.left, row.right)}{@render cell(row.right, row.left)}</div>
        {:else}
          {@render cell(row.line, row.pair)}
        {/if}
      {/each}
    </div>
  </div>
{/if}
