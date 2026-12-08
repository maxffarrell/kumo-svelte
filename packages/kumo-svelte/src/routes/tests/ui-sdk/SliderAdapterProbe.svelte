<script lang="ts">
  import { Slider, SliderControl, SliderTrack, SliderThumb, createSliderController } from '@ui-sdk/svelte/slider';
  import { tick } from 'svelte';

  let { pointerCrossing = false }: { pointerCrossing?: boolean } = $props();
  const controller = createSliderController();
  let value = $state([20, 70]);
  let committed = $state('');
  let gesture: { pointerId: number; fixed: number; moving: number; track: DOMRect; offset: number } | undefined;

  function startDrag(event: PointerEvent) {
    if (!pointerCrossing || event.button !== 0 || gesture ||
        !(event.currentTarget instanceof HTMLElement) || !(event.target instanceof HTMLElement)) return;
    const thumb = event.target.closest<HTMLElement>('[data-slot=slider-thumb]');
    const track = event.currentTarget.querySelector('[data-slot=slider-track]')?.getBoundingClientRect();
    if (!thumb || !track?.width) return;

    const moving = Number(thumb.dataset.index);
    const thumbBox = thumb.getBoundingClientRect();
    gesture = {
      pointerId: event.pointerId,
      fixed: value[1 - moving],
      moving,
      track,
      offset: event.clientX - (thumbBox.x + thumbBox.width / 2)
    };
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    controller.focus(moving);
  }

  function moveDrag(event: PointerEvent) {
    if (!gesture || event.pointerId !== gesture.pointerId) return;
    const { fixed, track, offset } = gesture;
    const position = (event.clientX - offset - track.x) / track.width;
    const next = Math.max(0, Math.min(100, Math.round(position * 20) * 5));
    const moving = next === fixed ? gesture.moving : Number(next > fixed);
    event.stopPropagation();
    value = moving === 0 ? [next, fixed] : [fixed, next];
    if (gesture.moving !== moving) {
      gesture.moving = moving;
      void tick().then(() => controller.focus(moving));
    }
  }

  function finishDrag(event: PointerEvent) {
    if (event.pointerId !== gesture?.pointerId) return;
    gesture = undefined;
    if (event.type === 'pointerup') committed = value.join(',');
  }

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

<form data-slider={pointerCrossing ? 'pointer-adapter' : 'adapter'} style:width="440px">
  <Slider
    {controller}
    bind:value={() => value, () => {}}
    step={5}
    onValueChange={(next) => { if (Array.isArray(next)) value = next; }}
  >
    <SliderControl style="height: 26px" onkeydowncapture={captureKey}
      onpointerdowncapture={startDrag} onpointermovecapture={moveDrag}
      onpointerupcapture={finishDrag} onpointercancelcapture={finishDrag}
    >
      <SliderTrack style="height: 100%">
        <SliderThumb index={0} aria-label="Adapter minimum" aria-valuemin={pointerCrossing ? 0 : undefined}
          aria-valuemax={pointerCrossing ? 100 : undefined} style="width: 16px; height: 26px" />
        <SliderThumb index={1} aria-label="Adapter maximum" aria-valuemin={pointerCrossing ? 0 : undefined}
          aria-valuemax={pointerCrossing ? 100 : undefined} style="width: 16px; height: 26px" />
      </SliderTrack>
    </SliderControl>
  </Slider>
  {#each value as entry, index (index)}
    <input type="hidden" name="price" value={entry} />
  {/each}
  <output>{value.join(',')}</output>
  {#if pointerCrossing}<span data-commit>{committed}</span>{/if}
  <button type="button" onclick={() => { value = [20, 70]; }}>Restore adapter range</button>
</form>
