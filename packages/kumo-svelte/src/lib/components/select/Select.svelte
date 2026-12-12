<script lang="ts">
  import type { Snippet } from 'svelte';
  import CaretUpDown from 'phosphor-svelte/lib/CaretUpDown';
  import Check from 'phosphor-svelte/lib/Check';
  import {
    Select as SDKSelect,
    SelectContent as SDKSelectContent,
    SelectItem as SDKSelectItem,
    SelectTrigger as SDKSelectTrigger,
    type SelectValueChangeReason
  } from '@ui-sdk/svelte/select';
  import { Select as SelectPrimitive } from 'bits-ui';
  import Field from '#lib/components/field/Field.svelte';
  import Loader from '#lib/components/loader/Loader.svelte';
  import { cn } from '#lib/utils/cn.js';

  type Size = 'xs' | 'sm' | 'base' | 'lg';
  type SelectValue = unknown;
  type Value = SelectValue | SelectValue[];

  interface Option {
    label: string;
    value: SelectValue;
    disabled?: boolean;
  }

  type ItemDescriptor = string | { label: string; disabled?: boolean };
  type Items = Record<string, ItemDescriptor> | Option[];
  type ContentProps = SelectPrimitive.ContentProps;

  interface Props {
    class?: string;
    contentClass?: string;
    viewportClass?: string;
    options?: Option[];
    items?: Items;
    value?: Value;
    defaultValue?: Value;
    placeholder?: string;
    disabled?: boolean;
    loading?: boolean;
    multiple?: boolean;
    size?: Size;
    id?: string;
    label?: string | Snippet;
    'aria-label'?: string;
    'aria-labelledby'?: string;
    hideLabel?: boolean;
    labelTooltip?: string;
    description?: string;
    error?: string | { message?: string };
    name?: string;
    required?: boolean;
    loop?: boolean;
    onOpenChange?: (open: boolean) => void;
    onOpenChangeComplete?: (open: boolean) => void;
    children?: Snippet;
    trigger?: Snippet<[{ props: Record<string, unknown>; value: string }]>;
    renderValue?: (value: Value) => unknown;
    onValueChange?: (value: Value) => void;
    container?: HTMLElement | string;
    /** Preferred popup side. Collision handling may flip it when space is limited. */
    side?: ContentProps['side'];
    sideOffset?: ContentProps['sideOffset'];
    align?: ContentProps['align'];
    alignOffset?: ContentProps['alignOffset'];
    customAnchor?: ContentProps['customAnchor'];
    strategy?: ContentProps['strategy'];
    avoidCollisions?: ContentProps['avoidCollisions'];
    collisionBoundary?: ContentProps['collisionBoundary'];
    collisionPadding?: ContentProps['collisionPadding'];
    sticky?: ContentProps['sticky'];
    hideWhenDetached?: ContentProps['hideWhenDetached'];
    updatePositionStrategy?: ContentProps['updatePositionStrategy'];
    [key: string]: unknown;
  }

  let {
    class: className,
    contentClass,
    viewportClass,
    options = [],
    items,
    defaultValue,
    value = $bindable(defaultValue ?? ''),
    placeholder = 'Select...',
    disabled = false,
    loading = false,
    multiple = false,
    size = 'base',
    id,
    label,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    hideLabel = false,
    labelTooltip,
    description,
    error,
    name,
    required = false,
    loop,
    onOpenChange,
    onOpenChangeComplete,
    children,
    trigger,
    renderValue,
    onValueChange,
    container,
    side = 'bottom',
    sideOffset = 4,
    align = 'start',
    alignOffset = 0,
    customAnchor,
    strategy,
    avoidCollisions,
    collisionBoundary,
    collisionPadding,
    sticky,
    hideWhenDetached,
    updatePositionStrategy,
    ...rest
  }: Props = $props();

  const componentId = $props.id();
  const triggerId = $derived(id ?? `kumo-select-${componentId}`);
  const labelId = `kumo-select-label-${componentId}`;

  const sizes: Record<Size, string> = {
    xs: 'h-5 rounded-sm px-1.5 text-xs',
    sm: 'h-6.5 rounded-md px-2 text-xs',
    base: 'h-9 rounded-lg px-3 text-base',
    lg: 'h-10 rounded-lg px-4 text-base'
  };

  const iconSizes: Record<Size, string> = {
    xs: 'size-3',
    sm: 'size-3.5',
    base: 'size-4',
    lg: 'size-[18px]'
  };

  const normalizedOptions = $derived.by<Option[]>(() => {
    if (items) {
      if (Array.isArray(items)) return items;

      return Object.entries(items)
        .filter(([, item]) => item !== null && item !== undefined)
        .map(([value, item]) => {
          if (typeof item === 'object') {
            return { value, label: item.label, disabled: item.disabled };
          }

          return { value, label: item };
        });
    }

    return options;
  });

  const serializedOptions = $derived(
    normalizedOptions.map((option, index) => ({
      ...option,
      serializedValue: serializeOptionValue(index)
    }))
  );
  const selectItems = $derived(
    serializedOptions.map(({ serializedValue, label, disabled }) => ({ value: serializedValue, label, disabled }))
  );
  const errorMessage = $derived(typeof error === 'string' ? error : error?.message);
  const isDisabled = $derived(disabled || loading);
  const primitiveValue = $derived(toPrimitiveValue(value, multiple));
  const selectedLabels = $derived.by(() => {
    if (Array.isArray(value)) {
      return value
        .map((selectedValue) => normalizedOptions.find((option) => Object.is(option.value, selectedValue))?.label ?? stringifyValue(selectedValue))
        .join(', ');
    }

    return normalizedOptions.find((option) => Object.is(option.value, value))?.label ?? stringifyValue(value);
  });

  function displayValue(selectionValue: Value) {
    if (!selectionValue || (Array.isArray(selectionValue) && selectionValue.length === 0)) return placeholder;
    if (renderValue) return renderValue(selectionValue);
    return selectedLabels || placeholder;
  }

  function serializeOptionValue(index: number) {
    return `kumo-select:${index}`;
  }

  function stringifyValue(selectionValue: SelectValue) {
    if (selectionValue === null || selectionValue === undefined) return '';
    return typeof selectionValue === 'string' ? selectionValue : String(selectionValue);
  }

  function toPrimitiveValue(selectionValue: Value, isMultiple: boolean) {
    if (isMultiple) {
      const values = Array.isArray(selectionValue) ? selectionValue : [];
      return values.map((entry) => serializeSelectedValue(entry)).filter((entry) => entry !== undefined);
    }

    if (Array.isArray(selectionValue)) return serializeSelectedValue(selectionValue[0]) ?? '';
    return serializeSelectedValue(selectionValue) ?? '';
  }

  function serializeSelectedValue(selectionValue: SelectValue) {
    const option = serializedOptions.find((entry) => Object.is(entry.value, selectionValue));
    if (option) return option.serializedValue;
    return typeof selectionValue === 'string' ? selectionValue : undefined;
  }

  function deserializePrimitiveValue(primitiveValue: string) {
    const option = serializedOptions.find((entry) => entry.serializedValue === primitiveValue);
    return option ? option.value : primitiveValue;
  }

  function setValue(nextValue: Value) {
    value = nextValue;
    onValueChange?.(nextValue);
  }

  function handleSingleValueChange(nextValue: string) {
    setValue(deserializePrimitiveValue(nextValue));
  }

  function handleMultipleValueChange(nextValue: string[]) {
    setValue(nextValue.map((entry) => deserializePrimitiveValue(entry)));
  }

  const triggerClass = $derived(cn(
    'inline-flex w-full items-center justify-between gap-2 bg-kumo-control text-left font-normal text-kumo-default shadow-xs outline-none ring ring-kumo-line transition focus:opacity-100 focus:ring-2 focus:ring-kumo-focus/50 focus-visible:ring-inset disabled:cursor-not-allowed disabled:bg-kumo-control/50 disabled:opacity-50 data-[state=open]:bg-kumo-control *:in-focus:opacity-100',
    sizes[size],
    !value || (Array.isArray(value) && value.length === 0) ? 'text-kumo-placeholder' : undefined,
    errorMessage ? 'ring-kumo-danger! focus:ring-kumo-danger/50!' : undefined,
    className
  ));

  const sdkAnchor = $derived(
    typeof customAnchor === 'string' || (customAnchor && !('contextElement' in customAnchor))
      ? customAnchor : undefined
  );
  const sdkCollisionPadding = $derived.by(() => {
    if (typeof collisionPadding !== 'object') return collisionPadding;
    const { top = 0, right = 0, bottom = 0, left = 0 } = collisionPadding;
    return top === right && top === bottom && top === left ? top : undefined;
  });
  const useLegacy = $derived(Boolean(
    children || (customAnchor && !sdkAnchor) || strategy || avoidCollisions === false ||
    collisionBoundary || (collisionPadding !== undefined && sdkCollisionPadding === undefined) ||
    sticky || hideWhenDetached !== undefined || updatePositionStrategy || Object.keys(rest).length
  ));
  const portalContainer = $derived(
    typeof container === 'string' ? undefined : container ?? (typeof document === 'undefined' ? undefined : document.body)
  );
  let sdkOpen = $state(false);
  const submissionValues = $derived(
    Array.isArray(primitiveValue) ? (primitiveValue.length ? primitiveValue : ['']) : [primitiveValue]
  );

  function handleSDKValueChange(next: string[] | string | null, details: { reason: SelectValueChangeReason; cancel: () => void }) {
    if (details.reason === 'reset') {
      details.cancel();
    } else if (Array.isArray(next)) {
      handleMultipleValueChange(next);
    } else {
      handleSingleValueChange(next ?? '');
    }
  }
</script>

{#snippet customTriggerChild({ props }: { props: Record<string, unknown> })}
  {@render trigger?.({ props, value: selectedLabels || placeholder })}
{/snippet}

{#snippet selectContent()}
  <SelectPrimitive.Trigger
      child={trigger ? customTriggerChild : undefined}
      class={triggerClass}
      id={triggerId}
      aria-label={ariaLabel ?? (!label && !ariaLabelledBy ? placeholder : undefined)}
      aria-labelledby={ariaLabelledBy ?? (!ariaLabel && label ? labelId : undefined)}
      aria-invalid={Boolean(errorMessage) || undefined}
      data-kumo-component="Select"
      data-kumo-part="trigger"
    >
      {#if loading}
        <span class="inline-flex min-w-0 flex-1 items-center">
          <Loader size="sm" class="w-32" />
        </span>
      {:else}
        <SelectPrimitive.Value class="min-w-0 flex-1 truncate data-[placeholder]:text-kumo-placeholder" {placeholder}>
          {#snippet children({ selection, placeholder })}
            <span class={cn('block truncate', !selectedLabels && 'text-kumo-placeholder')}>
              {#if selection.type === 'multiple'}
                {displayValue(selection.selected.map((item) => deserializePrimitiveValue(item.value)))}
              {:else if selection.selected}
                {displayValue(deserializePrimitiveValue(selection.selected.value))}
              {:else}
                {placeholder}
              {/if}
            </span>
          {/snippet}
        </SelectPrimitive.Value>
      {/if}
      <CaretUpDown class={cn('shrink-0 text-kumo-subtle', iconSizes[size])} aria-hidden="true" />
    </SelectPrimitive.Trigger>

    <SelectPrimitive.Portal to={container}>
      <SelectPrimitive.Content
        class={cn(
          'z-50 flex max-h-[var(--bits-select-content-available-height)] max-w-[var(--bits-select-content-available-width)] min-w-[var(--bits-select-anchor-width)] flex-col overflow-hidden rounded-lg bg-kumo-base py-1.5 text-base text-kumo-default shadow-lg ring ring-kumo-line outline-none',
          contentClass
        )}
        preventScroll
        {side}
        {sideOffset}
        {align}
        {alignOffset}
        {customAnchor}
        {strategy}
        {avoidCollisions}
        {collisionBoundary}
        {collisionPadding}
        {sticky}
        {hideWhenDetached}
        {updatePositionStrategy}
      >
        <SelectPrimitive.Viewport class={cn('min-h-0 flex-1 overflow-y-auto overscroll-none scroll-pb-2 scroll-pt-2', viewportClass)}>
          {#if children}
            {@render children()}
          {:else}
            {#each serializedOptions as option (option.serializedValue)}
              <SelectPrimitive.Item
                value={option.serializedValue}
                label={option.label}
                disabled={option.disabled}
                aria-disabled={option.disabled || undefined}
                data-kumo-component="Select"
                data-kumo-part="option"
                class={cn(
                  'group mx-1.5 flex cursor-pointer items-center justify-between gap-2 rounded px-2 py-1.5 text-base outline-none focus-visible:outline-hidden',
                  'focus-visible:z-50 focus-visible:ring-2 focus-visible:ring-kumo-brand focus-visible:ring-inset',
                  'data-[highlighted]:bg-kumo-tint',
                  'data-[disabled]:pointer-events-none data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50'
                )}
              >
                {#snippet children({ selected })}
                  <span class="min-w-0 truncate">{option.label}</span>
                  {#if selected}
                    <Check class="size-4 shrink-0 text-kumo-default" aria-hidden="true" />
                  {/if}
                {/snippet}
              </SelectPrimitive.Item>
            {/each}
          {/if}
        </SelectPrimitive.Viewport>
      </SelectPrimitive.Content>
  </SelectPrimitive.Portal>
{/snippet}

{#snippet sdkParts()}
  <SDKSelectTrigger
    render={trigger ? customTriggerChild : undefined}
    data-state={sdkOpen ? "open" : "closed"}
    data-select-trigger=""
    class={triggerClass}
    id={triggerId}
    aria-label={ariaLabel ?? (!label && !ariaLabelledBy ? placeholder : undefined)}
    aria-labelledby={ariaLabelledBy ?? (!ariaLabel && label ? labelId : undefined)}
    aria-invalid={Boolean(errorMessage) || undefined}
    data-kumo-component="Select"
    data-kumo-part="trigger"
  >
    {#if loading}
      <span class="inline-flex min-w-0 flex-1 items-center">
        <Loader size="sm" class="w-32" />
      </span>
    {:else}
      <span class={cn('block min-w-0 flex-1 truncate', !selectedLabels && 'text-kumo-placeholder')}>
        {displayValue(value)}
      </span>
    {/if}
    <CaretUpDown class={cn('shrink-0 text-kumo-subtle', iconSizes[size])} aria-hidden="true" />
  </SDKSelectTrigger>
  {#if typeof container === 'string'}
    <SelectPrimitive.Portal to={container}>
      {@render sdkContent(document.querySelector(container) ?? undefined)}
    </SelectPrimitive.Portal>
  {:else}
    {@render sdkContent()}
  {/if}
{/snippet}

{#snippet sdkContent(target?: Element)}
  <SDKSelectContent
    container={target}
    class={cn(
      'z-50 flex max-h-[var(--available-height)] max-w-[var(--available-width)] min-w-[var(--anchor-width)] flex-col overflow-hidden rounded-lg bg-kumo-base py-1.5 text-base text-kumo-default shadow-lg ring ring-kumo-line outline-none',
      contentClass
    )}
    {side}
    {sideOffset}
    {align}
    {alignOffset}
    anchor={sdkAnchor}
    collisionPadding={sdkCollisionPadding}
  >
    <div class={cn('min-h-0 flex-1 overflow-y-auto overscroll-none scroll-pb-2 scroll-pt-2', viewportClass)}>
      {#each serializedOptions as option (option.serializedValue)}
        <SDKSelectItem
          value={option.serializedValue}
          label={option.label}
          disabled={option.disabled}
          data-kumo-component="Select"
          data-kumo-part="option"
          class="group mx-1.5 flex cursor-pointer items-center justify-between gap-2 rounded px-2 py-1.5 text-base outline-none focus-visible:outline-hidden focus-visible:z-50 focus-visible:ring-2 focus-visible:ring-kumo-brand focus-visible:ring-inset data-[highlighted]:bg-kumo-tint data-[disabled]:pointer-events-none data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50"
        >
          <span class="min-w-0 truncate">{option.label}</span>
          {#if Array.isArray(primitiveValue) ? primitiveValue.includes(option.serializedValue) : primitiveValue === option.serializedValue}
            <Check class="size-4 shrink-0 text-kumo-default" aria-hidden="true" />
          {/if}
        </SDKSelectItem>
      {/each}
    </div>
  </SDKSelectContent>
{/snippet}

<Field
  class={cn(!label || hideLabel ? 'contents' : undefined)}
  label={!hideLabel ? label : undefined}
  labelId={labelId}
  labelFor={triggerId}
  {description}
  error={errorMessage}
  required={label && !hideLabel ? required : undefined}
>
  {#if label && hideLabel}
    <label id={labelId} for={triggerId} class="sr-only">
      {#if typeof label === 'function'}{@render label()}{:else}{label}{/if}
    </label>
  {/if}

  {#if labelTooltip && !hideLabel}
    <span class="sr-only">{labelTooltip}</span>
  {/if}

  {#if !useLegacy}
    <SDKSelect
      bind:open={sdkOpen}
      onOpenChange={(next) => onOpenChange?.(next)}
      {onOpenChangeComplete}
      {multiple}
      value={primitiveValue}
      items={selectItems}
      onValueChange={handleSDKValueChange}
      disabled={isDisabled}
      virtualFocus
      modal="pointer"
      presentation="popover"
      container={portalContainer}
      {required}
      {loop}
    >
      {@render sdkParts()}
    </SDKSelect>
    {#if name}
      <!-- Keep the submitted selection intact during the browser's synchronous reset. -->
      {#each submissionValues as submitted, index (index)}
        <input type="hidden" {name} value={submitted} disabled={isDisabled} />
      {/each}
    {/if}
  {:else if multiple}
    <SelectPrimitive.Root
      type="multiple"
      value={Array.isArray(primitiveValue) ? primitiveValue : []}
      onValueChange={handleMultipleValueChange}
      items={selectItems}
      disabled={isDisabled}
      {name}
      {required}
      {loop}
      {onOpenChange}
      {onOpenChangeComplete}
      {...rest}
    >
      {@render (selectContent as Snippet)()}
    </SelectPrimitive.Root>
  {:else}
    <SelectPrimitive.Root
      type="single"
      value={Array.isArray(primitiveValue) ? (primitiveValue[0] ?? '') : primitiveValue}
      onValueChange={handleSingleValueChange}
      items={selectItems}
      disabled={isDisabled}
      {name}
      {required}
      {loop}
      {onOpenChange}
      {onOpenChangeComplete}
      {...rest}
    >
      {@render (selectContent as Snippet)()}
    </SelectPrimitive.Root>
  {/if}
</Field>
