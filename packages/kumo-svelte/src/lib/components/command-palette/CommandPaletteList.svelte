<script lang="ts">
  import { Command as CommandPrimitive } from 'bits-ui';
  import type { ComponentProps, Snippet } from 'svelte';
  import { CommandList as SDKPart } from '@ui-sdk/svelte/command';
  import { getCommandPaletteContext } from './context';
  import { cn } from '#lib/utils/cn.js';

  interface Props {
    children?: Snippet;
    class?: string;
    child?: ComponentProps<typeof CommandPrimitive.List>['child'];
    [key: string]: unknown;
  }

  let { child, children, class: className, ...rest }: Props = $props();
  const context = getCommandPaletteContext();
  const classes = $derived(cn('relative min-h-0 flex-1 overflow-y-auto rounded-b-lg bg-kumo-base px-2 py-2 scroll-py-2 ring-1 ring-kumo-hairline', className));
</script>

{#snippet renderChild({ props }: { props: Record<string, unknown> })}
  {@render child?.({ props })}
{/snippet}

{#if context?.usesSDK}
  <SDKPart render={child ? renderChild : undefined} aria-label="Suggestions..." class={classes} {...rest}>{@render children?.()}</SDKPart>
{:else}
<CommandPrimitive.List
  class={classes}
  {...rest}
>
  {@render children?.()}
</CommandPrimitive.List>
{/if}
