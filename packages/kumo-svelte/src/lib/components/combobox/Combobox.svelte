<script lang="ts">
  import { onMount, type Snippet } from 'svelte';
  import Field from '#lib/components/field/Field.svelte';
  import { cn } from '#lib/utils/cn.js';
  import {
    normalizeComboboxItem,
    isComboboxItemCollection,
    setComboboxContext,
    type ComboboxItem,
    type ComboboxItemCollection,
    type ComboboxSize,
    type NormalizedComboboxItem
  } from './context';
  import { createKumoFilter } from '../filter';
  import { Combobox as ComboboxPrimitive } from 'bits-ui';

  type FieldError = string | { message?: string; match?: boolean };

  export interface Props {
    children?: Snippet;
    class?: string;
    items?: ComboboxItem[] | ComboboxItemCollection<any>;
    options?: ComboboxItem[];
    value?: unknown;
    defaultValue?: unknown;
    open?: boolean;
    multiple?: boolean;
    disabled?: boolean;
    size?: ComboboxSize;
    label?: string | Snippet;
    labelTooltip?: string | Snippet;
    description?: string | Snippet;
    error?: FieldError;
    required?: boolean;
    filter?: ((item: ComboboxItem, query: string) => boolean) | null;
    isItemEqualToValue?: (item: unknown, value: unknown) => boolean;
    onValueChange?: (value: unknown) => void;
    onOpenChange?: (open: boolean) => void;
    [key: string]: unknown;
  }

  let {
    children,
    class: className,
    items,
    options = [],
    defaultValue,
    value = $bindable(defaultValue),
    open = $bindable(false),
    multiple = false,
    disabled = false,
    size = 'base',
    label,
    labelTooltip,
    description,
    error,
    required,
    filter,
    isItemEqualToValue,
    onValueChange,
    onOpenChange,
    ...rest
  }: Props = $props();

  const fieldId = $props.id();
  const fieldInputId = fieldId + "-input";
  let query = $state('');
  let rootElement: HTMLDivElement | null = $state(null);
  let popupElement: HTMLElement | null = $state(null);
  const { contains } = createKumoFilter();

  const sourceItems = $derived(items ?? options);
  const normalizedItems = $derived.by<NormalizedComboboxItem[]>(() => {
    if (isComboboxItemCollection(sourceItems)) {
      return sourceItems.items.map((item) => ({
        label: sourceItems.getLabel(item),
        value: item,
        disabled: sourceItems.isItemDisabled?.(item),
        raw: item as ComboboxItem,
        serializedKey: sourceItems.getValue(item)
      }));
    }
    return sourceItems.map(normalizeComboboxItem);
  });
  const errorMessage = $derived(
    typeof error === 'string' ? error : error?.match === false ? undefined : error?.message
  );
  const fieldLabelId = $derived(label ? fieldId + "-label" : undefined);
  const fieldDescriptionId = $derived(description || errorMessage ? fieldId + "-description" : undefined);
  const filteredItems = $derived.by<NormalizedComboboxItem[]>(() => {
    const term = query.trim().toLowerCase();
    if (!term) return normalizedItems;
    if (filter === null) return normalizedItems;

    return normalizedItems.filter((item) => {
      if (filter) return filter(item.raw, query);
      return contains(item.label, term) || contains(String(item.value), term);
    });
  });

  const serializedOptions = $derived(
    normalizedItems.map((item, index) => ({
      ...item,
      serializedValue: `kumo-combobox:${item.serializedKey ?? index}`
    }))
  );

  function serializeSelectedValue(selectionValue: unknown) {
    const option = serializedOptions.find((entry) => valuesEqual(entry.value, selectionValue));
    if (option) return option.serializedValue;
    return typeof selectionValue === 'string' ? selectionValue : undefined;
  }

  function deserializePrimitiveValue(primitiveValue: string) {
    const option = serializedOptions.find((entry) => entry.serializedValue === primitiveValue);
    return option ? option.value : primitiveValue;
  }

  const primitiveValue = $derived.by(() => {
    if (multiple) {
      const arr = Array.isArray(value) ? value : [];
      return arr.map(serializeSelectedValue).filter((v): v is string => v !== undefined);
    }
    const val = serializeSelectedValue(value);
    return val !== undefined ? val : '';
  });

  const rootInputValue = $derived(open || multiple ? query : labelFor(value));

  function handleSingleValueChange(nextValue: string | undefined) {
    const next = nextValue ? deserializePrimitiveValue(nextValue) : null;
    emit(next);
    query = '';
    open = false;
    onOpenChange?.(false);
  }

  function handleMultipleValueChange(nextValue: string[]) {
    emit(nextValue.map(deserializePrimitiveValue));
    query = '';
  }

  $effect(() => {
    if (!open) {
      query = '';
    }
  });

  function valuesEqual(itemValue: unknown, selectedValue: unknown) {
    if (isItemEqualToValue) return isItemEqualToValue(itemValue, selectedValue);
    if (
      itemValue &&
      selectedValue &&
      typeof itemValue === 'object' &&
      typeof selectedValue === 'object' &&
      'value' in itemValue &&
      'value' in selectedValue
    ) {
      return (itemValue as { value: unknown }).value === (selectedValue as { value: unknown }).value;
    }
    if (itemValue && typeof itemValue === 'object' && 'value' in itemValue) {
      return (itemValue as { value: unknown }).value === selectedValue;
    }
    if (selectedValue && typeof selectedValue === 'object' && 'value' in selectedValue) {
      return itemValue === (selectedValue as { value: unknown }).value;
    }
    return itemValue === selectedValue;
  }

  function isSelected(item: NormalizedComboboxItem) {
    if (multiple) {
      return Array.isArray(value) && value.some((selected) => valuesEqual(item.value, selected));
    }

    return valuesEqual(item.value, value);
  }

  function labelFor(selection: unknown) {
    return normalizedItems.find((item) => valuesEqual(item.value, selection))?.label ?? String(selection ?? '');
  }

  function emit(nextValue: unknown) {
    value = nextValue;
    onValueChange?.(nextValue);
  }

  function select(item: NormalizedComboboxItem) {
    if (item.disabled || disabled) return;

    if (multiple) {
      const current = Array.isArray(value) ? value : [];
      const exists = current.some((selected) => valuesEqual(item.value, selected));
      emit(exists ? current.filter((selected) => !valuesEqual(item.value, selected)) : [...current, item.value]);
      query = '';
      return;
    }

    emit(item.value);
    query = '';
    open = false;
    onOpenChange?.(false);
  }

  function remove(itemValue: unknown) {
    if (!Array.isArray(value)) return;
    emit(value.filter((selected) => !valuesEqual(itemValue, selected)));
  }

  function close() {
    if (!open) return;
    open = false;
    query = '';
    onOpenChange?.(false);
  }

  function handleDocumentPointerDown(event: PointerEvent) {
    if (!rootElement || !open || !(event.target instanceof Node)) return;
    if (!rootElement.contains(event.target) && !popupElement?.contains(event.target)) close();
  }

  function handleFocusOut(event: FocusEvent) {
    if (!rootElement || !open) return;
    const nextTarget = event.relatedTarget;
    if (nextTarget instanceof Node &&
        (rootElement.contains(nextTarget) || popupElement?.contains(nextTarget))) return;
    close();
  }

  onMount(() => {
    document.addEventListener('pointerdown', handleDocumentPointerDown);

    return () => {
      document.removeEventListener('pointerdown', handleDocumentPointerDown);
    };
  });

  let multipleInputAnchor = $state<HTMLElement | null>(null);

  setComboboxContext({
    get multipleInputAnchor() {
      return multipleInputAnchor;
    },
    set multipleInputAnchor(element) {
      multipleInputAnchor = element;
    },
    get items() {
      return normalizedItems;
    },
    get filteredItems() {
      return filteredItems;
    },
    get query() {
      return query;
    },
    set query(nextQuery: string) {
      query = nextQuery;
    },
    get value() {
      return value;
    },
    set value(nextValue: unknown) {
      emit(nextValue);
    },
    get open() {
      return open;
    },
    set open(nextOpen: boolean) {
      open = nextOpen;
      if (!nextOpen) query = '';
      onOpenChange?.(nextOpen);
    },
    get popupElement() {
      return popupElement;
    },
    set popupElement(element) {
      popupElement = element;
    },
    get multiple() {
      return multiple;
    },
    get disabled() {
      return disabled;
    },
    get size() {
      return size;
    },
    get fieldInputId() {
      return fieldInputId;
    },
    get fieldLabelId() {
      return fieldLabelId;
    },
    get fieldDescriptionId() {
      return fieldDescriptionId;
    },
    get invalid() {
      return Boolean(errorMessage);
    },
    isSelected,
    select,
    remove,
    labelFor,
    serializeValue(itemValue: unknown): string {
      const option = serializedOptions.find((entry) => valuesEqual(entry.value, itemValue));
      return option?.serializedValue ?? String(itemValue ?? '');
    }
  });
</script>

{#snippet control()}
  <div
    bind:this={rootElement}
    onfocusout={handleFocusOut}
    class={cn('relative inline-block max-w-full', className)}
    {...rest}
  >
    {#if multiple}
      <ComboboxPrimitive.Root
        type="multiple"
        value={Array.isArray(primitiveValue) ? primitiveValue : []}
        onValueChange={handleMultipleValueChange}
        bind:open={open}
        disabled={disabled}
        {required}
        inputValue={rootInputValue}
      >
        {@render children?.()}
      </ComboboxPrimitive.Root>
    {:else}
      <ComboboxPrimitive.Root
        type="single"
        value={Array.isArray(primitiveValue) ? (primitiveValue[0] ?? '') : primitiveValue}
        onValueChange={handleSingleValueChange}
        bind:open={open}
        disabled={disabled}
        {required}
        inputValue={rootInputValue}
      >
        {@render children?.()}
      </ComboboxPrimitive.Root>
    {/if}
  </div>
{/snippet}

{#if label || description || errorMessage}
  <Field {label} {labelTooltip} {description} error={errorMessage} {required}
    labelFor={fieldInputId} labelId={fieldLabelId} descriptionId={fieldDescriptionId}>
    {@render control()}
  </Field>
{:else}
  {@render control()}
{/if}
