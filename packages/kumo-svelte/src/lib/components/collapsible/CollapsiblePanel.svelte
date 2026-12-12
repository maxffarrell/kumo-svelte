<script lang="ts">
  import { CollapsiblePanel as SDKPanel } from '@ui-sdk/svelte/collapsible';
  import type { Snippet } from 'svelte';

  interface Props {
    children?: Snippet;
    class?: string;
    keepMounted?: boolean;
    forceMount?: boolean;
    hiddenUntilFound?: boolean;
    [key: string]: unknown;
  }

  let {
    children,
    class: className,
    keepMounted = false,
    forceMount = false,
    hiddenUntilFound = true,
    ...rest
  }: Props = $props();

  let shouldForceMount = $derived(forceMount || keepMounted);
</script>

<SDKPanel
  class={className}
  keepMounted={shouldForceMount}
  {hiddenUntilFound}
  {...rest}
>
  {@render children?.()}
</SDKPanel>
