<script lang="ts">
  import { Slider, SliderControl, SliderTrack, SliderThumb, createSliderController } from '@ui-sdk/svelte/slider';
  import { tick } from 'svelte';

  const controller = createSliderController();
  let value = $state([20, 70]);

  function captureKey(event: KeyboardEvent) {
    if (event.defaultPrevented || !(event.target instanceof HTMLElement)) return;
    if (event.key === 'PageUp' || event.key === 'PageDown') {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    const thumb = event.target.closest<HTMLElement>('[data-slot=slider-thumb]');
    if (event.key !== 'End' || thumb?.dataset.index !== '0') return;
    event.preventDefault();
    event.stopPropagation();
    value = [value[1], 100];
    void tick().then(() => controller.focus(1));
  }
</script>

<form data-slider="adapter" style:width="440px">
  <Slider
    {controller}
    bind:value={() => value, () => {}}
    step={5}
    onValueChange={(next) => { if (Array.isArray(next)) value = next; }}
  >
    <SliderControl style="height: 26px" onkeydowncapture={captureKey}>
      <SliderTrack style="height: 100%">
        <SliderThumb index={0} aria-label="Adapter minimum" style="width: 16px; height: 26px" />
        <SliderThumb index={1} aria-label="Adapter maximum" style="width: 16px; height: 26px" />
      </SliderTrack>
    </SliderControl>
  </Slider>
  {#each value as entry, index (index)}
    <input type="hidden" name="price" value={entry} />
  {/each}
  <output>{value.join(',')}</output>
  <button type="button" onclick={() => { value = [20, 70]; }}>Restore adapter range</button>
</form>
