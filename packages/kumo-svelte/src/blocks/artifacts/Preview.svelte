<script lang="ts">
  import type { ArtifactsFile } from './artifacts-types';
  import { CodeHighlighted } from '#lib/components/code/index.js';
  import { fileByteSize, formatBytes, downloadFile } from './artifacts-utils';
  import { parseDelimited, MAX_TABLE_ROWS, patchFiles } from './previews';
  import ArtifactsDiffList from './ArtifactsDiffList.svelte';
  let { file }: { file: ArtifactsFile } = $props();
  let plain = $state(false);
  const ext = $derived(file.path.split('.').at(-1)?.toLowerCase() ?? '');
  const text = $derived(file.file.contents);
  const bytes = $derived(fileByteSize(file));
  const url = $derived(file.url && /^(https?:|blob:|data:(image\/|application\/pdf)|\/)/i.test(file.url) ? file.url : undefined);
  const languages = { js: 'javascript', ts: 'typescript', tsx: 'tsx', jsx: 'jsx', json: 'json', py: 'python', svelte: 'svelte', sql: 'sql', css: 'css', html: 'html', sh: 'bash', yml: 'yaml', yaml: 'yaml', md: 'markdown' } as const;
  const lang = $derived(Object.hasOwn(languages, ext) ? languages[ext as keyof typeof languages] : undefined);
  function pretty(value: string) {
    try { return JSON.stringify(JSON.parse(value), null, 2); } catch { return value; }
  }
</script>
<section class="overflow-hidden rounded-lg ring ring-kumo-line">
  <header class="flex flex-wrap items-center gap-3 bg-kumo-recessed p-3">
    <strong class="me-auto">{file.path}</strong>{formatBytes(bytes)}
    {#if !file.isBinary}<button onclick={() => plain = !plain}>{plain ? 'Preview' : 'Raw'}</button>{/if}
    {#if !file.url || url}<button onclick={() => downloadFile(file)}>Download</button>{/if}
  </header>
  <div class="overflow-auto p-4">
    {#if bytes > (ext === 'pdf' ? 50 : 1) * 1024 * 1024}
      File too large to preview.
    {:else if url && ext === 'pdf'}
      <iframe title={file.path} sandbox="" src={url} class="h-120 w-full"></iframe>
    {:else if url && /^(png|gif|jpe?g|webp|svg|avif)$/.test(ext)}
      <img alt={file.path} src={url} class="mx-auto max-h-120" />
    {:else if file.isBinary}
      Binary file
    {:else if plain}
      <pre>{text}</pre>
    {:else if ext === 'csv' || ext === 'tsv'}
      {@const rows = parseDelimited(text, ext === 'csv' ? ',' : '\t')}
      <table class="w-full text-start"><tbody>
        {#each rows.slice(0, MAX_TABLE_ROWS) as row, i (i)}
          <tr class="border-b border-kumo-line">{#each row as cell, j (j)}
            {#if i === 0}<th class="p-2 text-start">{cell}</th>{:else}<td class="p-2">{cell}</td>{/if}
          {/each}</tr>
        {/each}
      </tbody></table>
      {#if rows.length > MAX_TABLE_ROWS}Showing the first {MAX_TABLE_ROWS} rows.{/if}
    {:else if ext === 'diff' || ext === 'patch'}
      <ArtifactsDiffList files={patchFiles(text)} />
    {:else if ext === 'md' || ext === 'markdown'}
      {#each text.split('```') as segment, i (i)}
        {#if i % 2}
          <pre class="rounded bg-kumo-recessed p-3">{segment.slice(segment.indexOf('\n') + 1)}</pre>
        {:else}
          {#each segment.split('\n') as line, j (j)}
            {#if line.startsWith('# ')}<h2 class="my-3 text-2xl font-semibold">{line.slice(2)}</h2>
            {:else if /^#{2,6} /.test(line)}<h3 class="my-2 text-lg font-semibold">{line.replace(/^#+ /,'')}</h3>
            {:else}<p class="min-h-3">{#each line.replace(/^[-*] /,'• ').split('**') as part, k (k)}{#if k%2}<strong>{part}</strong>{:else}{part}{/if}{/each}</p>{/if}
          {/each}
        {/if}
      {/each}
    {:else if lang && text.length <= 100000}
      <CodeHighlighted code={ext === 'json' ? pretty(text) : text} {lang} />
    {:else}
      <pre>{text}</pre>
    {/if}
  </div>
</section>
