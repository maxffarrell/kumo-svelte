<script lang="ts">
  import { Command as CommandPrimitive } from 'bits-ui';
  import type { ComponentProps, Snippet } from 'svelte';
  import { CommandEmpty as SDKPart } from '@ui-sdk/svelte/command';
  import { getCommandPaletteContext } from './context';
  import { cn } from '#lib/utils/cn.js';

  interface Props {
    children?: Snippet;
    class?: string;
    forceMount?: boolean;
    child?: ComponentProps<typeof CommandPrimitive.Empty>['child'];
    [key: string]: unknown;
  }

  let { child, children, class: className, forceMount, ...rest }: Props = $props();
  const context = getCommandPaletteContext();
</script>

{#snippet renderChild({ props }: { props: Record<string, unknown> })}
  {@render child?.({ props })}
{/snippet}

{#if context?.usesSDK && !forceMount}
  <SDKPart render={child ? renderChild : undefined} class={cn('p-8 text-center text-kumo-subtle', className)} {...rest}>
    <p>{@render children?.()}</p>
  </SDKPart>
{:else}
<CommandPrimitive.Empty {child} {forceMount} class={cn('p-8 text-center text-kumo-subtle', className)} {...rest}>
  <p>{@render children?.()}</p>
</CommandPrimitive.Empty>
{/if}
