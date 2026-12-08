<script module lang="ts">
  export { dialogVariants, KUMO_DIALOG_DEFAULT_VARIANTS, KUMO_DIALOG_VARIANTS } from './Dialog.variants';
</script>

<script lang="ts">
  import { AlertDialog } from '@ui-sdk/svelte/alert-dialog';
  import {
    Dialog as DialogPrimitive,
    DialogBackdrop,
    DialogContent,
    DialogDescription,
    DialogTitle,
    DialogTrigger
  } from '@ui-sdk/svelte/dialog';
  import type { Snippet } from 'svelte';
  import { cn } from '#lib/utils/cn.js';
  import { dialogVariants, KUMO_DIALOG_DEFAULT_VARIANTS, KUMO_DIALOG_VARIANTS } from './Dialog.variants';

  export const KUMO_DIALOG_STYLING = {
    dimensions: {
      sm: {
        width: 350,
        titleSize: 24,
        descSize: 16,
        padding: 16,
        gap: 8,
        buttonSize: 'sm'
      },
      base: {
        width: 384,
        titleSize: 24,
        descSize: 16,
        padding: 24,
        gap: 16,
        buttonSize: 'base'
      },
      lg: {
        width: 512,
        titleSize: 24,
        descSize: 16,
        padding: 24,
        gap: 16,
        buttonSize: 'base'
      },
      xl: {
        width: 768,
        titleSize: 24,
        descSize: 16,
        padding: 24,
        gap: 16,
        buttonSize: 'base'
      }
    },
    baseTokens: {
      background: 'color-surface',
      text: 'text-color-surface',
      borderRadius: 12,
      shadow: 'shadow-m'
    },
    backdrop: {
      background: 'color-surface-secondary',
      opacity: 0.8
    },
    header: {
      title: { fontWeight: 600, color: 'text-color-surface' },
      closeIcon: { name: 'ph-x', size: 20, color: 'text-color-muted' }
    },
    description: {
      fontWeight: 400,
      color: 'text-color-muted'
    },
    buttons: {
      primary: { background: 'color-primary', text: 'white' },
      secondary: { ring: 'color-border', text: 'text-color-surface' }
    }
  } as const;

  type DialogSize = keyof typeof KUMO_DIALOG_VARIANTS.size;
  type DialogRole = keyof typeof KUMO_DIALOG_VARIANTS.role;

  interface Props {
    trigger?: Snippet<[Record<string, unknown>]>;
    children?: Snippet;
    title?: string;
    description?: string;
    class?: string;
    open?: boolean;
    size?: DialogSize;
    role?: DialogRole;
    disablePointerDismissal?: boolean;
    style?: string;
    container?: HTMLElement | string;
    onOpenChange?: (open: boolean) => void;
    onOpenChangeComplete?: (open: boolean) => void;
    [key: string]: unknown;
  }

  let {
    trigger,
    children,
    title,
    description,
    class: className,
    open = $bindable(false),
    size = KUMO_DIALOG_DEFAULT_VARIANTS.size,
    role = KUMO_DIALOG_DEFAULT_VARIANTS.role,
    disablePointerDismissal = false,
    style,
    container,
    onOpenChange,
    onOpenChangeComplete
  }: Props = $props();

  const backdropClasses =
    'fixed inset-0 bg-kumo-recessed opacity-80 transition-opacity duration-150 motion-reduce:transition-none data-ending-style:opacity-0 data-starting-style:opacity-0';

  let contentClasses = $derived(
    cn(dialogVariants({ size }), className)
  );

  const contentStyle = $derived(
    `--tw-shadow: 0 20px 25px -5px rgb(0 0 0 / 0.03), 0 8px 10px -6px rgb(0 0 0 / 0.03);${style ? ` ${style}` : ''}`
  );

  const portalContainer = $derived.by(() => {
    if (typeof document === 'undefined') return undefined;
    if (typeof container === 'string') {
      // Resolve selectors again on opening and keep the target through the exit animation.
      open;
      return document.querySelector(container) ?? document.body;
    }
    return container ?? document.body;
  });
  function handleOpenChange(next: boolean) {
    open = next;
    onOpenChange?.(next);
  }
</script>

{#snippet triggerChild({ props }: { props: Record<string, unknown> })}
  {@render trigger?.({
    ...props,
    'aria-expanded': open,
    'data-state': open ? 'open' : 'closed',
    'data-kumo-component': 'Dialog',
    'data-kumo-part': 'trigger'
  })}
{/snippet}

{#snippet dialogParts()}
  {#if trigger}
    <DialogTrigger render={triggerChild} />
  {/if}
  <DialogBackdrop class={backdropClasses} />
  <DialogContent class={contentClasses} style={contentStyle}>
    {#if title}<DialogTitle class="pr-14 text-2xl font-semibold text-pretty">{title}</DialogTitle>{/if}
    {#if description}<DialogDescription class="mt-1 text-kumo-subtle">{description}</DialogDescription>{/if}
    <div class={title || description ? 'mt-4' : undefined}>{@render children?.()}</div>
  </DialogContent>
{/snippet}

{#if role === 'alertdialog'}
  <AlertDialog bind:open container={portalContainer} onOpenChange={handleOpenChange} {onOpenChangeComplete}>
    {@render dialogParts()}
  </AlertDialog>
{:else}
  <DialogPrimitive
    bind:open
    container={portalContainer}
    presentation="dialog"
    closeOnOutsidePress={!disablePointerDismissal}
    onOpenChange={handleOpenChange}
    {onOpenChangeComplete}
  >
    {@render dialogParts()}
  </DialogPrimitive>
{/if}
