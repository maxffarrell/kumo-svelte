<script lang="ts">
  import { CollapsibleTrigger as SDKTrigger } from '@ui-sdk/svelte/collapsible';
  import type { ComponentProps, Snippet } from 'svelte';
  import { cn } from '#lib/utils/cn.js';

  interface Props {
    children?: Snippet;
    class?: string;
    disabled?: boolean;
    type?: 'button' | 'submit' | 'reset';
    [key: string]: unknown;
  }

  let {
    children,
    class: className,
    disabled = false,
    type = 'button',
    ...rest
  }: Props = $props();
</script>

{#snippet renderTrigger({ props, state }: Parameters<NonNullable<ComponentProps<typeof SDKTrigger>['render']>>[0])}
  <button {...props} disabled={disabled || state.disabled}>
    {@render children?.()}
  </button>
{/snippet}

<SDKTrigger
  data-kumo-component="Collapsible"
  data-kumo-part="trigger"
  class={cn('cursor-pointer', className)}
  render={renderTrigger}
  {type}
  {...rest}
/>
