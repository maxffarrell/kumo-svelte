---
title: "Field"
description: "Associate a label, description and validation feedback with a form control."
sourceFile: "components/field"
---

<script>
  import { Field } from '#lib/components/field/index.js';
  import PropsTable from '#lib/docs/PropsTable.svelte';
</script>

<Field label="Project" labelFor="project" description="Choose a name for this project.">
  <input id="project" class="rounded-md bg-kumo-control p-2 ring ring-kumo-line" />
</Field>

## Usage

Match `labelFor` to the control's ID so clicking the label focuses the input.

```svelte
<script>
  import { Field } from 'kumo-svelte';
</script>

<Field label="Project" labelFor="name" error="Enter a project name.">
  <input id="name" required />
</Field>
```

## API

<PropsTable component="Field" />
