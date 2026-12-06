<script lang="ts">
  import { Input as SDKInput } from '@ui-sdk/svelte/input';
  import { cn } from '#lib/utils/cn.js';
  import { getInputGroupContext, INPUT_GROUP_SIZE } from './context';

  interface Props {
    class?: string;
    value?: string | number;
    defaultValue?: string | number;
    onValueChange?: (value: string) => void;
    oninput?: (event: Event) => void;
    id?: string;
    'aria-label'?: string;
    disabled?: boolean;
    [key: string]: unknown;
  }

  let {
    class: className,
    value = $bindable(''),
    defaultValue,
    onValueChange,
    oninput,
    id,
    'aria-label': ariaLabel,
    disabled,
    ...rest
  }: Props = $props();

  const context = getInputGroupContext();
  const size = $derived(context?.size ?? 'base');
  const tokens = $derived(INPUT_GROUP_SIZE[size]);
  const isIndividual = $derived(context?.focusMode === 'individual');
  const inputId = $derived(id ?? context?.inputId);
  const effectiveAriaLabel = $derived(ariaLabel ?? context?.ariaLabel);
  const isDisabled = $derived(disabled ?? context?.disabled);
  const hasError = $derived(Boolean(context?.error));
  const describedBy = $derived(context?.describedBy);

  function handleInput(event: Event) {
    value = (event.currentTarget as HTMLInputElement).value;
    onValueChange?.(String(value));
    oninput?.(event);
  }

  const attributes = $derived({
    id: inputId,
    'aria-label': effectiveAriaLabel,
    disabled: isDisabled,
    'aria-invalid': hasError || undefined,
    'aria-describedby': describedBy,
    class: cn(
      'flex h-full min-w-0 grow items-center rounded-none border-0 bg-transparent font-sans',
      tokens.inputOuter,
      'text-ellipsis text-kumo-default outline-none',
      'kumo-input-placeholder disabled:text-kumo-disabled',
      isIndividual
        ? [
            'relative ring-0 focus:ring-0 border border-kumo-line',
            'first:rounded-l-[inherit] last:rounded-r-[inherit]',
            'not-first:-ml-px',
            'hover:z-1 hover:border-kumo-line',
            'focus:z-2 focus:border-kumo-focus/50'
          ]
        : 'relative z-1 ring-0! shadow-none focus:ring-0! focus:outline-hidden',
      className
    ),
    oninput: handleInput,
    ...rest,
  });
</script>

{#snippet renderWithDefault({ props }: { props: Record<PropertyKey, unknown> })}
  <input {...props} {defaultValue} />
{/snippet}

{#if rest.type === 'number' || rest.type === 'range'}
  <input {...attributes} {defaultValue} bind:value />
{:else}
  <SDKInput
    {...attributes}
    value={String(value ?? '')}
    render={defaultValue === undefined ? undefined : renderWithDefault}
    onValueChange={(next, details) => {
      if (details.reason === 'reset') value = next;
    }}
  />
{/if}
