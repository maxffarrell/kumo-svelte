<script lang="ts">
  import { PopoverTitle as SDKPopoverTitle } from '@ui-sdk/svelte/popover';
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
  const classes = $derived(cn('m-0 text-base leading-6 font-medium', className));
</script>

{#if context?.usesSDK}
  <SDKPopoverTitle class={classes} {...rest}>{@render children?.()}</SDKPopoverTitle>
{:else}
  <h2 class={classes} {...rest}>{@render children?.()}</h2>
{/if}
