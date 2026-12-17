<script module lang="ts">
  export type CheckboxVariant = 'default' | 'error';

  export function checkboxVariantClasses(variant: CheckboxVariant = 'default') {
    return variant === 'error' ? 'ring-kumo-danger' : 'ring-kumo-hairline';
  }

  export const checkboxControlClasses =
    'relative flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border-0 bg-kumo-base ring focus:outline-hidden after:absolute after:-inset-x-3 after:-inset-y-2 data-[checked]:bg-kumo-contrast data-[checked]:ring-kumo-contrast data-[indeterminate]:bg-kumo-contrast data-[indeterminate]:ring-kumo-contrast data-[state=checked]:bg-kumo-contrast data-[state=checked]:ring-kumo-contrast data-[state=indeterminate]:bg-kumo-contrast data-[state=indeterminate]:ring-kumo-contrast';

  export const checkboxInteractiveClasses =
    'hover:ring-kumo-hairline focus:ring-kumo-focus focus:ring-2 focus-visible:ring-2 focus-visible:ring-kumo-brand';
</script>

<script lang="ts">
  import { Checkbox as CheckboxPrimitive } from 'bits-ui';
  import Check from 'phosphor-svelte/lib/Check';
  import Minus from 'phosphor-svelte/lib/Minus';
  import { cn } from '#lib/utils/cn.js';
  import type { Snippet } from 'svelte';
  import { getKumoLocale } from '#lib/utils/locale.js';
  const locale = getKumoLocale();

  interface Props {
    children?: Snippet;
    class?: string;
    defaultChecked?: boolean;
    readOnly?: boolean;
    form?: string;
    uncheckedValue?: string;
    inputRef?: HTMLInputElement | null;
    checked?: boolean;
    indeterminate?: boolean;
    disabled?: boolean;
    variant?: CheckboxVariant;
    label?: string;
    labelTooltip?: Snippet;
    controlFirst?: boolean;
    required?: boolean;
    name?: string;
    value?: string;
    id?: string;
    'aria-label'?: string;
    'aria-labelledby'?: string;
    onCheckedChange?: (checked: boolean) => void;
    onIndeterminateChange?: (indeterminate: boolean) => void;
    [key: string]: unknown;
  }

  let {
    children,
    class: className,
    defaultChecked = false,
    checked = $bindable(defaultChecked),
    form, uncheckedValue, inputRef = $bindable(null), readOnly = false,
    indeterminate = $bindable(false),
    disabled = false,
    variant = 'default',
    label,
    labelTooltip,
    controlFirst = true,
    required,
    name,
    value,
    id,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    onCheckedChange,
    onIndeterminateChange,
    ...rest
  }: Props = $props();

  let visibleLabel = $derived(label ?? (children ? undefined : undefined));
  let controlLabel = $derived(ariaLabel ?? visibleLabel ?? undefined);
</script>

{#snippet control()}
  <CheckboxPrimitive.Root
    {checked}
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
    aria-required={required || undefined}
    bind:indeterminate
    {disabled}
    {id}
    aria-label={controlLabel}
    aria-labelledby={ariaLabelledBy}
    data-kumo-component="Checkbox"
    onCheckedChange={(next) => { if (!readOnly) { checked = next; onCheckedChange?.(next); } }}
    {onIndeterminateChange}
    class={cn(
      checkboxControlClasses,
      checkboxVariantClasses(variant),
      !disabled && checkboxInteractiveClasses,
      disabled && 'cursor-not-allowed opacity-50',
      className
    )}
    {...rest}
  >
    {#if indeterminate}
      <Minus class="h-3 w-3 text-kumo-inverse" weight="bold" aria-hidden="true" />
    {:else if checked}
      <Check class="h-3 w-3 text-kumo-inverse" weight="bold" aria-hidden="true" />
    {/if}
  </CheckboxPrimitive.Root>
  {#if name || required || inputRef !== null}
    <input type="checkbox" class="sr-only" tabindex="-1" aria-hidden="true"
      bind:this={inputRef} {checked} {disabled} {form} {name} {required} value={value ?? 'on'}
      onclick={(event) => event.preventDefault()} />
    {#if name && !checked && uncheckedValue !== undefined}
      <input type="hidden" {form} {name} {disabled} value={uncheckedValue} />
    {/if}
  {/if}
{/snippet}

{#if label || children}
  <label data-kumo-component="Checkbox" data-kumo-part="label" class={cn('!m-0 !min-h-0 !text-base inline-flex items-center gap-2', controlFirst ? 'flex-row' : 'flex-row-reverse justify-end', disabled ? 'cursor-not-allowed' : 'cursor-pointer')}>
    {@render control()}
    <span class="inline-flex items-center gap-1 text-base font-medium text-kumo-default">
      {#if label}{label}{:else}{@render children?.()}{/if}
      {#if required === false}<span class="text-kumo-subtle">{locale.label.optional}</span>{/if}
      {#if labelTooltip}{@render labelTooltip()}{/if}
    </span>
  </label>
{:else}
  {@render control()}
{/if}
