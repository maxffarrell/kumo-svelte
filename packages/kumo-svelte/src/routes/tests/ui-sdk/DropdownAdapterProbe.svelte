<script lang="ts">
  import {
    Menu, MenuTrigger, MenuContent, MenuItem, MenuCheckboxItem,
    MenuSub, MenuSubTrigger, MenuSubContent
  } from '@ui-sdk/svelte/menu';

  let { disabledEdges = false, nativeDisabled = false, guardActivation = true }: {
    disabledEdges?: boolean;
    nativeDisabled?: boolean;
    guardActivation?: boolean;
  } = $props();
  let checked = $state(false);
  let action = $state('');

  function guardDisabledActivation(event: KeyboardEvent) {
    if (guardActivation && (event.key === 'Enter' || event.key === ' ') &&
        event.target instanceof HTMLElement && event.target.closest('[aria-disabled=true]')) {
      event.preventDefault();
      event.stopPropagation();
    }
  }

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

{#snippet disabledItem(label: string)}
  {#if nativeDisabled}
    <div role="menuitem" aria-disabled="true" tabindex="-1">{label}</div>
  {:else}
    <MenuItem disabled>{label}</MenuItem>
  {/if}
{/snippet}

<section data-case={nativeDisabled ? guardActivation ? 'dropdown-adapter-unregistered' : 'dropdown-adapter-unguarded' : disabledEdges ? 'dropdown-adapter-edges' : 'dropdown-adapter'}>
  <Menu>
    <MenuTrigger>{nativeDisabled ? guardActivation ? 'Open unregistered adapter' : 'Open unguarded adapter' : disabledEdges ? 'Open edge adapter' : 'Open dropdown adapter'}</MenuTrigger>
    <MenuContent onkeydowncapture={nativeDisabled ? guardDisabledActivation : skipDisabled}>
      {#if disabledEdges}{@render disabledItem("Disabled first item")}{/if}
      <MenuItem onSelect={() => { action = 'edit'; }}>Adapter edit record</MenuItem>
      {@render disabledItem("Unavailable adapter action")}
      <MenuCheckboxItem value="bookmarks" closeOnSelect={false} bind:checked>Adapter bookmarks</MenuCheckboxItem>
      <MenuSub>
        <MenuSubTrigger>Adapter more actions</MenuSubTrigger>
        <MenuSubContent onkeydowncapture={nativeDisabled ? guardDisabledActivation : skipDisabled}>
          <MenuItem closeOnSelect={false}>Adapter review record</MenuItem>
          {@render disabledItem("Unavailable nested action")}
          <MenuItem onSelect={() => { action = 'archive'; }}>Adapter archive record</MenuItem>
        </MenuSubContent>
      </MenuSub>
      <MenuItem>
        {#snippet render({ props })}
          <a {...props} href={nativeDisabled ? "#unregistered-link-target" : "#adapter-link-target"}>Adapter record guide</a>
        {/snippet}
      </MenuItem>
      {#if disabledEdges}{@render disabledItem("Disabled last item")}{/if}
    </MenuContent>
  </Menu>
  <output>{action}:{String(checked)}</output>
  <span id={nativeDisabled && guardActivation ? 'unregistered-link-target' : disabledEdges ? undefined : 'adapter-link-target'}>Adapter guide destination</span>
</section>
