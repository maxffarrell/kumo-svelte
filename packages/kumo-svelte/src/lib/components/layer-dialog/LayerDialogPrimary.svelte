<script module lang="ts">
  export interface LayerDialogActionProps {
    children?: import("svelte").Snippet;
    menu?: import("svelte").Snippet;
    menuDisabled?: boolean;
    menuLabel?: string;
    loading?: boolean;
    disabled?: boolean;
    variant?: "primary" | "destructive";
    [key: string]: unknown;
  }
  /** @deprecated Use LayerDialogActionProps. */
  export type LayerDialogPrimaryProps = LayerDialogActionProps;
</script>

<script lang="ts">
  import { Button } from "#lib/components/button/index.js";
  import { ButtonGroup } from "#lib/components/button-group/index.js";
  import { DropdownMenu } from "#lib/components/dropdown-menu/index.js";
  import { getLayerDialogPortal } from "./portal-context";
  const getPortal = getLayerDialogPortal();
  import CaretDown from "phosphor-svelte/lib/CaretDown";
  let {
    children,
    menu,
    disabled = false,
    menuDisabled = disabled,
    menuLabel = "More actions",
    loading = false,
    variant = "primary",
    ...rest
  }: LayerDialogActionProps = $props();
</script>

{#snippet primary()}<Button {loading} {disabled} {variant} {...rest}
    >{@render children?.()}</Button
  >{/snippet}
{#if menu}
  <ButtonGroup aria-label={menuLabel}>
    {@render primary()}
    <DropdownMenu
      ><DropdownMenu.Trigger disabled={disabled && menuDisabled}
        >{#snippet child({ props })}<Button
            {...props}
            {variant}
            disabled={disabled && menuDisabled}
            aria-label={menuLabel}
            shape="square"
            icon={CaretDown}
          />{/snippet}</DropdownMenu.Trigger
      ><DropdownMenu.Content container={getPortal?.() ?? undefined}
        >{@render menu()}</DropdownMenu.Content
      ></DropdownMenu
    >
  </ButtonGroup>
{:else}{@render primary()}{/if}
