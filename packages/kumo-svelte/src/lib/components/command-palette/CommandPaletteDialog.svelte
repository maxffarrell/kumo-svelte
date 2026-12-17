<script lang="ts">
  import { Dialog as DialogPrimitive } from 'bits-ui';
  import type { Snippet } from 'svelte';
  import { cn } from '#lib/utils/cn.js';

  import { applyFocus } from '#lib/utils/focus.js';
  interface Props {
    finalFocus?: import('#lib/utils/focus.js').FocusTarget;
    onOpenChangeComplete?: (open: boolean) => void;

    children?: Snippet;
    trigger?: Snippet<[Record<string, unknown>]>;
    class?: string;
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    onEscapeKeydown?: (event: KeyboardEvent) => void;
    onBackdropClick?: (event: MouseEvent) => void;
    container?: HTMLElement | string;
    [key: string]: unknown;
  }

  let {
    children,
    trigger,
    class: className,
    open = $bindable(false),
    onOpenChange,
    onBackdropClick,
    onEscapeKeydown,
    container,
    finalFocus, onOpenChangeComplete,
    ...rest
  }: Props = $props();

  function handleEscapeKeydown(event: KeyboardEvent) {
    if (event.isComposing || event.keyCode === 229) {
      event.preventDefault();
      return;
    }
    onEscapeKeydown?.(event);
  }

  function handleBackdropClick(event: MouseEvent) {
    if (onBackdropClick) {
      onBackdropClick(event);
    } else {
      open = false;
      onOpenChange?.(false);
    }
  }
</script>

<DialogPrimitive.Root bind:open {onOpenChange} {onOpenChangeComplete}>
  {#if trigger}
    <DialogPrimitive.Trigger>
      {#snippet child({ props })}
        {@render trigger(props)}
      {/snippet}
    </DialogPrimitive.Trigger>
  {/if}
  <DialogPrimitive.Portal to={container}>
    <DialogPrimitive.Overlay
      class="fixed inset-0 bg-kumo-overlay opacity-80 transition-opacity duration-150 motion-reduce:transition-none data-ending-style:opacity-0 data-starting-style:opacity-0"
      onclick={handleBackdropClick}
    />
    <DialogPrimitive.Content
      onCloseAutoFocus={(event) => { applyFocus(finalFocus, event); }}
      onEscapeKeydown={handleEscapeKeydown}
      class={cn(
        'fixed top-[10vh] left-1/2 w-full max-w-[calc(100vw-2rem)] -translate-x-1/2 overflow-hidden rounded-lg bg-kumo-base text-kumo-default shadow-lg ring ring-kumo-hairline outline-none transition-[scale,opacity] duration-150 motion-reduce:transition-none data-ending-style:scale-90 data-ending-style:opacity-0 data-starting-style:scale-90 data-starting-style:opacity-0 sm:max-w-2xl',
        className
      )}
      {...rest}
    >
      {@render children?.()}
    </DialogPrimitive.Content>
  </DialogPrimitive.Portal>
</DialogPrimitive.Root>
