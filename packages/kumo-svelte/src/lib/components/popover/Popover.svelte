<script lang="ts">
  import { Popover as PopoverPrimitive } from 'bits-ui';
  import {
    Popover as SDKPopover,
    PopoverArrow as SDKPopoverArrow,
    PopoverContent as SDKPopoverContent,
    PopoverDescription as SDKPopoverDescription,
    PopoverTitle as SDKPopoverTitle,
    PopoverTrigger as SDKPopoverTrigger,
    type PopoverOpenChangeReason
  } from '@ui-sdk/svelte/popover';
  import { onDestroy, type Snippet } from 'svelte';
  import { setPopoverContext } from './context';
  import { cn } from '#lib/utils/cn.js';
  import PopoverContent from './PopoverContent.svelte';
  import PopoverDescription from './PopoverDescription.svelte';
  import PopoverTitle from './PopoverTitle.svelte';
  import PopoverArrowGraphic from './PopoverArrowGraphic.svelte';

  interface Props {
    trigger?: Snippet<[Record<string, unknown>]>;
    children?: Snippet;
    class?: string;
    open?: boolean;
    title?: string;
    description?: string;
    side?: 'top' | 'bottom' | 'left' | 'right';
    align?: 'start' | 'center' | 'end';
    sideOffset?: number;
    alignOffset?: number;
    openOnHover?: boolean;
    delay?: number;
    onOpenChange?: (open: boolean) => void;
    onOpenChangeComplete?: (open: boolean) => void;
    [key: string]: unknown;
  }

  let {
    trigger,
    children,
    class: className,
    open = $bindable(false),
    title,
    description,
    side = 'bottom',
    align = 'center',
    sideOffset = 0,
    alignOffset = 0,
    openOnHover = false,
    delay = 700,
    onOpenChange,
    onOpenChangeComplete,
    ...rest
  }: Props = $props();

  const triggerOwner = $props.id();
  const usesSDK = $derived(Boolean(trigger) && Object.keys(rest).length === 0);
  let outsidePress: AbortController | undefined;
  onDestroy(() => outsidePress?.abort());

  const contentClass = $derived(cn(
    'kumo-popover-popup flex min-w-48 flex-col rounded-lg bg-kumo-base px-4 py-3 text-sm text-kumo-default',
    'z-50 shadow-md outline outline-kumo-line',
    className
  ));
  const portalContainer = typeof document === 'undefined' ? undefined : document.body;

  function handleOpenChange(next: boolean, details: { reason: PopoverOpenChangeReason; event?: Event }) {
    outsidePress?.abort();
    if (!next && details.reason === 'outside-press') {
      function focusTrigger() {
        if (!open) {
          document.querySelector<HTMLElement>(`[data-kumo-popover-owner="${triggerOwner}"]`)?.focus({ preventScroll: true });
        }
      }

      // Wait until the outside press gives focus to its pointer target.
      if (details.event instanceof PointerEvent && details.event.type === 'pointerdown') {
        const pointerId = details.event.pointerId;
        const pending = outsidePress = new AbortController();
        document.addEventListener('pointerup', event => {
          if (event.pointerId !== pointerId) return;
          pending.abort();
          requestAnimationFrame(focusTrigger);
        }, { capture: true, signal: pending.signal });
        document.addEventListener('pointercancel', () => pending.abort(), { once: true, signal: pending.signal });
      } else {
        requestAnimationFrame(focusTrigger);
      }
    }
    open = next;
    onOpenChange?.(next);
  }
  setPopoverContext({
    get open() { return open; },
    get usesSDK() { return usesSDK; },
  });
</script>

{#snippet triggerChild({ props }: { props: Record<string, unknown> })}
  {@render trigger?.({
    ...props,
    'aria-expanded': open,
    'data-popover-trigger': '',
    'data-kumo-popover-owner': triggerOwner,
    'data-state': open ? 'open' : 'closed'
  })}
{/snippet}

{#if usesSDK}
  <SDKPopover bind:open {openOnHover} {delay} closeDelay={300} presentation="popover"
    container={portalContainer} onOpenChange={handleOpenChange} {onOpenChangeComplete}>
    <SDKPopoverTrigger render={triggerChild} />
    <SDKPopoverContent
      class="group z-50 origin-(--transform-origin) transition-[scale,opacity] duration-150 motion-reduce:transition-none data-starting-style:opacity-0 data-ending-style:opacity-0"
      {side}
      {align}
      {sideOffset}
      {alignOffset}
      finalFocus="trigger"
    >
      <SDKPopoverArrow class="flex">
        <div class="group-data-[side=left]:rotate-90 group-data-[side=right]:-rotate-90 group-data-[side=top]:rotate-180">
          <PopoverArrowGraphic />
        </div>
      </SDKPopoverArrow>
      <div class={contentClass}>
        {#if title}<SDKPopoverTitle class="m-0 text-base leading-6 font-medium">{title}</SDKPopoverTitle>{/if}
        {#if description}<SDKPopoverDescription class="m-0 text-base leading-6 text-kumo-subtle">{description}</SDKPopoverDescription>{/if}
        {@render children?.()}
      </div>
    </SDKPopoverContent>
  </SDKPopover>
{:else}
  <PopoverPrimitive.Root bind:open {onOpenChange} {onOpenChangeComplete} {...rest}>
    {#if trigger}
      <PopoverPrimitive.Trigger openOnHover={openOnHover} openDelay={delay} child={triggerChild} />
      <PopoverContent class={cn('min-w-48', className)} {side} {align} {sideOffset} {alignOffset}>
        {#if title}<PopoverTitle>{title}</PopoverTitle>{/if}
        {#if description}<PopoverDescription>{description}</PopoverDescription>{/if}
        {@render children?.()}
      </PopoverContent>
    {:else}
      {@render children?.()}
    {/if}
  </PopoverPrimitive.Root>
{/if}
