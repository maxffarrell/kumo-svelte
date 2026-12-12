<script lang="ts">
  import { Command as CommandPrimitive } from 'bits-ui';
  import type { ComponentProps, Snippet } from 'svelte';
  import { CommandGroup as SDKPart } from '@ui-sdk/svelte/command';
  import { getCommandPaletteContext } from './context';
  import { cn } from '#lib/utils/cn.js';

  interface Props {
    children?: Snippet;
    class?: string;
    value?: string;
    forceMount?: boolean;
    child?: ComponentProps<typeof CommandPrimitive.Group>['child'];
    [key: string]: unknown;
  }

  let { child, children, class: className, value, forceMount, ...rest }: Props = $props();
  const context = getCommandPaletteContext();
</script>

{#snippet renderChild({ props }: { props: Record<string, unknown> })}
  {@render child?.({ props })}
{/snippet}

{#if context?.usesSDK}
  <SDKPart render={child ? renderChild : undefined} data-command-group="" data-value={value} class={cn('space-y-0.5', className)} {...rest} {...(forceMount ? { hidden: false } : {})}>
    {@render children?.()}
  </SDKPart>
{:else}
<CommandPrimitive.Group {child} {value} {forceMount} class={cn('space-y-0.5', className)} {...rest}>
  {@render children?.()}
</CommandPrimitive.Group>
{/if}
