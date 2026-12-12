<script lang="ts">
  import { Command as CommandPrimitive } from 'bits-ui';
  import type { ComponentProps, Snippet } from 'svelte';
  import { CommandGroupLabel as SDKPart } from '@ui-sdk/svelte/command';
  import { getCommandPaletteContext } from './context';
  import { cn } from '#lib/utils/cn.js';

  interface Props {
    children?: Snippet;
    class?: string;
    child?: ComponentProps<typeof CommandPrimitive.GroupHeading>['child'];
    [key: string]: unknown;
  }

  let { child, children, class: className, ...rest }: Props = $props();
  const context = getCommandPaletteContext();
</script>

{#snippet renderChild({ props }: { props: Record<string, unknown> })}
  {@render child?.({ props })}
{/snippet}

{#if context?.usesSDK}
  <SDKPart render={child ? renderChild : undefined} class={cn('mb-2 px-2 pt-1 text-xs font-semibold text-kumo-subtle', className)} {...rest}>{@render children?.()}</SDKPart>
{:else}
<CommandPrimitive.GroupHeading {child} class={cn('mb-2 px-2 pt-1 text-xs font-semibold text-kumo-subtle', className)} {...rest}>
  {@render children?.()}
</CommandPrimitive.GroupHeading>
{/if}
