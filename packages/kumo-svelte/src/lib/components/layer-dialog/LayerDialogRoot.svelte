<script module lang="ts">
  export interface LayerDialogRootProps {
    children?: import('svelte').Snippet;
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    dismissDisabled?: boolean;
    alert?: boolean;
    [key: string]: unknown;
  }
</script>

<script lang="ts">
  import { untrack } from 'svelte';
  import { AlertDialog, Dialog } from 'bits-ui';
  import { getOptionalLayerDialogContext, setLayerDialogContext } from './context';

  let {
    children,
    open = $bindable(false),
    onOpenChange,
    dismissDisabled = false,
    alert = false,
    ...rest
  }: LayerDialogRootProps = $props();

  const parent = getOptionalLayerDialogContext();
  let openChildren = $state(0);

  $effect(() => {
    // Registration follows this dialog, independently of its siblings.
    if (open && parent) return untrack(parent.registerOpenChild);
  });

  setLayerDialogContext({
    get alert() { return alert; },
    get dismissDisabled() { return dismissDisabled; },
    get hasOpenChild() { return openChildren > 0; },
    registerOpenChild() {
      openChildren++;
      return () => { openChildren--; };
    }
  });
</script>

{#if alert}
  <AlertDialog.Root bind:open {onOpenChange} {...rest}>{@render children?.()}</AlertDialog.Root>
{:else}
  <Dialog.Root bind:open {onOpenChange} {...rest}>{@render children?.()}</Dialog.Root>
{/if}
