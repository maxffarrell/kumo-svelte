<script lang="ts">
  import { Command as CommandPrimitive } from 'bits-ui';
  import type { ComponentProps, Snippet } from 'svelte';
  import { CommandItem as SDKItem } from '@ui-sdk/svelte/command';
  import { getCommandPaletteContext } from './context';
  import { cn } from '#lib/utils/cn.js';

  interface Props {
    children?: Snippet;
    child?: ComponentProps<typeof CommandPrimitive.Item>['child'];
    class?: string;
    value: unknown;
    keywords?: string[];
    disabled?: boolean;
    forceMount?: boolean;
    onSelect?: () => void;
    onclick?: (event: MouseEvent) => void;
    [key: string]: unknown;
  }

  let { children, class: className, value, keywords, disabled, forceMount, onSelect, onclick, child, ...rest }: Props = $props();
  const context = getCommandPaletteContext();
  const classes = $derived(cn(
    'group flex w-full cursor-pointer select-none items-center gap-3 rounded-lg px-2 py-1.5 text-left text-base text-kumo-default outline-none transition-colors data-[disabled]:cursor-default data-[disabled]:opacity-50 data-[selected]:bg-kumo-overlay data-[highlighted]:bg-kumo-overlay',
    className
  ));
</script>

{#if context?.usesSDK}
  <SDKItem value={String(value)} data-value={String(value)} {keywords} {disabled} {onclick} onSelect={() => onSelect?.()}
    class={classes} {...rest}>
    {#snippet render({ props, state })}
      {#if child}
        {@render child({ props: { ...props, 'data-selected': state.highlighted ? '' : undefined } })}
      {:else}
        <div {...props} data-selected={state.highlighted ? '' : undefined}>{@render children?.()}</div>
      {/if}
    {/snippet}
  </SDKItem>
{:else}
<CommandPrimitive.Item
  value={String(value)}
  {keywords}
  {disabled}
  {forceMount}
  {onSelect}
  {onclick}
  {child}
  class={classes}
  {...rest}
>
  {@render children?.()}
</CommandPrimitive.Item>
{/if}
