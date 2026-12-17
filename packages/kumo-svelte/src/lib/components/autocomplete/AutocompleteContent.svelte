<script lang="ts">
  import type { Snippet } from 'svelte';
  import { getAutocompleteContext } from './context';
  import { cn } from '#lib/utils/cn.js';
  import { Combobox as ComboboxPrimitive } from 'bits-ui';

  type AutocompleteContentAlign = 'start' | 'center' | 'end';
  type AutocompleteContentSide = 'top' | 'right' | 'bottom' | 'left';
  type Offset = number | string;

  export interface Props {
    children?: Snippet;
    class?: string;
    align?: AutocompleteContentAlign;
    alignOffset?: Offset;
    side?: AutocompleteContentSide;
    sideOffset?: Offset;
    customAnchor?: ComboboxPrimitive.ContentProps['customAnchor'];
    strategy?: ComboboxPrimitive.ContentProps['strategy'];
    avoidCollisions?: ComboboxPrimitive.ContentProps['avoidCollisions'];
    collisionBoundary?: ComboboxPrimitive.ContentProps['collisionBoundary'];
    collisionPadding?: ComboboxPrimitive.ContentProps['collisionPadding'];
    sticky?: ComboboxPrimitive.ContentProps['sticky'];
    anchor?: ComboboxPrimitive.ContentProps['customAnchor'];
    positionMethod?: ComboboxPrimitive.ContentProps['strategy'];
    disableAnchorTracking?: boolean;
    collisionAvoidance?: { side?: 'flip' | 'shift' | 'none'; align?: 'flip' | 'shift' | 'none' };
    style?: string;
    [key: string]: unknown;
  }

  let {
    children,
    class: className,
    align = 'start',
    alignOffset = 0,
    side = 'bottom',
    sideOffset = 4,
    anchor, positionMethod, disableAnchorTracking, collisionAvoidance, style,
    ...rest
  }: Props = $props();
  const context = getAutocompleteContext('Autocomplete.Content');

  function toNumberOffset(val: Offset): number {
    if (typeof val === 'number') return val;
    const parsed = parseFloat(val);
    return isNaN(parsed) ? 0 : parsed;
  }
</script>

{#if context.open && context.hasTypedSinceFocus && context.filteredItems.length}
  <ComboboxPrimitive.Portal>
    <ComboboxPrimitive.Content
      class={cn(
        'z-50 flex max-h-[min(var(--bits-combobox-content-available-height),24rem)] max-w-(--bits-combobox-content-available-width) min-w-(--bits-combobox-anchor-width) flex-col overflow-hidden rounded-lg bg-kumo-control py-1.5 text-kumo-default shadow-lg ring ring-kumo-line outline-none',
        className
      )}
      side={side}
      sideOffset={toNumberOffset(sideOffset)}
      align={align}
      alignOffset={toNumberOffset(alignOffset)}
      customAnchor={anchor}
      avoidCollisions={collisionAvoidance?.side !== 'none' || collisionAvoidance.align !== 'none'}
      strategy={positionMethod ?? 'fixed'}
      updatePositionStrategy={disableAnchorTracking === false ? 'always' : 'optimized'}
      style={style}
      {...rest}
    >
      {@render children?.()}
    </ComboboxPrimitive.Content>
  </ComboboxPrimitive.Portal>
{/if}
