<script module lang="ts">
  export type HoverGroup = { warmUntil: number };
</script>

<script lang="ts">
  import {
    Tooltip, TooltipTrigger, TooltipContent, createTooltipController
  } from '@ui-sdk/svelte/tooltip';
  import { onDestroy, type ComponentProps } from 'svelte';

  let { label, group, disabled = false, exit = "corridor" }: {
    label: string;
    group: HoverGroup;
    disabled?: boolean;
    exit?: 'corridor' | 'timer' | 'none';
  } = $props();
  let open = $state(false);
  let hovered = false;
  let focusOpened = false;
  let openingFromController = false;
  let opening: ReturnType<typeof setTimeout> | undefined;
  let closing: ReturnType<typeof setTimeout> | undefined;
  let trigger = $state<HTMLButtonElement>();
  let hint = $state<HTMLDivElement>();
  let transit: { left: number; right: number; top: number; bottom: number } | undefined;
  const controller = createTooltipController();
  const delay = 300;

  const change: NonNullable<ComponentProps<typeof Tooltip>['onOpenChange']> = (next, details) => {
    if (next && !openingFromController && details.reason === 'trigger-hover' && performance.now() >= group.warmUntil) {
      details.cancel();
      clearTimeout(opening);
      opening = setTimeout(() => {
        if (!hovered || disabled) return;
        openingFromController = true;
        controller.setOpen(true, { reason: 'trigger-hover', event: details.event });
        openingFromController = false;
      }, delay);
      return;
    }
    if (!next) stopTracking();
    focusOpened = next && details.reason === 'trigger-focus';
    open = next;
    group.warmUntil = next ? Infinity : performance.now() + delay;
  };

  function stopTracking() {
    clearTimeout(closing);
    transit = undefined;
  }

  function close() {
    stopTracking();
    controller.close();
  }

  function leave(event: PointerEvent, destination: HTMLElement | undefined) {
    stopTracking();
    if (!open || focusOpened || !trigger || !hint || !destination || exit === 'none') return;
    if (event.relatedTarget instanceof Node && destination.contains(event.relatedTarget)) return;
    if (exit === 'timer') {
      closing = setTimeout(close, 120);
      return;
    }

    // This probe has a top-positioned hint. Bound the traversable gap by both live rectangles.
    const from = trigger.getBoundingClientRect();
    const to = hint.getBoundingClientRect();
    transit = {
      left: Math.min(from.left, to.left) - 1,
      right: Math.max(from.right, to.right) + 1,
      top: to.bottom - 1,
      bottom: from.top + 1
    };
    closing = setTimeout(close, 180);
  }

  function track(event: PointerEvent) {
    if (!transit) return;
    const { clientX, clientY } = event;
    if (clientX < transit.left || clientX > transit.right ||
        clientY < transit.top || clientY > transit.bottom) {
      close();
      return;
    }
    clearTimeout(closing);
    closing = setTimeout(close, 180);
  }

  onDestroy(() => {
    clearTimeout(opening);
    stopTracking();
  });
</script>

<svelte:document onpointermove={track} />

<Tooltip {controller} bind:open delay={0} disabled={disabled && !open} onOpenChange={change}>
  <TooltipTrigger
    onpointerenter={() => { hovered = true; stopTracking(); }}
    onpointerleave={(event) => { hovered = false; clearTimeout(opening); leave(event, hint); }}
  >
    {#snippet render({ props })}
      <button {...props} bind:this={trigger}>{label}</button>
    {/snippet}
  </TooltipTrigger>
  <TooltipContent side="top" sideOffset={36} class="adapter-tooltip-probe rounded-md bg-kumo-base p-2"
    onpointerenter={stopTracking} onpointerleave={(event) => leave(event, trigger)}>
    {#snippet render({ props })}
      <div {...props} bind:this={hint}>{label} hint</div>
    {/snippet}
  </TooltipContent>
</Tooltip>
