<script lang="ts">
  import type { ArtifactsProps, ArtifactsLocation, ArtifactsRepoLocation, ArtifactsTab, ArtifactsRepoTarget, ArtifactsNewToken } from './artifacts-types';
  import { resolveLocation, joinPath, parentPath, findPaths, httpsRemote, defaultCloneCommands, timeAgo } from './artifacts-utils';
  import FileTree from './FileTree.svelte';
  import Preview from './Preview.svelte';
  import ArtifactsDiffList from './ArtifactsDiffList.svelte';

  let props: ArtifactsProps = $props();
  let internal = $state<ArtifactsLocation | null>();
  const location = $derived(props.location !== undefined ? props.location : internal !== undefined ? internal : props.defaultLocation);
  const view = $derived(location?.repo ? resolveLocation(location) : null);
  const namespaces = $derived(typeof props.namespace === 'string' ? [props.namespace] : props.namespace ?? []);
  const namespace = $derived(location?.namespace ?? namespaces[0] ?? '');
  let search = $state('');
  let finder = $state('');
  let sidebar = $state(true);
  let revision = $state(0);
  let offset = $state(0);
  let cursor = $state<string>();
  let busy = $state(false);
  let error = $state('');
  let token = $state<ArtifactsNewToken>();
  $effect(() => {
    const current = view;
    if (current) token = undefined;
  });
  const tabs = $derived<ArtifactsTab[]>(['files', 'commits', ...(props.compare ? ['compare' as const] : []), ...(props.tokens ? ['tokens' as const] : [])]);

  function navigate(next: ArtifactsLocation | null) {
    internal = next;
    finder = '';
    token = undefined;
    error = '';
    offset = 0;
    cursor = undefined;
    props.onLocationChange?.(next, { replace: false });
  }
  function destination(patch: Partial<ArtifactsRepoLocation>): ArtifactsRepoLocation {
    return { ...(location?.repo ? location : { repo: '' }), ...patch };
  }
  function change(patch: Partial<ArtifactsRepoLocation>) {
    if (location?.repo) navigate(destination(patch));
  }
  function openFile(file: string) {
    change({ file, path: parentPath(file), tab: 'files', commit: null });
  }
  function more(count: number, next?: string) {
    offset += count;
    cursor = next;
  }
  async function action(fn: () => Promise<void>) {
    if (busy) return;
    busy = true;
    error = '';
    try { await fn(); revision++; }
    catch (cause) { error = cause instanceof Error ? cause.message : String(cause); }
    finally { busy = false; }
  }
  $effect(() => {
    if (!props.refreshInterval || props.refreshInterval <= 0) return;
    const timer = setInterval(() => revision++, props.refreshInterval);
    return () => clearInterval(timer);
  });
  async function load(signal: AbortSignal) {
    const options = { signal };
    const page = { offset, cursor };
    if (!view) return { kind: 'repos' as const, list: await props.repos({ namespaces, query: search, ...page }, options) };
    const current = view;
    const target: ArtifactsRepoTarget = { namespace, repo: current.repo };
    const [repo, refs] = await Promise.all([props.repo(target, options), props.refs(target, options)]);
    const ref = current.ref || refs.defaultBranch || repo.default_branch || refs.branches[0]?.name || 'main';
    const shared = { repo, refs, ref, target };
    const revisionArgs = { ...target, ref };
    if (current.tab === 'tokens' && props.tokens) return { ...shared, kind: 'tokens' as const, list: await props.tokens({ ...target, ...page }, options) };
    if (current.tab === 'compare' && props.compare) {
      const base = current.base || refs.defaultBranch || ref;
      const head = current.head || ref;
      return { ...shared, kind: 'compare' as const, base, head, diff: await props.compare({ ...target, base, head, mode: current.compareMode }, options) };
    }
    if (current.tab === 'commits') {
      if (current.commit) {
        const args = { ...target, hash: current.commit };
        const detail = await props.commit(args, options);
        return { ...shared, kind: 'commit' as const, detail, diff: await props.commitDiff?.(args, options) };
      }
      return { ...shared, kind: 'commits' as const, list: await props.commits({ ...revisionArgs, ...page }, options) };
    }
    const [paths, entries, file] = await Promise.all([
      props.paths(revisionArgs, options).catch(() => [] as string[]),
      current.file ? [] : props.tree({ ...revisionArgs, path: current.path }, options),
      current.file ? props.file({ ...revisionArgs, path: current.file }, options) : undefined
    ]);
    return { ...shared, kind: 'files' as const, paths, entries, file };
  }
  let result = $state.raw<Promise<Awaited<ReturnType<typeof load>>>>();
  $effect(() => {
    const controller = new AbortController();
    revision;
    if (location?.view !== 'create') result = load(controller.signal);
    return () => controller.abort();
  });
</script>

 {#snippet link(next: ArtifactsLocation | null, label: string, active?: boolean)}
  {#if props.getHref}
    <a href={props.getHref(next)} aria-current={active ? 'page' : undefined} onclick={event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
      navigate(next);
    }}>{label}</a>
  {:else}
    <button aria-pressed={active} onclick={() => navigate(next)}>{label}</button>
  {/if}
{/snippet}

<section class={props.className} data-kumo-block="Artifacts" aria-label="Artifacts">
  {#if error}<p role="alert" class="text-kumo-danger">{error}</p>{/if}
  {#if location?.view === 'create'}
    {@const importing = location.mode === 'import'}
    <form class="grid max-w-md gap-3" onsubmit={e => {
      e.preventDefault();
      const fields = new FormData(e.currentTarget);
      const create = importing ? props.onImportRepo : props.onCreateRepo;
      if (create) void action(async () => {
        const created = await create({ namespace, name: String(fields.get('name')), mode: importing ? 'import' : 'empty', url: fields.get('url')?.toString() });
        navigate({ namespace, repo: created.name });
      });
    }}>
      <h2>{importing ? 'Import' : 'Create'} repository</h2>
      <label>Name <input required name="name" pattern="[a-zA-Z0-9][a-zA-Z0-9._\-]*" /></label>
      {#if importing}<label>Source <input type="url" name="url" required /></label>{/if}
      <button disabled={busy} type="submit">{importing ? 'Import' : 'Create'}</button>
      <button type="button" onclick={() => navigate(null)}>Cancel</button>
    </form>
  {:else}
    <header class="flex flex-wrap items-center gap-2 py-3">
      {@render link(null, 'Repositories')}
      {#if view}
        <span>/</span><strong>{view.repo}</strong>
      {:else}
        <input class="ms-auto" placeholder="Search repositories" aria-label="Search repositories" bind:value={search} oninput={() => { offset = 0; cursor = undefined; }} />
        {#if props.onCreateRepo}<button onclick={() => navigate({ view:'create' })}>Create repository</button>{/if}
        {#if props.onImportRepo}<button onclick={() => navigate({ view:'create', mode:'import' })}>Import</button>{/if}
      {/if}
    </header>
    {#await result}
      <p role="status">Loading…</p>
    {:then data}
      {#if data?.kind === 'repos'}
        {#each data.list.items as repo (JSON.stringify([repo.namespace,repo.name]))}
          <div class="flex items-center justify-between border-t border-kumo-line py-3">
            {@render link({ repo: repo.name, namespace: repo.namespace ?? namespace }, repo.name)}
            <span class="text-kumo-subtle">{repo.description}</span>
            {#if repo.last_push_at}{timeAgo(repo.last_push_at)}{/if}
          </div>
        {:else}<p>No repositories found.</p>{/each}
      {:else if data && view}
        {@const remote = httpsRemote(data.repo.remote)}
        <div class="mb-3 flex flex-wrap items-center gap-2 border-b border-kumo-line pb-3">
          {#each tabs as tab (tab)}
            {@render link(destination({tab, commit:null}), tab[0].toUpperCase() + tab.slice(1), view.tab === tab)}
          {/each}
          <select class="ms-auto" aria-label="Branch or tag" value={data.ref} onchange={e => change({ref:e.currentTarget.value, file:null, path:'', commit:null})}>
            <optgroup label="Branches">{#each data.refs.branches as branch (branch.name)}<option>{branch.name}</option>{/each}</optgroup>
            <optgroup label="Tags">{#each data.refs.tags as tag (tag.name)}<option>{tag.name}</option>{/each}</optgroup>
          </select>
          {#if remote}<button onclick={() => action(() => navigator.clipboard.writeText(defaultCloneCommands({repo:data.repo, remote}).git))}>Copy clone command</button>{/if}
          {#if props.onForkRepo}<button disabled={busy} onclick={() => {
            const name = prompt('Fork name');
            if (name) void action(async () => {
              const fork = await props.onForkRepo?.(name,data.target);
              if (fork) navigate({repo:fork.name, namespace});
            });
          }}>Fork</button>{/if}
          {#if props.onDeleteRepo}<button disabled={busy} onclick={() => {
            if (prompt('Type the repository name to delete it') === data.repo.name) void action(async () => {
              await props.onDeleteRepo?.(data.repo.name,data.target);
              navigate(null);
            });
          }}>Delete</button>{/if}
        </div>
        {#if data.kind === 'files'}
          <div class="mb-3 flex flex-wrap items-center gap-2">
            <button aria-expanded={sidebar} onclick={() => sidebar = !sidebar}>Files sidebar</button>
            {@render link(destination({file:null,path:''}), view.repo)}
            {#each view.path.split('/').filter(Boolean) as part,i (i)}
              / <button onclick={() => change({file:null,path:view?.path.split('/').slice(0,i+1).join('/')})}>{part}</button>
            {/each}
            <input class="ms-auto" placeholder="Find file" aria-label="Find file" bind:value={finder} />
          </div>
          {#if finder}
            {@const matches = findPaths(data.paths, finder)}
            {#if props.filterTreeOnSearch && sidebar}
              <FileTree paths={matches} select={openFile} icon={props.renderFileIcon} />
            {/if}
            {#each matches as path (path)}<div>{@render link(destination({file:path}), path)}</div>
            {:else}No matching files{/each}
          {:else}
            <div class="flex flex-col gap-3 md:flex-row">
              {#if sidebar}
                <div class="hidden w-60 shrink-0 md:block"><FileTree paths={data.paths} selected={view.file} select={openFile} icon={props.renderFileIcon} /></div>
                <select class="md:hidden" aria-label="Open file" onchange={e => openFile(e.currentTarget.value)}>
                  <option disabled selected>Open file</option>
                  {#each data.paths as path (path)}<option>{path}</option>{/each}
                </select>
              {/if}
              <div class="min-w-0 flex-1">
                {#if data.file}<Preview file={data.file} />
                {:else}
                  {#if view.path}<button onclick={() => change({path:parentPath(view?.path ?? '')})}>..</button>{/if}
                  {#each data.entries as entry (entry.name)}
                    {@const path = joinPath(view.path,entry.name)}
                    <div class="border-t border-kumo-line py-1">{@render link(destination(entry.type === 'tree' ? {path} : {file:path}), (entry.type === 'tree' ? '▸ ' : '▤ ') + entry.name)}</div>
                  {:else}Empty directory{/each}
                {/if}
              </div>
            </div>
          {/if}
        {:else if data.kind === 'commits'}
          {#each data.list.items as item (item.hash)}
            <div class="border-b border-kumo-line py-2">{@render link(destination({commit:item.hash}), item.hash.slice(0,7) + ' ' + item.message)} {item.author.name} · {timeAgo(item.committedAt)}</div>
          {:else}No commits{/each}
        {:else if data.kind === 'commit'}
          <button onclick={() => change({commit:null})}>All commits</button>
          <h3 class="py-3 font-semibold">{data.detail.commit.message}</h3>
          {#if data.diff}<ArtifactsDiffList files={data.diff.files} renderDiff={props.renderDiff} />
          {:else}{#each data.detail.files ?? [] as file (file.path)}<p>{file.status} {file.path}</p>{/each}{/if}
        {:else if data.kind === 'compare'}
          <form class="flex flex-wrap gap-2" onsubmit={e => {
            e.preventDefault();
            const form = new FormData(e.currentTarget);
            change({base:String(form.get('base')),head:String(form.get('head'))});
          }}>
            <input aria-label="Base" name="base" required value={data.base} />
            <input aria-label="Head" name="head" required value={data.head} />
            <button>Compare revisions</button>
          </form>
          <ArtifactsDiffList files={data.diff.files} renderDiff={props.renderDiff} />
        {:else if data.kind === 'tokens'}
          {#if props.onCreateToken}
            {#each (props.allowWriteTokens ? ['read','write'] : ['read']) as scope (scope)}
              <button disabled={busy} onclick={() => action(async () => { const current = view;
                const issued = await props.onCreateToken?.(scope === 'write' ? 'write' : 'read',data.target);
                if (current === view) token = issued; })}>Create {scope} token</button>
            {/each}
          {/if}
          {#if token}<p>Copy this token now. <code>{token.plaintext}</code> <button onclick={() => token = undefined}>Dismiss</button></p>{/if}
          {#each data.list.items as item (item.id)}
            <div class="border-b border-kumo-line py-2">{item.id} · {item.scope} · {item.state}
              {#if props.onRevokeToken && item.state === 'active'}<button disabled={busy} onclick={() => {
                if (confirm('Revoke this token?')) void action(async () => { await props.onRevokeToken?.(item.id,data.target); });
              }}>Revoke</button>{/if}
            </div>
          {:else}No tokens{/each}
        {/if}
      {/if}
      {#if data?.list}
        {#if offset}<button onclick={() => { offset = 0; cursor = undefined; }}>First page</button>{/if}
        {#if data.list.hasMore || data.list.cursor}<button onclick={() => more(data.list.items.length,data.list.cursor)}>Next page</button>{/if}
      {/if}
    {:catch cause}
      <p role="alert">{cause instanceof Error ? cause.message : 'Unable to load repository.'}</p>
      <button onclick={() => revision++}>Retry</button>
    {/await}
  {/if}
</section>

<style>
  section { color: var(--color-kumo-default); font-size: .875rem; }
  a, button, input, select { padding: .375rem .625rem; border-radius: .375rem; }
  input, select { border: 1px solid var(--color-kumo-line); background: var(--color-kumo-control); }
  button { cursor: pointer; font-weight: 500; }
  a:hover, a[aria-current], button:hover, button[aria-pressed=true] { background: var(--color-kumo-tint); }
  button:disabled { cursor: default; opacity: .5; }
</style>
