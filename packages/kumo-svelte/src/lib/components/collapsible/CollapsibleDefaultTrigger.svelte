<script lang="ts">
  import CaretDown from 'phosphor-svelte/lib/CaretDown';
  import type { Snippet } from 'svelte';
  import { cn } from '#lib/utils/cn.js';
  import CollapsibleTrigger from './CollapsibleTrigger.svelte';

  interface Props {
    children?: Snippet;
    class?: string;
    disabled?: boolean;
    [key: string]: unknown;
  }

  let { children, class: className, disabled = false, ...rest }: Props = $props();
</script>

<CollapsibleTrigger
  data-kumo-component="Collapsible"
  data-kumo-part="default-trigger"
  class={cn(
    'group m-0 flex cursor-pointer items-center gap-1 border-none bg-transparent p-0 text-base font-medium text-kumo-default shadow-none select-none',
    className
  )}
  {disabled}
  {...rest}
>
  <span>{@render children?.()}</span>
  <span class="inline-grid w-4 shrink-0 place-items-center">
    <CaretDown aria-hidden="true" size={12} weight="bold" class="block size-3 origin-center transition-transform duration-100 ease-out [[aria-expanded=true]_&]:rotate-180" />
  </span>
</CollapsibleTrigger>
