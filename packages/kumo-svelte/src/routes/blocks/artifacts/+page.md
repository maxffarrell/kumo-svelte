---
title: "Artifacts"
description: "Browse repositories, inspect files and compare revisions using your own Artifacts loaders."
sourceFile: "blocks/artifacts"
---

<script>
  import ArtifactsDemo from '#lib/docs/ArtifactsDemo.svelte';
</script>

<ArtifactsDemo />

## Install

```sh
npx kumo-svelte add Artifacts
```

The CLI copies the browser, file tree, previews and diff engine into your project. Import the block from the installed directory.

```svelte
<script lang="ts">
  import { Artifacts, type ArtifactsLoaders } from './components/kumo/artifacts';
  let { loaders }: { loaders: ArtifactsLoaders } = $props();
</script>

<Artifacts {...loaders} namespace="team" />
```

## Connect a repository

Provide asynchronous loaders for `repos`, `repo`, `refs`, `tree`, `paths`, `file`, `commits` and `commit`. Each receives a request and an options object containing an abort signal. Keep credentials on the server and check access there for each operation.

Add `compare` and `commitDiff` for split and unified diffs. The `tokens` loader enables the Tokens tab. Supply mutation callbacks only for actions available to the current user.

Use `defaultLocation` to start in a repository or control `location` with `onLocationChange`. The installed barrel exports `parseLocation` and `formatLocation` for URL synchronization.
