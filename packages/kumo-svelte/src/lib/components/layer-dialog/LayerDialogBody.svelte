<script module lang="ts">
  export interface LayerDialogBodyProps {
    children?: import("svelte").Snippet;
    class?: string;
    type?: import('@ui-sdk/svelte/scroll-area').ScrollAreaType;
    scrollHideDelay?: number;
    [key: string]: unknown;
  }
</script>

<script lang="ts">
  import {
    ScrollArea,
    ScrollAreaContent,
    ScrollAreaViewport,
    ScrollAreaScrollbar,
    ScrollAreaThumb
  } from '@ui-sdk/svelte/scroll-area';
  let { children, class: className, type = 'hover', scrollHideDelay = 600, ...rest }: LayerDialogBodyProps = $props();
</script>

<ScrollArea
  {type}
  {scrollHideDelay}
  data-layer-dialog-body
  class="relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-b-lg"
  {...rest}
>
  <ScrollAreaViewport
    data-scroll-area-viewport
    class={[
      "no-scrollbar min-h-0 flex-1 overscroll-none px-4 pt-0.5 pb-4 sm:px-4.5 sm:pb-4.5",
      className,
    ]}
  >
    <ScrollAreaContent>{@render children?.()}</ScrollAreaContent>
  </ScrollAreaViewport>
  <ScrollAreaScrollbar
    orientation="vertical"
    class="my-1.5 mr-0.5 w-2 p-px opacity-0 transition-opacity data-visible:opacity-100"
  >
    <ScrollAreaThumb
      class="w-full rounded-full bg-kumo-contrast opacity-10 hover:opacity-20 active:opacity-30"
    />
  </ScrollAreaScrollbar>
</ScrollArea>
