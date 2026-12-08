<script lang="ts">
  import { Command as CommandPrimitive } from 'bits-ui';
  import { CommandItem } from '@ui-sdk/svelte/command';
  import { createAttachmentKey } from 'svelte/attachments';
  import type { ComponentProps } from 'svelte';
  import { getCommandPaletteContext } from './context';

  let {
    children, child, value, ref = $bindable(null), keywords, disabled, forceMount, onSelect, ...rest
  }: ComponentProps<typeof CommandPrimitive.LinkItem> = $props();
  const context = getCommandPaletteContext();
  const text = $derived(ref?.textContent?.trim());
  const attachment = createAttachmentKey();
  function bindRef(node: HTMLAnchorElement) {
    ref = node;
    return () => { if (ref === node) ref = null; };
  }
</script>

{#if context?.usesSDK}
  <CommandItem value={value ?? text} data-value={value ?? text} {keywords} {disabled} onSelect={() => onSelect?.()} {...(rest as Record<string, unknown>)}>
    {#snippet render({ props, state })}
      {#if child}
        {@render child({ props: { ...props, [attachment]: bindRef, 'data-selected': state.highlighted ? '' : undefined } })}
      {:else}
        <a {...props} bind:this={ref} data-selected={state.highlighted ? '' : undefined}>
          {@render children?.()}
        </a>
      {/if}
    {/snippet}
  </CommandItem>
{:else}
  <CommandPrimitive.LinkItem bind:ref {value} {keywords} {disabled} {forceMount} {onSelect} {...rest} {child}>
    {@render children?.()}
  </CommandPrimitive.LinkItem>
{/if}
