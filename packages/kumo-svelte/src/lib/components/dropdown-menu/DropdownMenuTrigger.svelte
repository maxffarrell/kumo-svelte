<script lang="ts">
  import { DropdownMenu as DropdownMenuPrimitive } from 'bits-ui';
  import { untrack, type Snippet } from 'svelte';
  import { getDropdownAnchor } from './context';
  import { cn } from '#lib/utils/cn.js';

  interface Props {
    children?: Snippet;
    child?: Snippet<[{ props: Record<string, unknown> }]>;
    class?: string;
    type?: 'button' | 'submit' | 'reset';
    ref?: HTMLElement | null;
    [key: string]: unknown;
  }

  let { children, child: renderChild, class: className, type = 'button', ref = $bindable(null), ...rest }: Props = $props();
  const anchor = getDropdownAnchor();
  $effect(() => {
    const trigger = ref;
    if (trigger && anchor) return untrack(() => anchor.register(trigger));
  });
</script>

{#snippet defaultTriggerChild({ props }: { props: Record<string, unknown> })}
  <span {...props} class={cn('inline-flex', className, props.class as string | undefined)}>
    {@render children?.()}
  </span>
{/snippet}

<DropdownMenuPrimitive.Trigger
  bind:ref
  {type}
  {...rest}
  child={renderChild ?? defaultTriggerChild}
/>
