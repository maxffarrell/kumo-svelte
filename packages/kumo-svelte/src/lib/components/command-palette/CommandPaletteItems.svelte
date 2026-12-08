<script lang="ts">
  import { Command as CommandPrimitive } from 'bits-ui';
  import type { ComponentProps, Snippet } from 'svelte';
  import { getCommandPaletteContext } from './context';

  interface Props {
    children?: Snippet;
    child?: ComponentProps<typeof CommandPrimitive.GroupItems>['child'];
    [key: string]: unknown;
  }

  let { children, child, ...rest }: Props = $props();
  const context = getCommandPaletteContext();
</script>

{#if context?.usesSDK}
  {#if child}
    {@render child({ props: { 'data-command-group-items': '', ...rest } })}
  {:else}
    <div data-command-group-items="" {...rest}>{@render children?.()}</div>
  {/if}
{:else}
<CommandPrimitive.GroupItems {child} {...rest}>
  {@render children?.()}
</CommandPrimitive.GroupItems>
{/if}
