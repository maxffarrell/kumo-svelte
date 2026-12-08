<script lang="ts">
  import { Popover as PopoverPrimitive } from "bits-ui";
  import type { Snippet } from "svelte";
  import PopoverArrowGraphic from './PopoverArrowGraphic.svelte';
  import { cn } from "#lib/utils/cn.js";
  let {
    children,
    class: className,
    ...rest
  }: { children?: Snippet; class?: string; [key: string]: unknown } = $props();
</script>

<PopoverPrimitive.Arrow
  data-kumo-component="Popover"
  data-kumo-part="arrow"
  {...rest}
  width={20}
  height={10}
  class={cn(
    "kumo-popover-arrow flex",
    className,
    "data-[side=bottom]:-top-2",
    "data-[side=left]:right-[-13px] data-[side=left]:rotate-90",
    "data-[side=right]:left-[-13px] data-[side=right]:-rotate-90",
    "data-[side=top]:-bottom-2 data-[side=top]:rotate-180",
  )}
>
  {#if children}{@render children()}{:else}<PopoverArrowGraphic />{/if}
</PopoverPrimitive.Arrow>
