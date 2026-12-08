<script lang="ts">
  import { PopoverDescription as SDKPopoverDescription } from '@ui-sdk/svelte/popover';
  import type { Snippet } from 'svelte';
  import { getPopoverContext } from './context';
  import { cn } from '#lib/utils/cn.js';

  interface Props {
    children?: Snippet;
    class?: string;
    [key: string]: unknown;
  }

  let { children, class: className, ...rest }: Props = $props();
  const context = getPopoverContext();
  const classes = $derived(cn('m-0 text-base leading-6 text-kumo-subtle', className));
</script>

{#if context?.usesSDK}
  <SDKPopoverDescription class={classes} {...rest}>{@render children?.()}</SDKPopoverDescription>
{:else}
  <p class={classes} {...rest}>{@render children?.()}</p>
{/if}
