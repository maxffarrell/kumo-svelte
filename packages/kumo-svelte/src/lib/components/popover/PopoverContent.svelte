<script lang="ts">
  import { Popover as PopoverPrimitive } from "bits-ui";
  import type { Snippet } from "svelte";
  import PopoverArrowGraphic from './PopoverArrowGraphic.svelte';
  import { cn } from "#lib/utils/cn.js";

  type PopoverSide = "top" | "bottom" | "left" | "right";
  type PopoverAlign = "start" | "center" | "end";

  interface Props {
    children?: Snippet;
    class?: string;
    side?: PopoverSide;
    align?: PopoverAlign;
    sideOffset?: number;
    alignOffset?: number;
    strategy?: "absolute" | "fixed";
    positionMethod?: "absolute" | "fixed";
    anchor?: HTMLElement | { getBoundingClientRect: () => DOMRect } | null;
    customAnchor?:
      HTMLElement | { getBoundingClientRect: () => DOMRect } | null;
    container?: HTMLElement | string;
    [key: string]: unknown;
  }

  let {
    children,
    class: className,
    side = "bottom",
    align = "center",
    sideOffset = 8,
    alignOffset = 0,
    strategy,
    positionMethod,
    anchor = null,
    customAnchor = null,
    container,
    ...rest
  }: Props = $props();

  let contentClass = $derived(
    cn(
      "kumo-popover-popup flex flex-col rounded-lg bg-kumo-base px-4 py-3 text-sm text-kumo-default",
      "z-50",
      "shadow-md outline outline-kumo-line",
      className,
    ),
  );
</script>

<PopoverPrimitive.Portal to={container}>
  <PopoverPrimitive.Content
    class="z-50 origin-(--bits-floating-transform-origin) transition-[scale,opacity] duration-150 motion-reduce:transition-none data-starting-style:opacity-0 data-ending-style:opacity-0"
    {side}
    {align}
    {sideOffset}
    {alignOffset}
    strategy={strategy ?? positionMethod ?? "absolute"}
    customAnchor={anchor ?? customAnchor}
    {...rest}
  >
    <PopoverPrimitive.Arrow
      width={20}
      height={10}
      class={cn(
        "kumo-popover-arrow flex",
        "data-[side=bottom]:-top-2",
        "data-[side=left]:right-[-13px] data-[side=left]:rotate-90",
        "data-[side=right]:left-[-13px] data-[side=right]:-rotate-90",
        "data-[side=top]:-bottom-2 data-[side=top]:rotate-180",
      )}
    >
      <PopoverArrowGraphic />
    </PopoverPrimitive.Arrow>
    <div class={contentClass}>{@render children?.()}</div>
  </PopoverPrimitive.Content>
</PopoverPrimitive.Portal>

<style>
  :global(.kumo-popover-arrow[data-side="top"]) {
    top: auto !important;
    bottom: -8px !important;
    transform: none !important;
  }

  :global(.kumo-popover-arrow[data-side="bottom"]) {
    top: -8px !important;
    bottom: auto !important;
    transform: none !important;
  }

  :global(.kumo-popover-arrow[data-side="left"]) {
    right: -13px !important;
    left: auto !important;
    transform-origin: center center !important;
    transform: none !important;
  }

  :global(.kumo-popover-arrow[data-side="right"]) {
    right: auto !important;
    left: -13px !important;
    transform-origin: center center !important;
    transform: none !important;
  }
</style>
