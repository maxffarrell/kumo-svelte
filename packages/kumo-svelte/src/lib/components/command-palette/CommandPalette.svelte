<script lang="ts">
  import { Command as CommandPrimitive } from 'bits-ui';
  import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandGroupLabel,
    CommandInput,
    CommandItem,
    CommandList,
    createCommandController
  } from '@ui-sdk/svelte/command';
  import type { Snippet } from 'svelte';
  import { isCompositionKey, stopCompositionKey } from './composition';
  import { cn } from '#lib/utils/cn.js';
  import CommandPaletteDialog from './CommandPaletteDialog.svelte';
  import { setCommandPaletteContext } from './context';

  export interface CommandPaletteCommand {
    label: string;
    value?: string;
    action?: () => void;
    disabled?: boolean;
    description?: string;
    group?: string;
    keywords?: string[];
  }

  interface GroupedCommand {
    label?: string;
    items: CommandPaletteCommand[];
  }

  interface Props {
    children?: Snippet;
    class?: string;
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    onBackdropClick?: (event: MouseEvent) => void;
    container?: HTMLElement | string;
    commands?: CommandPaletteCommand[];
    placeholder?: string;
    value?: string;
    onValueChange?: (value: string) => void;
    onSelect?: (command: CommandPaletteCommand, options: { newTab: boolean }) => void;
    label?: string;
    loop?: boolean;
    shouldFilter?: boolean;
    loading?: boolean;
    loadingText?: string;
    emptyText?: string;
    inputClass?: string;
    listClass?: string;
    itemClass?: string;
    inputProps?: Record<string, unknown>;
    [key: string]: unknown;
  }

  let {
    children,
    class: className,
    open = $bindable(undefined),
    onOpenChange,
    onBackdropClick,
    container,
    commands = [],
    placeholder = 'Type a command...',
    value = $bindable(''),
    onValueChange,
    onSelect,
    label = 'Command menu',
    loop = true,
    shouldFilter = true,
    loading = false,
    loadingText = 'Loading...',
    emptyText = 'No results found.',
    inputClass,
    listClass,
    itemClass,
    inputProps,
    ...rest
  }: Props = $props();

  const panelClasses = $derived(cn('flex max-h-[60vh] flex-col overflow-hidden rounded-lg bg-kumo-elevated', className));
  const inputClasses = $derived(cn('h-11 w-full border-none bg-transparent px-3 text-base text-kumo-default kumo-input-placeholder outline-none', inputClass));
  const listClasses = $derived(cn('relative min-h-0 flex-1 overflow-y-auto rounded-b-lg bg-kumo-base px-2 py-2 scroll-py-2 ring-1 ring-kumo-hairline', listClass));
  const itemClasses = $derived(cn(
    'group flex w-full cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 text-left text-base text-kumo-default transition-colors data-[disabled]:cursor-default data-[disabled]:opacity-50 data-[selected]:bg-kumo-fill data-highlighted:bg-kumo-fill',
    itemClass
  ));
  // These props describe the existing input without overriding its editing or focus handlers.
  const inputAttributes = new Set([
    'id', 'title', 'placeholder', 'aria-label', 'aria-labelledby', 'aria-describedby',
    'name', 'form', 'required', 'pattern', 'minlength', 'maxlength',
    'autocomplete', 'inputmode', 'enterkeyhint', 'spellcheck',
  ]);
  const sdkInput = $derived(Object.keys(inputProps ?? {}).every(
    (key) => inputAttributes.has(key) || (key.startsWith('data-') && key !== 'data-slot')
  ));
  let search = $state('');
  let selectInNewTab = false;
  const sdkCompound = $derived(Boolean(children) && !shouldFilter && Object.keys(rest).length === 0);
  let updateInput: ((value: string) => void) | undefined;
  setCommandPaletteContext({
    get usesSDK() { return sdkCompound; },
    get label() { return label; },
    get query() { return search; },
    setQuery(next) { search = next; },
    handleKeydown: handleCompoundKeydown,
    connectInput(update) {
      updateInput = update;
      return () => { if (updateInput === update) updateInput = undefined; };
    }
  });

  const groupedCommands = $derived.by<GroupedCommand[]>(() => {
    const grouped: GroupedCommand[] = [];
    const ungrouped: CommandPaletteCommand[] = [];

    for (const command of commands) {
      if (!command.group) {
        ungrouped.push(command);
        continue;
      }

      const group = grouped.find((entry) => entry.label === command.group);
      if (group) {
        group.items.push(command);
      } else {
        grouped.push({ label: command.group, items: [command] });
      }
    }

    return [...(ungrouped.length ? [{ items: ungrouped }] : []), ...grouped];
  });

  const commandController = createCommandController();

  function closeOnEscape(event: KeyboardEvent) {
    if (event.defaultPrevented || isCompositionKey(event) || event.key !== 'Escape' || !open) return;
    event.preventDefault();
    event.stopPropagation();
    open = false;
    onOpenChange?.(false);
  }

  const vimDirections: Partial<Record<string, -1 | 1>> = { j: 1, n: 1, k: -1, p: -1 };

  function handleCompoundKeydown(event: KeyboardEvent) {
    closeOnEscape(event);
    if (event.defaultPrevented || isCompositionKey(event) || !(event.target instanceof HTMLInputElement)) return;
    const arrow = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;
    const vim = event.ctrlKey ? vimDirections[event.key] : undefined;
    const direction = vim || arrow;
    const first = event.key === 'Home' || (event.metaKey && direction === -1);
    const last = event.key === 'End' || (event.metaKey && direction === 1);
    const groupMove = event.altKey && direction !== 0;
    if (!first && !last && !groupMove && !vim) return;
    const list = event.target.ownerDocument.getElementById(event.target.getAttribute('aria-controls') ?? '');
    if (!list) return;

    const items = Array.from(list.querySelectorAll<HTMLElement>(
      '[data-slot=command-item][data-value]:not([aria-disabled=true])'
    )).filter(item => !item.closest('[hidden]'));
    let item: HTMLElement | undefined;
    if (first || last) {
      item = first ? items[0] : items.at(-1);
    } else {
      const active = items.findIndex(item => item.dataset.value === commandController.getValue());
      if (groupMove && active >= 0) {
        const group = items[active].closest('[data-command-group]');
        const groups = [...list.querySelectorAll('[data-command-group]')];
        const groupIndex = group ? groups.indexOf(group) : -1;
        if (groupIndex >= 0) {
          for (let index = groupIndex + direction; groups[index] && !item; index += direction) {
            item = items.find(option => groups[index].contains(option));
          }
        }
      }
      const next = active + direction;
      item ??= items[next] ?? (loop ? (direction === 1 ? items[0] : items.at(-1)) : undefined);
    }
    event.preventDefault();
    event.stopPropagation();
    if (item?.dataset.value !== undefined) {
      commandController.setValue(item.dataset.value, { reason: 'list-navigation', event });
    }
  }

  function commandValue(command: CommandPaletteCommand) {
    return command.value ?? command.label;
  }

  function handleValueChange(nextValue: string) {
    value = nextValue;
    onValueChange?.(nextValue);
  }

  function handleKeydown(event: KeyboardEvent) {
    if (event.key === 'Enter') {
      selectInNewTab = event.metaKey || event.ctrlKey;
    }
  }

  function handleSelect(command: CommandPaletteCommand, newTab = selectInNewTab) {
    command.action?.();
    onSelect?.(command, { newTab });
    selectInNewTab = false;
  }
</script>

{#snippet commandRoot()}
  <CommandPrimitive.Root
    class={panelClasses}
    {label}
    {loop}
    {shouldFilter}
    {value}
    onValueChange={handleValueChange}
    onkeydown={handleKeydown}
    {...rest}
    onkeydowncapture={(event) => {
      if (stopCompositionKey(event)) return;
      if (typeof rest.onkeydowncapture === 'function') rest.onkeydowncapture(event);
    }}
  >
    {#if children}
      {@render children()}
    {:else}
      <CommandPrimitive.Input
        bind:value={search}
        {placeholder}
        {...inputProps}
        class={inputClasses}
      />
      <CommandPrimitive.List class={listClasses}>
        {#if loading}
          <CommandPrimitive.Loading class="flex items-center justify-center p-8 text-kumo-subtle">
            {loadingText}
          </CommandPrimitive.Loading>
        {:else}
          {#each groupedCommands as group (group.label ?? '__ungrouped')}
            <CommandPrimitive.Group value={group.label} class="space-y-0.5">
              {#if group.label}
                <CommandPrimitive.GroupHeading class="mb-2 px-2 pt-1 text-xs font-semibold text-kumo-subtle">
                  {group.label}
                </CommandPrimitive.GroupHeading>
              {/if}
              <CommandPrimitive.GroupItems>
                {#each group.items as command (commandValue(command))}
                  <CommandPrimitive.Item
                    value={commandValue(command)}
                    keywords={command.keywords}
                    disabled={command.disabled}
                    onSelect={() => handleSelect(command)}
                    class={itemClasses}
                  >
                    <span>{command.label}</span>
                    {#if command.description}
                      <span class="truncate text-sm text-kumo-subtle">{command.description}</span>
                    {/if}
                  </CommandPrimitive.Item>
                {/each}
              </CommandPrimitive.GroupItems>
            </CommandPrimitive.Group>
          {/each}
          <CommandPrimitive.Empty class="p-8 text-center text-kumo-subtle">
            {emptyText}
          </CommandPrimitive.Empty>
        {/if}
      </CommandPrimitive.List>
    {/if}
  </CommandPrimitive.Root>
{/snippet}

{#snippet sdkCommand()}
  <Command class={panelClasses} value={value || undefined} bind:query={search} {loop}
    filter={shouldFilter ? 'fuzzy' : false} status={loading ? 'loading' : undefined}
    onValueChange={(next) => handleValueChange(next ?? '')}
    onQueryChange={(next) => updateInput?.(next)}
    controller={commandController} onkeydowncapture={(event) => {
      if (stopCompositionKey(event)) return;
      if (!sdkCompound) closeOnEscape(event);
    }}
  >
    {#if children}
      <CommandPrimitive.Root {label} {loop} {shouldFilter} {value} onValueChange={handleValueChange}>
        {#snippet child({ props })}
          <div {...props} role="application" class="contents" onkeydown={(event) => {
            if (event.target instanceof Element && event.target.closest('[data-kumo-compound-command-input]')) return;
            if (typeof props.onkeydown === 'function') props.onkeydown(event);
          }}>
            {@render children()}
          </div>
        {/snippet}
      </CommandPrimitive.Root>
    {:else}
    <CommandInput aria-label={label} {placeholder} {...inputProps} class={inputClasses} />
    <div class={listClasses}>
      <CommandList aria-label="Suggestions...">
        {#if !loading}
          {#each groupedCommands as group (group.label ?? '__ungrouped')}
            <CommandGroup class="space-y-0.5">
              {#if group.label}
                <CommandGroupLabel class="mb-2 px-2 pt-1 text-xs font-semibold text-kumo-subtle">
                  {group.label}
                </CommandGroupLabel>
              {/if}
              {#each group.items as command (commandValue(command))}
                <CommandItem value={commandValue(command)} label={command.label} keywords={command.keywords}
                  disabled={command.disabled} class={itemClasses} onSelect={(event) => {
                    handleSelect(command, event instanceof KeyboardEvent && (event.metaKey || event.ctrlKey));
                  }}
                >
                  <span>{command.label}</span>
                  {#if command.description}
                    <span class="truncate text-sm text-kumo-subtle">{command.description}</span>
                  {/if}
                </CommandItem>
              {/each}
            </CommandGroup>
          {/each}
        {/if}
      </CommandList>
      {#if loading}
        <div role="status" class="flex items-center justify-center p-8 text-kumo-subtle">{loadingText}</div>
      {:else}
        <CommandEmpty>
          <div class="p-8 text-center text-kumo-subtle">{emptyText}</div>
        </CommandEmpty>
      {/if}
    </div>
    {/if}
  </Command>
{/snippet}

{#snippet content()}
  {#if sdkCompound || (!children && sdkInput && Object.keys(rest).length === 0)}
    {@render sdkCommand()}
  {:else}
    {@render commandRoot()}
  {/if}
{/snippet}

{#if typeof open === 'boolean'}
  <CommandPaletteDialog bind:open {onOpenChange} {onBackdropClick} {container}>
    {@render content()}
  </CommandPaletteDialog>
{:else}
  {@render content()}
{/if}
