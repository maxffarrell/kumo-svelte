<script lang="ts">
  import { Menu, MenuContent, MenuItem, MenuTrigger } from '@ui-sdk/svelte/menu';

  let { cancelFocusOut = false, pointer = false }: { cancelFocusOut?: boolean; pointer?: boolean } = $props();
  const name = $derived(cancelFocusOut ? 'Cancel focus out' : pointer ? 'Stock pointer mode' : 'Stock nonmodal');
  let trace = $state('');
</script>

<section data-dropdown-focus-probe={name}>
  <button type="button">Before {name}</button>
  <Menu modal={pointer ? "pointer" : false} presentation="popover" onOpenChange={(open, details) => {
    trace = `${open}:${details.reason}`;
    if (cancelFocusOut && details.reason === 'focus-out') details.cancel();
  }}>
    <MenuTrigger>{name}</MenuTrigger>
    <MenuContent><MenuItem>First {name} command</MenuItem></MenuContent>
  </Menu>
  <button type="button">After {name}</button>
  <output>{trace}</output>
</section>
