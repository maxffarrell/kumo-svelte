<script lang="ts">
  import { Command as CommandPrimitive } from 'bits-ui';
  import { createAttachmentKey } from 'svelte/attachments';
  import type { ComponentProps } from 'svelte';
  import { getCommandPaletteContext } from './context';

  let { children, child, ref = $bindable(null), forceMount, ...rest }: ComponentProps<typeof CommandPrimitive.Separator> = $props();
  const context = getCommandPaletteContext();
  const attachment = createAttachmentKey();
  function bindRef(node: HTMLDivElement) {
    ref = node;
    return () => { if (ref === node) ref = null; };
  }
</script>

{#if context?.usesSDK}
  {#if forceMount || !context.query}
    {#if child}
      {@render child({ props: { 'aria-hidden': 'true', 'data-command-separator': '', ...rest, [attachment]: bindRef } })}
    {:else}
      <div aria-hidden="true" data-command-separator="" {...rest} bind:this={ref}>{@render children?.()}</div>
    {/if}
  {/if}
{:else}
  <CommandPrimitive.Separator bind:ref {forceMount} {...rest} {child}>{@render children?.()}</CommandPrimitive.Separator>
{/if}
