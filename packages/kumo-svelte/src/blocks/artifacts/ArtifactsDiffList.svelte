<script lang="ts">
  import type { ArtifactsDiffFile, ArtifactsDiffMode, ArtifactsProps } from './artifacts-types';
  import ArtifactsDiff from './ArtifactsDiff.svelte';
  let { files, renderDiff: Render = ArtifactsDiff }: { files: readonly ArtifactsDiffFile[]; renderDiff?: ArtifactsProps['renderDiff'] } = $props();
  const id = $props.id();
  let mode = $state<ArtifactsDiffMode>('unified');
</script>
<div class="flex items-center justify-between p-3">
  <select aria-label="Jump to file" onchange={e => document.getElementById(e.currentTarget.value)?.scrollIntoView()}>
    <option value="">{files.length} changed files</option>
    {#each files as file, i (file.path)}<option value={id+i}>{file.path}</option>{/each}
  </select>
  <select aria-label="Diff layout" bind:value={mode}><option value="unified">Unified</option><option value="split">Split</option></select>
</div>
{#each files as file, i (file.path)}
  <details open id={id+i} class="mb-3 overflow-hidden rounded-lg ring ring-kumo-line">
    <summary class="cursor-pointer bg-kumo-recessed p-3">{file.path} <span class="text-kumo-success">+{file.additions}</span> <span class="text-kumo-danger">−{file.deletions}</span></summary>
    <Render {...file} {mode} oldContents={file.oldFile?.contents} newContents={file.newFile?.contents} />
  </details>
{/each}
