<script lang="ts">
  import {
    Dialog as DialogPrimitive,
    DialogBackdrop,
    DialogContent,
    DialogTrigger
  } from '@ui-sdk/svelte/dialog';
  import type { Snippet } from 'svelte';
  import { cn } from '#lib/utils/cn.js';

  interface Props {
    children?: Snippet;
    trigger?: Snippet<[Record<string, unknown>]>;
    class?: string;
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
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
    container,
    ...rest
  }: Props = $props();

  const portalContainer = $derived.by(() => {
    if (typeof document === 'undefined') return undefined;
    if (typeof container === 'string') {
      open;
      return document.querySelector(container) ?? document.body;
    }
    return container ?? document.body;
  });
</script>

{#snippet triggerChild({ props }: { props: Record<string, unknown> })}
  {@render trigger?.({
    ...props,
    'aria-expanded': open,
    'data-state': open ? 'open' : 'closed'
  })}
{/snippet}

<DialogPrimitive
  bind:open
  {onOpenChange}
  container={portalContainer}
  presentation="dialog"
  closeOnOutsidePress={!onBackdropClick}
  onDismissAttempt={({ reason, event }) => {
    if (reason === 'outside-press' && event instanceof MouseEvent) onBackdropClick?.(event);
  }}
>
  {#if trigger}
    <DialogTrigger render={triggerChild} />
  {/if}
  <DialogBackdrop
    class="fixed inset-0 bg-kumo-overlay opacity-80 transition-opacity duration-150 motion-reduce:transition-none data-ending-style:opacity-0 data-starting-style:opacity-0"
  />
  <DialogContent
    class={cn(
      'fixed top-[10vh] left-1/2 w-full max-w-[calc(100vw-2rem)] -translate-x-1/2 overflow-hidden rounded-lg bg-kumo-base text-kumo-default shadow-lg ring ring-kumo-hairline outline-none transition-[scale,opacity] duration-150 motion-reduce:transition-none data-ending-style:scale-90 data-ending-style:opacity-0 data-starting-style:scale-90 data-starting-style:opacity-0 sm:max-w-2xl',
      className
    )}
    {...rest}
  >
    {@render children?.()}
  </DialogContent>
</DialogPrimitive>
