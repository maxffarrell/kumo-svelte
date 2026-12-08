<script lang="ts">
  import { Command as CommandPrimitive } from 'bits-ui';
  import type { KeyboardEventHandler } from 'svelte/elements';
  import { untrack, type ComponentProps, type Snippet } from 'svelte';
  import { CommandInput as SDKInput } from '@ui-sdk/svelte/command';
  import { getCommandPaletteContext } from './context';
  import { stopCompositionKey } from './composition';
  import { cn } from '#lib/utils/cn.js';

  interface Props {
    class?: string;
    value?: string;
    placeholder?: string;
    leading?: Snippet;
    trailing?: Snippet;
    child?: ComponentProps<typeof CommandPrimitive.Input>['child'];
    onkeydown?: ComponentProps<typeof CommandPrimitive.Input>['onkeydown'];
    [key: string]: unknown;
  }

  let {
    class: className,
    value = $bindable(''),
    placeholder = 'Type a command...',
    leading,
    trailing,
    child,
    onkeydown,
    ...rest
  }: Props = $props();
  const handleKeydown: KeyboardEventHandler<HTMLInputElement> = (event) => {
    if (stopCompositionKey(event)) return;
    onkeydown?.(event);
    if (context?.usesSDK) context.handleKeydown(event);
  };

  const context = getCommandPaletteContext();
  const inputClass = $derived(cn('h-7 min-w-0 flex-1 border-none bg-transparent text-base kumo-input-placeholder outline-none', className));
  $effect(() => {
    if (!context?.usesSDK) return;
    return context.connectInput(next => { value = next; });
  });
  $effect(() => {
    if (!context?.usesSDK) return;
    const query = value;
    untrack(() => context.setQuery(query));
  });
</script>

{#snippet renderChild({ props }: { props: Record<string, unknown> })}
  {@render child?.({ props })}
{/snippet}

<div class="flex items-center gap-3 bg-kumo-base px-4 py-3 focus-within:ring-2 focus-within:ring-kumo-brand">
  {#if leading}
    {@render leading()}
  {:else}
    <svg class="h-4 w-4 text-kumo-subtle" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true">
      <path d="M229.66 218.34l-50.07-50.06a88.11 88.11 0 1 0-11.31 11.31l50.06 50.07a8 8 0 0 0 11.32-11.32ZM40 112a72 72 0 1 1 72 72 72.08 72.08 0 0 1-72-72Z" />
    </svg>
  {/if}
    {#if context?.usesSDK}
      <SDKInput render={child ? renderChild : undefined} aria-label={context.label} {placeholder} class={inputClass}
        {...rest} data-kumo-compound-command-input="" onkeydown={handleKeydown} />
    {:else}
      <CommandPrimitive.Input {child} bind:value {placeholder} class={inputClass} {...rest} onkeydown={handleKeydown} />
    {/if}
    {@render trailing?.()}
</div>
