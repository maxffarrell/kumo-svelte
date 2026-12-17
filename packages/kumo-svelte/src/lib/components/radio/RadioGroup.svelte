<script lang="ts" generics="Value = string">
  import { RadioGroup as RadioGroupPrimitive } from "bits-ui";
  import { setContext } from "svelte";
  import type { Snippet } from "svelte";
  import { cn } from "#lib/utils/cn.js";
  import type { RadioAppearance, RadioControlPosition } from "./Radio.svelte";

  export interface Props<Value = string> {
    children?: Snippet;
    legend?: string;
    orientation?: "vertical" | "horizontal";
    appearance?: RadioAppearance;
    error?: string;
    description?: string | Snippet;
    value?: Value;
    defaultValue?: Value;
    disabled?: boolean;
    required?: boolean;
    form?: string;
    readOnly?: boolean;
    inputRef?: HTMLInputElement | null;
    controlPosition?: RadioControlPosition;
    name?: string;
    class?: string;
    onValueChange?: (value: Value, eventDetails?: unknown) => void;
  }

  let {
    children,
    legend,
    orientation = "vertical",
    appearance = "default",
    error,
    description,
    defaultValue,
    value = $bindable(defaultValue),
    disabled = false,
    required, form, readOnly, inputRef = $bindable(null),
    controlPosition,
    name,
    class: className,
    onValueChange,
  }: Props<Value> = $props();

  const componentId = $props.id();
  const legendId = `kumo-radio-legend-${componentId}`;
  setContext("kumo-radio-legend", legendId);

  const serializedValues = new Map<string, unknown>();

  $effect(() => {
    if (value === undefined && defaultValue !== undefined) {
      value = defaultValue;
    }
  });

  function serializeValue(itemValue: unknown) {
    if (typeof itemValue === "string") return itemValue;

    const serialized = `kumo-radio:${typeof itemValue}:${String(itemValue)}`;
    serializedValues.set(serialized, itemValue);
    return serialized;
  }

  function deserializeValue(serializedValue: string) {
    return serializedValues.has(serializedValue)
      ? serializedValues.get(serializedValue)
      : serializedValue;
  }

  const primitiveValue = $derived(
    value === undefined ? undefined : serializeValue(value),
  );
  function handleValueChange(nextValue: string, eventDetails?: unknown) {
    if (readOnly) return;
    const deserializedValue = deserializeValue(nextValue) as Value;
    value = deserializedValue;
    onValueChange?.(deserializedValue, eventDetails);
  }

  setContext("kumo-radio-group", {
    get controlPosition() {
      return controlPosition;
    },
    get orientation() {
      return orientation;
    },
    get appearance() {
      return appearance;
    },
    get selectedValue() { return primitiveValue; },
    serializeValue,
  });
</script>

<RadioGroupPrimitive.Root
  value={primitiveValue}
  orientation={appearance === "segmented" ? "horizontal" : orientation}
  {disabled}
  {required}
  aria-readonly={readOnly || undefined}
    onclickcapture={(event) => {
      if (readOnly) { event.preventDefault(); event.stopPropagation(); }
    }}
    onkeydowncapture={(event) => {
      if (readOnly && [' ', 'Enter', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) {
        event.preventDefault();
        event.stopPropagation();
      }
    }}
  onValueChange={handleValueChange}
>
  {#snippet child({ props })}
    <fieldset
      {...props}
      aria-labelledby={legendId}
      class={cn(
        "flex flex-col p-0",
        appearance === "card" || appearance === "segmented" ? "gap-2" : "gap-4",
        className,
      )}
      {disabled}
    >
      {#if name || required}
        <input bind:this={inputRef} type="radio" class="sr-only" aria-hidden="true" tabindex="-1"
          {name} {required} {disabled} {form} value={primitiveValue} checked={primitiveValue !== undefined}
          onclick={(event) => event.preventDefault()} />
      {/if}
      {#if legend}
        <legend id={legendId} class="text-base font-medium text-kumo-default">
          {legend}
        </legend>
      {/if}
      <div
        data-kumo-component="Radio"
        data-kumo-part="items"
        class={cn(
          appearance === "segmented"
            ? "inline-flex w-max flex-row flex-nowrap items-center self-start rounded-lg bg-kumo-control shadow-xs ring ring-kumo-line"
            : orientation === "vertical"
              ? appearance === "card"
                ? "flex flex-col overflow-hidden rounded-lg ring ring-kumo-line"
                : "flex flex-col gap-2"
              : appearance === "card"
                ? "grid grid-cols-2 overflow-hidden rounded-lg bg-kumo-base ring ring-kumo-line"
                : "flex flex-row flex-wrap gap-2",
        )}
      >
        {@render children?.()}
      </div>
      {#if error}
        <p class="text-sm text-kumo-danger">{error}</p>
      {/if}
      {#if description}
        <p class="text-sm text-kumo-subtle">
          {#if typeof description === "string"}{description}{:else}{@render description()}{/if}
        </p>
      {/if}
    </fieldset>
  {/snippet}
</RadioGroupPrimitive.Root>
