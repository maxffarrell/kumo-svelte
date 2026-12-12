<script lang="ts">
  import { Popover as PopoverPrimitive } from 'bits-ui';
  import { PopoverClose as SDKPopoverClose } from '@ui-sdk/svelte/popover';
  import type { Snippet } from 'svelte';
  import { getPopoverContext } from './context';
  import { cn } from '#lib/utils/cn.js';

  interface Props {
    children?: Snippet;
    child?: Snippet<[{ props: Record<string, unknown> }]>;
    class?: string;
    type?: 'button' | 'submit' | 'reset';
    [key: string]: unknown;
  }

  let { children, child: renderChild, class: className, type = 'button', ...rest }: Props = $props();
  const context = getPopoverContext();
</script>

{#snippet defaultCloseChild({ props }: { props: Record<string, unknown> })}
  <button {...props} class={cn(className, props.class as string | undefined)} {type}>
    {@render children?.()}
  </button>
{/snippet}

{#if context?.usesSDK}
  <SDKPopoverClose {type} {...rest} render={renderChild ?? defaultCloseChild} />
{:else}
  <PopoverPrimitive.Close {type} {...rest} child={renderChild ?? defaultCloseChild} />
{/if}
