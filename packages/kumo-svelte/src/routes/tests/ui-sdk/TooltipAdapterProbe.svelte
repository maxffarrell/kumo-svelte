<script module lang="ts">
  export type HoverGroup = { warmUntil: number };
</script>

<script lang="ts">
  import {
    Tooltip, TooltipTrigger, TooltipContent, createTooltipController
  } from '@ui-sdk/svelte/tooltip';
  import { onDestroy, type ComponentProps } from 'svelte';

  let { label, group, disabled = false, timedExit = true }: {
    label: string;
    group: HoverGroup;
    disabled?: boolean;
    timedExit?: boolean;
  } = $props();
  let open = $state(false);
  let hovered = false;
  let openingFromController = false;
  let opening: ReturnType<typeof setTimeout> | undefined;
  let closing: ReturnType<typeof setTimeout> | undefined;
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
    open = next;
    group.warmUntil = next ? Infinity : performance.now() + delay;
  };

  function leave() {
    clearTimeout(closing);
    if (timedExit) closing = setTimeout(() => controller.close(), 120);
  }

  onDestroy(() => {
    clearTimeout(opening);
    clearTimeout(closing);
  });
</script>

<Tooltip {controller} bind:open delay={0} disabled={disabled && !open} onOpenChange={change}>
  <TooltipTrigger
    onpointerenter={() => { hovered = true; clearTimeout(closing); }}
    onpointerleave={() => { hovered = false; clearTimeout(opening); leave(); }}
  >{label}</TooltipTrigger>
  <TooltipContent side="top" sideOffset={36} class="adapter-tooltip-probe rounded-md bg-kumo-base p-2"
    onpointerenter={() => clearTimeout(closing)} onpointerleave={leave}>
    {label} hint
  </TooltipContent>
</Tooltip>
