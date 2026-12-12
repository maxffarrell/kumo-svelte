<script lang="ts">
  import { Checkbox as SDKCheckbox } from '@ui-sdk/svelte/checkbox';
  import { getContext, tick, untrack, type ComponentProps, type Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';
  import { checkboxGroupKey, type CheckboxGroupContext } from './CheckboxGroup.svelte';

  type Props = Pick<HTMLButtonAttributes, 'type' | 'onclick' | 'onkeydown'> & {
    [key: string]: unknown;
    class?: string;
    disabled?: boolean;
    required?: boolean;
    readOnly?: boolean;
    name?: string;
    form?: string;
    value?: string;
    checked?: boolean;
    indeterminate?: boolean;
    readonly?: boolean;
    children?: Snippet<[{ checked: boolean; indeterminate: boolean }]>;
    onCheckedChange?: (checked: boolean) => void;
    onIndeterminateChange?: (indeterminate: boolean) => void;
  };

  let {
    checked = $bindable(false),
    indeterminate = $bindable(false),
    children,
    disabled = false,
    required = false,
    readOnly,
    readonly,
    name,
    form,
    value = 'on',
    type = 'button',
    onclick,
    onkeydown,
    onCheckedChange,
    onIndeterminateChange,
    ...rest
  }: Props = $props();

  const group = getContext<CheckboxGroupContext | undefined>(checkboxGroupKey);
  let effectiveDisabled = $derived(disabled || group?.disabled);
  let effectiveRequired = $derived(required || group?.required);
  let effectiveName = $derived(group?.name || name);
  let effectiveReadOnly = $derived(readOnly ?? Boolean(readonly));

  if (group) {
    // A group supplies the initial value, and external writes can come from
    // either its value binding or an item's independent checked binding.
    untrack(() => {
      if (value) checked = group.value.includes(value);
    });
    $effect.pre(() => {
      if (!value) return;
      const next = group.value.includes(value);
      if (next !== untrack(() => checked)) {
        checked = next;
        untrack(() => onCheckedChange?.(next));
      }
    });
    $effect.pre(() => {
      const next = checked;
      untrack(() => group.setChecked(value, next));
    });
  }

  function clearMixed() {
    if (!indeterminate) return;
    indeterminate = false;
    onIndeterminateChange?.(false);
  }

  function handleCheckedChange(next: boolean | 'indeterminate') {
    if (next === 'indeterminate') return;
    clearMixed();
    checked = next;
    onCheckedChange?.(next);
  }

  function handleClick(event: MouseEvent & { currentTarget: HTMLButtonElement }) {
    onclick?.(event);
    if (event.defaultPrevented || effectiveDisabled || effectiveReadOnly) return;
    // The first press clears the mixed presentation, even if the checkbox is
    // already checked for submission. Keep that checked value in this case.
    if (indeterminate && checked) {
      clearMixed();
      event.preventDefault();
    }
    if (type === 'submit') {
      const button = event.currentTarget;
      void tick().then(() => button.form?.requestSubmit(button));
    }
  }

  function handleKeydown(event: KeyboardEvent & { currentTarget: HTMLButtonElement }) {
    onkeydown?.(event);
    if (event.defaultPrevented || event.key !== 'Enter') return;
    event.preventDefault();
    if (type === 'submit' && !effectiveDisabled && !effectiveReadOnly) {
      event.currentTarget.form?.requestSubmit();
    }
  }

  function keepSelectionOnReset(button: HTMLButtonElement) {
    // The independent checked flag remains the native submission value, even
    // when Kumo exposes the mixed state for its visible control.
    const selection = checked;
    queueMicrotask(() => {
      const input = button.nextElementSibling;
      if (input instanceof HTMLInputElement && input.dataset.slot === 'checkbox-input') {
        input.defaultChecked = selection;
      }
    });
  }
</script>

<SDKCheckbox
  {checked}
  disabled={effectiveDisabled}
  required={effectiveRequired && Boolean(effectiveName)}
  readOnly={effectiveReadOnly}
  name={effectiveName}
  {value}
  {form}
  {...rest}
  data-state={indeterminate ? 'indeterminate' : checked ? 'checked' : 'unchecked'}
  data-indeterminate={indeterminate ? '' : undefined}
  onCheckedChange={handleCheckedChange}
  onclick={handleClick}
  onkeydown={handleKeydown}
>
  {#snippet render({ props }: Parameters<NonNullable<ComponentProps<typeof SDKCheckbox>['render']>>[0])}
    <button
      {...props}
      {form}
      {type}
      role="checkbox"
      aria-checked={indeterminate ? 'mixed' : checked}
      aria-required={effectiveRequired || undefined}
      {@attach keepSelectionOnReset}
    >
      {@render children?.({ checked, indeterminate })}
    </button>
  {/snippet}
</SDKCheckbox>
