<script lang="ts">
  import { Command as CommandPrimitive } from 'bits-ui';
  import type { ComponentProps } from 'svelte';
  import { createAttachmentKey } from 'svelte/attachments';
  import { getCommandPaletteContext } from './context';

  let { children, child, ref = $bindable(null), ...rest }: ComponentProps<typeof CommandPrimitive.Viewport> = $props();
  const context = getCommandPaletteContext();

  function measure(node: HTMLElement) {
    ref = node as HTMLDivElement;
    const list = node.closest('[role=listbox]');
    const observer = new ResizeObserver(() => {
      if (list instanceof HTMLElement) {
        list.style.setProperty('--bits-command-list-height', `${node.offsetHeight.toFixed(1)}px`);
      }
    });
    observer.observe(node);
    return () => {
      observer.disconnect();
      if (ref === node) ref = null;
    };
  }

  const attachment = createAttachmentKey();
</script>

{#if context?.usesSDK}
  {#if child}
    {@render child({ props: { ...rest, 'data-command-viewport': '', [attachment]: measure } })}
  {:else}
    <div {...rest} data-command-viewport="" {@attach measure}>{@render children?.()}</div>
  {/if}
{:else}
  <CommandPrimitive.Viewport bind:ref {...rest} {child}>{@render children?.()}</CommandPrimitive.Viewport>
{/if}
