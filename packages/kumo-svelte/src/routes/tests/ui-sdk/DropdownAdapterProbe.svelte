<script lang="ts">
  import {
    Menu, MenuTrigger, MenuContent, MenuItem, MenuCheckboxItem,
    MenuSub, MenuSubTrigger, MenuSubContent
  } from '@ui-sdk/svelte/menu';

  let { disabledEdges = false }: { disabledEdges?: boolean } = $props();
  let checked = $state(false);
  let action = $state('');

  function skipDisabled(event: KeyboardEvent) {
    const menu = event.currentTarget;
    if (!(menu instanceof HTMLElement) || !(event.target instanceof HTMLElement) ||
        event.target.closest('[role=menu]') !== menu || event.defaultPrevented) return;
    const direction = event.key === 'ArrowDown' || event.key === 'Home' ? 1
      : event.key === 'ArrowUp' || event.key === 'End' ? -1 : 0;
    if (!direction) return;

    const items = [...menu.querySelectorAll<HTMLElement>('[role=menuitem], [role=menuitemcheckbox], [role=menuitemradio]')]
      .filter((item) => item.closest('[role=menu]') === menu && item.checkVisibility({ visibilityProperty: true }));
    if (!items.length) return;
    const current = items.indexOf(event.target.closest<HTMLElement>('[role^=menuitem]') ?? menu);
    let index = event.key === 'Home' || (current === -1 && direction === 1) ? 0
      : event.key === 'End' || current === -1 ? items.length - 1
      : (current + direction + items.length) % items.length;

    if (items[index].getAttribute('aria-disabled') !== 'true') return;
    event.preventDefault();
    event.stopPropagation();
    for (let visited = 0; visited < items.length; visited++) {
      const candidate = items[index];
      if (candidate.getAttribute('aria-disabled') !== 'true') {
        candidate.focus();
        return;
      }
      index = (index + direction + items.length) % items.length;
    }
  }
</script>

<section data-case={disabledEdges ? 'dropdown-adapter-edges' : 'dropdown-adapter'}>
  <Menu>
    <MenuTrigger>{disabledEdges ? 'Open edge adapter' : 'Open dropdown adapter'}</MenuTrigger>
    <MenuContent onkeydowncapture={skipDisabled}>
      {#if disabledEdges}<MenuItem disabled>Disabled first item</MenuItem>{/if}
      <MenuItem onSelect={() => { action = 'edit'; }}>Adapter edit record</MenuItem>
      <MenuItem disabled>Unavailable adapter action</MenuItem>
      <MenuCheckboxItem value="bookmarks" closeOnSelect={false} bind:checked>Adapter bookmarks</MenuCheckboxItem>
      <MenuSub>
        <MenuSubTrigger>Adapter more actions</MenuSubTrigger>
        <MenuSubContent onkeydowncapture={skipDisabled}>
          <MenuItem closeOnSelect={false}>Adapter review record</MenuItem>
          <MenuItem disabled>Unavailable nested action</MenuItem>
          <MenuItem onSelect={() => { action = 'archive'; }}>Adapter archive record</MenuItem>
        </MenuSubContent>
      </MenuSub>
      <MenuItem>
        {#snippet render({ props })}
          <a {...props} href="#adapter-link-target">Adapter record guide</a>
        {/snippet}
      </MenuItem>
      {#if disabledEdges}<MenuItem disabled>Disabled last item</MenuItem>{/if}
    </MenuContent>
  </Menu>
  <output>{action}:{String(checked)}</output>
  <span id={disabledEdges ? undefined : 'adapter-link-target'}>Adapter guide destination</span>
</section>
