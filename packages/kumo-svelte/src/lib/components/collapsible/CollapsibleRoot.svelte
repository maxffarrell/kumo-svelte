<script lang="ts">
  import { Collapsible as SDKCollapsible, createCollapsibleController } from '@ui-sdk/svelte/collapsible';
  import { untrack, type Snippet } from 'svelte';

  interface Props {
    children?: Snippet;
    class?: string;
    open?: boolean;
    defaultOpen?: boolean;
    disabled?: boolean;
    onOpenChange?: (open: boolean) => void;
    onOpenChangeComplete?: (open: boolean) => void;
  }

  let {
    children,
    class: className,
    defaultOpen = false,
    open = $bindable(defaultOpen),
    disabled = false,
    onOpenChange,
    onOpenChangeComplete
  }: Props = $props();

  const controller = createCollapsibleController();
  const initiallyOpen = untrack(() => open);

  // Use the SDK controller for external state changes. Passing a controlled SDK
  // open prop bypasses the initial expand transition on a findable panel.
  $effect(() => {
    controller.setOpen(open);
  });

  function handleOpenChange(next: boolean, { reason }: { reason: string }) {
    if (reason === 'imperative') return;
    open = next;
    onOpenChange?.(next);
  }
</script>

<SDKCollapsible
  defaultOpen={initiallyOpen}
  {controller}
  class={className}
  {disabled}
  onOpenChange={handleOpenChange}
  {onOpenChangeComplete}
>
  {@render children?.()}
</SDKCollapsible>
