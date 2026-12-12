<script lang="ts">
  import { DropdownMenu as DropdownMenuPrimitive } from 'bits-ui';
  import { untrack, type Snippet } from 'svelte';
  import { setDropdownSub, setDropdownOpen, setDropdownAnchor } from './context';

  interface Props {
    children?: Snippet;
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    [key: string]: unknown;
  }

  let { children, open = $bindable(false), onOpenChange, ...rest }: Props = $props();
  const initiallyOpen = untrack(() => open);
  let triggers = $state<HTMLElement[]>([]);
  setDropdownAnchor({
    get trigger() {
      if (initiallyOpen || 'dir' in rest || triggers.length !== 1) return null;
      return triggers[0];
    },
    register(trigger) {
      triggers = [...triggers, trigger];
      return () => { triggers = triggers.filter(node => node !== trigger); };
    }
  });
  setDropdownSub(false);
  setDropdownOpen(() => open);
</script>

<DropdownMenuPrimitive.Root bind:open {onOpenChange} {...rest}>
  {@render children?.()}
</DropdownMenuPrimitive.Root>
