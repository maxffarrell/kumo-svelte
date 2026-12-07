<script lang="ts">
  import { Slider } from "kumo-svelte/components/slider";
</script>

<Slider
  label="Price range"
  defaultValue={[25, 75]}
  getAriaLabel={(index) => (index === 0 ? "Minimum price" : "Maximum price")}
  class="w-72 max-w-full"
/>
