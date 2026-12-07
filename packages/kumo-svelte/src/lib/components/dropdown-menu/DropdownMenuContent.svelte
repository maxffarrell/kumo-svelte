<script lang="ts">
 import type { ComponentProps } from 'svelte';
 import Portal from './DropdownMenuPortal.svelte';
 import Positioner from './DropdownMenuPositioner.svelte';
 import Popup from './DropdownMenuPopup.svelte';
 let { children, class: className, container, align = "end", ...rest }: ComponentProps<typeof Positioner> & { container?: HTMLElement | string } = $props();
</script>
<Portal {container}><Positioner {align} {...rest}><Popup class={className}>{@render children?.()}</Popup></Positioner></Portal>
