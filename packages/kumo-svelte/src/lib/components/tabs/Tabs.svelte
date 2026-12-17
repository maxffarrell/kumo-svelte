<script module lang="ts">
  import type { Snippet } from 'svelte';

  export const KUMO_TABS_VARIANTS = {
    variant: ['segmented', 'underline'],
    size: ['base', 'sm']
  } as const;

  export const KUMO_TABS_DEFAULT_VARIANTS = {
    variant: 'segmented',
    size: 'base'
  } as const;

  export const KUMO_TABS_STYLING = {
    container: {
      height: 32,
      borderRadius: 8,
      background: 'color-accent',
      padding: 0
    },
    tab: {
      paddingX: 10,
      verticalMargin: 0,
      fontSize: 16,
      fontWeight: 500,
      borderRadius: 8,
      activeColor: 'text-color-surface',
      inactiveColor: 'text-color-label'
    },
    indicator: {
      background: 'color-surface-secondary',
      ring: 'color-color-2',
      borderRadius: 6,
      shadow: 'shadow-sm'
    }
  } as const;

  export type TabsVariant = (typeof KUMO_TABS_VARIANTS.variant)[number];
  export type TabsSize = (typeof KUMO_TABS_VARIANTS.size)[number];

  export interface TabsLabels {
    scrollStart?: string;
    scrollEnd?: string;
  }

  export type TabsItem = {
    value: string;
    label: string | Snippet;
    disabled?: boolean;
    class?: string;
    className?: string;
    content?: Snippet;
  };
</script>

<script lang="ts">
  import { tick } from 'svelte';
  import { Tabs as TabsPrimitive } from 'bits-ui';
  import { cn } from '#lib/utils/cn.js';

  interface Props {
    'aria-label'?: string;
    'aria-labelledby'?: string;
    tabs?: TabsItem[];
    items?: TabsItem[];
    value?: string;
    selectedValue?: string;
    onValueChange?: (value: string) => void;
    activateOnFocus?: boolean;
    variant?: TabsVariant;
    size?: TabsSize;
    class?: string;
    className?: string;
    listClassName?: string;
    indicatorClassName?: string;
    listClass?: string;
    triggerClass?: string;
    contentClass?: string;
    labels?: TabsLabels;
    [key: string]: unknown;
  }

  let {
    'aria-label': ariaLabel,
    'aria-labelledby': labelledBy,
    tabs,
    items,
    value = $bindable(),
    selectedValue,
    onValueChange,
    activateOnFocus = false,
    variant = KUMO_TABS_DEFAULT_VARIANTS.variant,
    size = KUMO_TABS_DEFAULT_VARIANTS.size,
    class: className,
    className: classNameAlias,
    listClassName,
    indicatorClassName,
    listClass,
    triggerClass,
    contentClass,
    labels = {},
    ...rest
  }: Props = $props();

  let listEl: HTMLDivElement | null = $state(null);
  let isRtl = $state(false);
  let isOverflowing = $state(false);
  let canScrollStart = $state(false);
  let canScrollEnd = $state(false);
  let activeLeft = $state(0);
  let activeTop = $state(0);
  let activeWidth = $state(0);
  let activeHeight = $state(0);
  let indicatorMeasured = $state(false);
  let indicatorRendered = $state(false);
  let dragState: { pointerId: number; startX: number; scrollLeft: number; dragging: boolean } | null = null;
  let shouldSuppressClick = false;

  const normalizedItems = $derived(tabs ?? items ?? []);
  const isSegmented = $derived(variant === 'segmented');
  const isUnderline = $derived(variant === 'underline');
  const isSm = $derived(size === 'sm');
  const activationMode = $derived(activateOnFocus ? 'automatic' : 'manual');

  function renderLabel(label: TabsItem['label']) {
    return typeof label === 'function' ? label : undefined;
  }

  function updateOverflow() {
    if (!listEl) {
      isOverflowing = false;
      canScrollStart = false;
      canScrollEnd = false;
      return;
    }
    isRtl = getComputedStyle(listEl).direction === "rtl";
    const maxScrollLeft = Math.max(0, listEl.scrollWidth - listEl.clientWidth);
    const scrollLeft = Math.min(Math.max(0, isRtl ? -listEl.scrollLeft : listEl.scrollLeft), maxScrollLeft);
    isOverflowing = maxScrollLeft > 1;
    canScrollStart = scrollLeft > 1;
    canScrollEnd = maxScrollLeft - scrollLeft > 1;
  }

  function updateIndicator() {
    if (!listEl) return;

    const activeTab = listEl.querySelector<HTMLElement>('[data-state="active"], [aria-selected="true"]');
    if (!activeTab) {
      indicatorMeasured = false;
      indicatorRendered = false;
      return;
    }

    // Use layout-space offset* (not getBoundingClientRect) so ancestor
    // transforms (e.g. Dialog scale) can't skew the measurement.
    activeLeft = activeTab.offsetLeft;
    activeTop = activeTab.offsetTop;
    activeWidth = activeTab.offsetWidth;
    activeHeight = activeTab.offsetHeight;

    if (!indicatorMeasured && activeWidth > 0) {
      // First measurement: unhide the indicator at its real size while it is
      // still in the pre-render state (scale-90 / opacity-0 via
      // data-rendered=false), then flip data-rendered on a later frame so it
      // pops in at the correct size and position instead of transitioning its
      // size up from 0x0.
      indicatorMeasured = true;
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          indicatorRendered = true;
        });
      });
    }
  }

  async function syncMeasurements() {
    await tick();
    updateOverflow();
    updateIndicator();
  }

  function handleValueChange(nextValue: string) {
    value = String(nextValue);
    onValueChange?.(value);
    void syncMeasurements();
  }

  function handlePointerDownCapture(event: PointerEvent) {
    if (!listEl || !isOverflowing || event.pointerType !== 'mouse' || event.button !== 0) return;

    dragState = {
      pointerId: event.pointerId,
      startX: event.clientX,
      scrollLeft: listEl.scrollLeft,
      dragging: false
    };
    shouldSuppressClick = false;
  }

  function handlePointerMoveCapture(event: PointerEvent) {
    if (!listEl || !isOverflowing || !dragState || dragState.pointerId !== event.pointerId) return;

    const movementX = event.clientX - dragState.startX;
    if (!dragState.dragging) {
      if (Math.abs(movementX) <= 3) return;
      dragState.dragging = true;
      shouldSuppressClick = true;
      listEl.setPointerCapture(event.pointerId);
    }

    event.preventDefault();
    listEl.scrollLeft = dragState.scrollLeft - movementX;
    updateIndicator();
  }

  function endDrag(event: PointerEvent) {
    if (!listEl || !dragState || dragState.pointerId !== event.pointerId) return;

    dragState = null;
    if (listEl.hasPointerCapture(event.pointerId)) {
      listEl.releasePointerCapture(event.pointerId);
    }
    if (shouldSuppressClick) {
      window.setTimeout(() => {
        shouldSuppressClick = false;
      }, 0);
    }
  }

  function handleClickCapture(event: MouseEvent) {
    if (!shouldSuppressClick) return;

    event.preventDefault();
    event.stopPropagation();
    shouldSuppressClick = false;
  }

  function handleTriggerClick(event: MouseEvent) {
    const trigger = event.currentTarget;
    if (!(trigger instanceof HTMLElement)) return;

    if (!listEl) return;
    const bounds = listEl.getBoundingClientRect();
    const tab = trigger.getBoundingClientRect();
    const left = tab.left < bounds.left ? tab.left - bounds.left : Math.max(0, tab.right - bounds.right);
    if (left) listEl.scrollBy({ left, behavior: 'smooth' });
  }

  function scrollTabs(direction: 'start' | 'end') {
    if (!listEl) return;
    const tabs = Array.from(listEl.querySelectorAll<HTMLElement>('[data-kumo-part="tab"]'));
    let distance = 0;
    for (const tab of tabs) {
      if (distance + tab.offsetWidth > listEl.clientWidth) break;
      distance += tab.offsetWidth;
    }
    const amount = distance || listEl.clientWidth;
    const towardEnd = direction === 'end' ? amount : -amount;
    listEl.scrollBy({ left: isRtl ? -towardEnd : towardEnd, behavior: 'smooth' });
  }

  $effect(() => {
    if (normalizedItems.length === 0) return;
    value ??= selectedValue ?? normalizedItems[0]?.value;
  });

  $effect(() => {
    value;
    variant;
    size;
    normalizedItems;
    void syncMeasurements();
  });

  $effect(() => {
    if (!listEl) return;
    const resizeObserver = new ResizeObserver(() => {
      updateOverflow();
      updateIndicator();
    });

    if (listEl) {
      resizeObserver.observe(listEl);
    }

    const mutationObserver = listEl ? new MutationObserver(() => void syncMeasurements()) : undefined;
    mutationObserver?.observe(listEl!, { childList: true, characterData: true, subtree: true });

    void syncMeasurements();

    return () => {
      resizeObserver.disconnect();
      mutationObserver?.disconnect();
    };
  });
</script>

{#if normalizedItems.length > 0}
  <TabsPrimitive.Root
    value={value ?? selectedValue ?? normalizedItems[0]?.value}
    onValueChange={handleValueChange}
    {activationMode}
    class={cn(
      'relative isolate min-w-0 font-medium',
      isSegmented && (isSm ? 'rounded-md' : 'rounded-lg') + ' ring ring-kumo-hairline/70',
      className,
      classNameAlias
    )}
    {...rest}
  >
    {#if isSegmented}
      <div class={cn('absolute inset-x-0 top-1/2 z-0 -translate-y-1/2 bg-kumo-recessed', isSm ? 'h-5.5 rounded' : 'h-8 rounded-md')}></div>
    {/if}
    <TabsPrimitive.List
      aria-label={ariaLabel}
      aria-labelledby={labelledBy}
      bind:ref={listEl}
      data-overflowing={isOverflowing ? '' : undefined}
      data-overflow-start={canScrollStart ? '' : undefined}
      data-overflow-end={canScrollEnd ? '' : undefined}
      onpointerdowncapture={handlePointerDownCapture}
      onpointermovecapture={handlePointerMoveCapture}
      onpointerupcapture={endDrag}
      onpointercancelcapture={endDrag}
      onclickcapture={handleClickCapture}
      onscroll={updateOverflow}
      class={cn(
        'kumo-tabs-list relative flex min-w-0 shrink items-stretch overflow-x-auto overflow-y-hidden scroll-px-(--scroll-fade-width) [--scroll-fade-width:3rem]',
        isSegmented &&
          'bg-kumo-recessed',
        isSegmented && (isSm ? 'h-5.5 rounded' : 'h-8 rounded-md'),
        isOverflowing && 'cursor-grab active:cursor-grabbing',
        isUnderline && 'gap-4 border-b border-kumo-hairline pb-2',
        isUnderline && (isSm ? 'h-6.5' : 'h-7.5'),
        listClassName,
        listClass
      )}
    >
      {#each normalizedItems as tab (tab.value)}
        <TabsPrimitive.Trigger
          value={tab.value}
          disabled={tab.disabled}
          data-kumo-component="Tabs"
          data-kumo-part="tab"
          onclick={handleTriggerClick}
          class={cn(
            'relative z-2 flex items-center rounded bg-transparent whitespace-nowrap forced-colors:focus-visible:-outline-offset-2 focus:outline-hidden focus:ring-kumo-focus/50 focus-visible:ring-2 focus-visible:ring-kumo-brand',
            isOverflowing ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer',
            isSm ? 'text-xs' : 'text-base',
            isSegmented &&
              'text-kumo-subtle hover:text-kumo-default data-[state=active]:text-kumo-default focus-visible:ring-inset',
            isSegmented && (isSm ? 'px-2 rounded-sm' : 'px-2.5 rounded-md'),
            isUnderline &&
              'text-kumo-subtle hover:bg-kumo-tint hover:text-kumo-default data-[state=active]:hover:bg-kumo-tint data-[state=active]:font-medium data-[state=active]:text-kumo-default',
            isUnderline && (isSm ? 'px-1.5 py-2.5' : 'px-2 py-3'),
            tab.className,
            tab.class,
            triggerClass
          )}
        >
          {#if renderLabel(tab.label)}
            {@render renderLabel(tab.label)?.()}
          {:else}
            {tab.label}
          {/if}
        </TabsPrimitive.Trigger>
      {/each}
      <div
        aria-hidden="true"
        hidden={!indicatorMeasured}
        data-rendered={indicatorRendered}
        class={cn(
          'absolute z-1 transition-all duration-200 data-[rendered=false]:scale-90 data-[rendered=false]:opacity-0',
          isSegmented && cn('bg-kumo-base shadow-sm ring ring-kumo-line', isSm ? 'rounded' : 'rounded-md'),
          isUnderline && 'bottom-0 h-0.5 bg-kumo-brand',
          indicatorClassName
        )}
        style:left={`${activeLeft}px`}
        style:top={isUnderline ? undefined : `${activeTop}px`}
        style:width={`${activeWidth}px`}
        style:height={isUnderline ? undefined : `${activeHeight}px`}
      ></div>
    </TabsPrimitive.List>

    {#if isSegmented}
      {#each [
        { side: 'start', visible: canScrollStart, label: labels.scrollStart ?? (isRtl ? 'Scroll tabs right' : 'Scroll tabs left') },
        { side: 'end', visible: canScrollEnd, label: labels.scrollEnd ?? (isRtl ? 'Scroll tabs left' : 'Scroll tabs right') }
      ] as control (control.side)}
        {@const isLeft = (control.side === 'start') !== isRtl}
        <button
          type="button"
          data-kumo-component="Tabs"
          data-kumo-part="overflow-control"
          data-side={control.side}
          aria-label={control.label}
          aria-hidden={!control.visible}
          tabindex={control.visible ? 0 : -1}
          onclick={() => scrollTabs(control.side as 'start' | 'end')}
          class={cn(
            'absolute inset-y-0 z-3 flex items-center border-0 bg-transparent p-0 transition-opacity duration-150 focus:outline-hidden focus-visible:[&>span]:ring-2 focus-visible:[&>span]:ring-kumo-brand',
            isLeft ? 'left-0 justify-start bg-linear-to-r' : 'right-0 justify-end bg-linear-to-l',
            control.visible ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0',
            'from-kumo-recessed via-kumo-recessed/95 to-transparent',
            isSm ? 'w-8 rounded-md' : 'w-10 rounded-lg'
          )}
        >
          <span class={cn('flex items-center justify-center text-kumo-subtle transition-colors hover:text-kumo-default', isSm ? 'size-5 rounded-sm' : 'size-6 rounded-md', isLeft ? 'ml-1' : 'mr-1')}>
            <svg viewBox="0 0 16 16" fill="none" class="size-3.5" aria-hidden="true">
              <path d={isLeft ? 'M9.25 4.25L5.75 8L9.25 11.75' : 'M6.75 4.25L10.25 8L6.75 11.75'} stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" />
            </svg>
          </span>
        </button>
      {/each}
    {/if}

    {#each normalizedItems as tab (tab.value)}
      {#if tab.content}
        <TabsPrimitive.Content value={tab.value} class={cn('mt-3 outline-none', contentClass)}>
          {@render tab.content()}
        </TabsPrimitive.Content>
      {/if}
    {/each}
  </TabsPrimitive.Root>
{/if}
