<script lang="ts">
  import {
    Menu, MenuCheckboxItem, MenuContent, MenuGroup, MenuItem, MenuRadioGroup, MenuRadioItem,
    MenuSub, MenuSubContent, MenuSubTrigger, MenuTrigger
  } from '@ui-sdk/svelte/menu';
  import { onMount, tick } from 'svelte';
  import DropdownMenu from '#lib/components/dropdown-menu/index.js';

  let { sdk = false, portalShim = false, keepRow = false, placement }: {
    sdk?: boolean;
    portalShim?: boolean;
    keepRow?: boolean;
    placement: 'default' | 'element' | 'selector';
  } = $props();
  const engine = $derived(keepRow ? 'stable' : portalShim ? 'shim' : sdk ? 'sdk' : 'kumo');
  const names = { stable: 'Stable', shim: 'Shim', sdk: 'SDK', kumo: 'Kumo' };
  const name = $derived(`${names[engine]} compound ${placement}`);
  const rootId = $derived(`${engine}-compound-${placement}-root`);
  const subId = $derived(`${engine}-compound-${placement}-sub`);
  const liveId = $derived(`${engine}-compound-${placement}-live`);
  let rootTarget = $state<HTMLElement>();
  let subTarget = $state<HTMLElement>();
  let body = $state<HTMLElement>();
  let selectorRoot = $state<HTMLElement>();
  let selectorSub = $state<HTMLElement>();
  let liveDisabled = $state(false);
  let checkboxValues = $state(['blocked']);
  let checkboxChanges = $state(0);
  const checked = $derived(checkboxValues.includes('enabled'));
  let radio = $state('blocked');
  let action = $state('');

  onMount(() => {
    body = document.body;
    selectorRoot = document.getElementById(rootId) ?? undefined;
    selectorSub = document.getElementById(subId) ?? undefined;
  });

  const legacyRoot = $derived(placement === 'selector' ? '#' + rootId : placement === 'element' ? rootTarget : undefined);
  const legacySub = $derived(placement === 'selector' ? '#' + subId : placement === 'element' ? subTarget : undefined);
  const sdkRoot = $derived(placement === 'selector' ? selectorRoot : placement === 'element' ? rootTarget : body);
  const sdkSub = $derived(placement === 'selector' ? selectorSub : placement === 'element' ? subTarget : undefined);
  const contentClass = 'w-48 rounded-lg bg-kumo-base p-1';
  const rowClass = 'block px-2 py-1';

  function updateSDKCheckbox(next: boolean) {
    if (next === checked) return;
    checkboxValues = next ? [...checkboxValues, 'enabled'] : checkboxValues.filter(value => value !== 'enabled');
    checkboxChanges += 1;
  }

  async function toggleLiveCommand() {
    const restoreFocus = portalShim && !keepRow && document.activeElement?.id === liveId;
    liveDisabled = !liveDisabled;
    if (restoreFocus) {
      await tick();
      document.getElementById(liveId)?.focus();
    }
  }

  function guardDisabled(event: KeyboardEvent) {
    if (!(event.target instanceof HTMLElement) || event.target.closest('[role=menu]') !== event.currentTarget) return;
    if ((event.key === 'Enter' || event.key === ' ') && event.target.closest('[aria-disabled=true]')) {
      event.preventDefault();
      event.stopPropagation();
    }
  }
</script>

{#snippet sdkDisabled(label: string, role: 'menuitem' | 'menuitemcheckbox' | 'menuitemradio' = 'menuitem', checkedState?: boolean | 'mixed', submenu = false)}
  <div {role} aria-disabled="true" tabindex="-1" aria-checked={checkedState}
    aria-haspopup={submenu ? 'menu' : undefined} aria-expanded={submenu ? false : undefined}
    class={rowClass}>{label}</div>
{/snippet}

{#snippet legacyRows()}
  <DropdownMenu.CheckboxGroup aria-label="Compound bookmark settings" bind:value={checkboxValues}
    onValueChange={() => { checkboxChanges += 1; }}>
    <DropdownMenu.CheckboxItem value="blocked" disabled indeterminate closeOnSelect={false}>Blocked bookmarks</DropdownMenu.CheckboxItem>
    <DropdownMenu.CheckboxItem value="enabled" closeOnSelect={false}>Enable bookmarks</DropdownMenu.CheckboxItem>
  </DropdownMenu.CheckboxGroup>
  <DropdownMenu.LinkItem disabled href="#compound-blocked-link">Blocked guide</DropdownMenu.LinkItem>
  <DropdownMenu.RadioGroup bind:value={radio}>
    <DropdownMenu.RadioItem value="blocked" disabled closeOnSelect={false}>Blocked radio</DropdownMenu.RadioItem>
    <DropdownMenu.RadioItem value="compact" closeOnSelect={false}>Compact radio</DropdownMenu.RadioItem>
  </DropdownMenu.RadioGroup>
  <DropdownMenu.Sub>
    <DropdownMenu.SubTrigger disabled>Blocked submenu</DropdownMenu.SubTrigger>
    <DropdownMenu.SubContent container={legacySub}><DropdownMenu.Item>Blocked child</DropdownMenu.Item></DropdownMenu.SubContent>
  </DropdownMenu.Sub>
  <DropdownMenu.Sub>
    <DropdownMenu.SubTrigger>More compound actions</DropdownMenu.SubTrigger>
    <DropdownMenu.SubContent container={legacySub} sideOffset={6}>
      <DropdownMenu.Item disabled>Blocked nested command</DropdownMenu.Item>
      <DropdownMenu.Item onSelect={() => { action = 'nested'; }}>Run nested command</DropdownMenu.Item>
    </DropdownMenu.SubContent>
  </DropdownMenu.Sub>
  <DropdownMenu.Item id={liveId} disabled={liveDisabled} closeOnSelect={false}
    onSelect={() => { action = 'live'; }}>Live command</DropdownMenu.Item>
  <DropdownMenu.Item closeOnSelect={false} onSelect={() => { action = 'review'; }}>Review record</DropdownMenu.Item>
{/snippet}

{#snippet sdkSubContent()}
  <MenuSubContent container={sdkSub} sideOffset={6} class={contentClass} onkeydowncapture={guardDisabled}>
    {@render sdkDisabled('Blocked nested command')}
    <MenuItem onSelect={() => { action = 'nested'; }} class={rowClass}>Run nested command</MenuItem>
  </MenuSubContent>
{/snippet}

<section data-case="dropdown-compound" data-engine={engine} data-placement={placement}>
  <div id={rootId} bind:this={rootTarget}></div>
  <div id={subId} bind:this={subTarget}></div>
  {#if sdk}
    <Menu>
      <MenuTrigger onkeydown={event => { if (event.key === "ArrowUp") event.preventDefault(); }}>{name}</MenuTrigger>
      <MenuContent container={sdkRoot} align={keepRow && placement !== 'selector' ? 'end' : 'start'} side="bottom" sideOffset={8}
        class={contentClass} onkeydowncapture={guardDisabled}>
        <MenuGroup aria-label="Compound bookmark settings">
          {@render sdkDisabled('Blocked bookmarks', 'menuitemcheckbox', 'mixed')}
          <MenuCheckboxItem {checked} onCheckedChange={updateSDKCheckbox} closeOnSelect={false} value="enabled"
            class={rowClass}>Enable bookmarks</MenuCheckboxItem>
        </MenuGroup>
        <a role="menuitem" aria-disabled="true" tabindex="-1" href="#compound-blocked-link"
          class={rowClass} onclick={(event) => event.preventDefault()}>Blocked guide</a>
        <MenuRadioGroup bind:value={radio}>
          {@render sdkDisabled('Blocked radio', 'menuitemradio', radio === 'blocked')}
          <MenuRadioItem value="compact" closeOnSelect={false} class={rowClass}>Compact radio</MenuRadioItem>
        </MenuRadioGroup>
        {@render sdkDisabled('Blocked submenu', 'menuitem', undefined, true)}
        <MenuSub>
          <MenuSubTrigger class={rowClass}>More compound actions</MenuSubTrigger>
          {#if portalShim}
            <DropdownMenu.Portal container={legacySub}>{@render sdkSubContent()}</DropdownMenu.Portal>
          {:else}
            {@render sdkSubContent()}
          {/if}
        </MenuSub>
        {#if keepRow}
          <MenuItem id={liveId} disabled={liveDisabled} closeOnSelect={false}
            onSelect={() => { action = 'live'; }} class={rowClass}>
            {#snippet render({ props })}
              <!-- The documented render props include an attachment which binds the part.
                Keep the attributes and the node while the disabled row is out of the item registry. -->
              <div {...(liveDisabled ? Object.fromEntries(Object.entries(props)) : props)}>Live command</div>
            {/snippet}
          </MenuItem>
        {:else if liveDisabled}
          <div id={liveId} role="menuitem" aria-disabled="true" tabindex="-1" class={rowClass}>Live command</div>
        {:else}
          <MenuItem id={liveId} closeOnSelect={false} onSelect={() => { action = 'live'; }} class={rowClass}>Live command</MenuItem>
        {/if}
        <MenuItem closeOnSelect={false} onSelect={() => { action = 'review'; }} class={rowClass}>Review record</MenuItem>
      </MenuContent>
    </Menu>
  {:else}
    <DropdownMenu>
      <DropdownMenu.Trigger>
        {#snippet child({ props })}<button {...props} type="button">{name}</button>{/snippet}
      </DropdownMenu.Trigger>
      {#if placement === 'selector'}
        <DropdownMenu.Portal container={legacyRoot}>
          <DropdownMenu.Positioner side="bottom" sideOffset={8}>
            <DropdownMenu.Popup>{@render legacyRows()}</DropdownMenu.Popup>
          </DropdownMenu.Positioner>
        </DropdownMenu.Portal>
      {:else}
        <DropdownMenu.Content container={legacyRoot} side="bottom" sideOffset={8}>
          {@render legacyRows()}
        </DropdownMenu.Content>
      {/if}
    </DropdownMenu>
  {/if}
  <button type="button" onclick={toggleLiveCommand}>Toggle live command</button>
  <output>{action}:{checked}:{radio}</output>
  <span data-checkbox-values>{checkboxValues.join(",")}:{checkboxChanges}</span>
</section>
