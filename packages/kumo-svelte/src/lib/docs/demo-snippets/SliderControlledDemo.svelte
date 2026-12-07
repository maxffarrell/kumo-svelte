<script lang="ts">
  import { Slider } from "kumo-svelte/components/slider";

  let value = $state(50);
</script>

<div class="flex w-72 max-w-full flex-col gap-3">
  <Slider label="Brightness" bind:value />
  <p class="text-sm text-kumo-subtle">Brightness: {value}%</p>
</div>
