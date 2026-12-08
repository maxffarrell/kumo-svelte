<script lang="ts">
  import { Slider } from "kumo-svelte/components/slider";
</script>

<Slider
  label="Sampling rate"
  defaultValue={0.25}
  min={0}
  max={1}
  step={0.05}
  format={{ style: "percent" }}
  class="w-72 max-w-full"
/>
