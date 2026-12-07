<script lang="ts">
  import { Slider } from "kumo-svelte/components/slider";
</script>

<div class="flex w-72 max-w-full flex-col gap-6">
  <Slider label="Small" size="sm" defaultValue={30} />
  <Slider label="Base" defaultValue={30} />
</div>
