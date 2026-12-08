<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { FormEventHandler } from 'svelte/elements';
  import { inputVariants } from '#lib/components/input/input-variants.js';
  import { cn } from '#lib/utils/cn.js';
  import { getComboboxContext, type ComboboxInputSide, type ComboboxSize } from './context';
  import { Combobox as ComboboxPrimitive } from 'bits-ui';

  export interface Props {
    children?: Snippet<[any]>;
    class?: string;
    placeholder?: string;
    'aria-label'?: string;
    'aria-labelledby'?: string;
    'aria-describedby'?: string;
    oninput?: FormEventHandler<HTMLInputElement>;
    inputSide?: ComboboxInputSide;
    value?: unknown[];
    [key: string]: unknown;
  }

  let {
    children,
    class: className,
    placeholder,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledby,
    'aria-describedby': ariaDescribedby,
    oninput,
    inputSide = 'right',
    value,
    ...rest
  }: Props = $props();

  const context = getComboboxContext('Combobox.TriggerMultipleWithInput');
  const handleInput: FormEventHandler<HTMLInputElement> = (event) => {
    oninput?.(event);
    if (event.defaultPrevented) return;
    context.query = event.currentTarget.value;
    if (!context.open && event instanceof InputEvent && event.inputType) context.open = true;
  };
  const selectedValues = $derived(value ?? (Array.isArray(context.value) ? context.value : []));
  const sizeToMinHeight: Record<ComboboxSize, string> = {
    xs: 'min-h-5',
    sm: 'min-h-6.5',
    base: 'min-h-9',
    lg: 'min-h-10'
  };
</script>

{#snippet input(className: string)}
  <ComboboxPrimitive.Input
    class={className}
    {placeholder}
    id={context.fieldInputId}
    aria-label={ariaLabel}
    aria-labelledby={ariaLabelledby ?? (ariaLabel === undefined ? context.fieldLabelId : undefined)}
    aria-describedby={ariaDescribedby ?? context.fieldDescriptionId}
    aria-invalid={context.invalid || undefined}
    oninput={handleInput}
  />
{/snippet}

<div
  bind:this={context.multipleInputAnchor}
  data-kumo-component="Combobox"
  data-kumo-part="trigger-multiple"
  class={cn(
    inputVariants({
      size: context.size,
      variant: context.invalid ? 'error' : 'default',
      parentFocusIndicator: true
    }),
    'flex h-auto cursor-text flex-col gap-1 px-1.5 py-1',
    sizeToMinHeight[context.size],
    'data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50',
    className
  )}
  data-disabled={context.disabled || undefined}
  {...rest}
>
  {#if inputSide === 'top'}
    {@render input('w-full border-0 bg-transparent px-2 py-1 outline-none placeholder:text-kumo-muted')}
  {/if}
  <div class="flex flex-1 flex-wrap items-center gap-1.5">
    {#each selectedValues as selected (typeof selected === 'object' && selected && 'value' in selected ? String(selected.value) : String(selected))}
      {@render children?.(selected)}
    {/each}
    {#if inputSide === 'right'}
      {@render input('min-w-[100px] flex-1 border-0 bg-transparent px-2 py-1 outline-none placeholder:text-kumo-muted')}
    {/if}
  </div>
</div>
