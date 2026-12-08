<script lang="ts">
  import { position } from "@ui-sdk/core";
  import { DropdownMenu } from "bits-ui";
  import type { Snippet } from "svelte";
  import { getDropdownAnchor, getDropdownSub } from "./context";
  type Side = "top" | "right" | "bottom" | "left";
  type Offset =
    | number
    | ((state: { side: Side; align: "start" | "center" | "end" }) => number);
  let {
    children,
    side,
    align = "start",
    sideOffset,
    alignOffset,
    class: className,
    trapFocus,
    ...rest
  }: Props = $props();

  interface Props {
    children?: Snippet;
    side?: Side;
    align?: "start" | "center" | "end";
    sideOffset?: Offset;
    alignOffset?: Offset;
    class?: string;
    trapFocus?: boolean;
    [key: string]: unknown;
  }
  const sub = getDropdownSub();
  const anchor = getDropdownAnchor();
  const useSDK = $derived(!sub && Boolean(anchor?.trigger) &&
    Object.keys(rest).length === 0);
  const motion = "z-50 outline-hidden transition-[scale,opacity] duration-150 motion-reduce:transition-none data-starting-style:opacity-0 data-ending-style:opacity-0 data-starting-style:scale-95 data-ending-style:scale-95";
  const sdkVariables =
    "--bits-floating-available-height: var(--available-height); --bits-floating-available-width: var(--available-width); --bits-floating-anchor-width: var(--anchor-width); --bits-floating-anchor-height: var(--anchor-height); --bits-floating-transform-origin: var(--transform-origin);";
  let positioner: ReturnType<typeof position> | undefined;
  function positionMenu(element: HTMLElement) {
    const stop = position(() => anchor?.trigger, element, () => ({
      side,
      align,
      sideOffset: offset,
      // Floating UI's alignment axis leaves centered placements centered.
      alignOffset: align === "center" ? 0 : alignment,
      collisionPadding: 0,
    }));
    positioner = stop;
    return () => {
      stop();
      if (positioner === stop) positioner = undefined;
    };
  }
  $effect(() => {
    side;
    align;
    offset;
    alignment;
    positioner?.follow();
  });
  const Content = sub ? DropdownMenu.SubContent : DropdownMenu.Content;
  let element = $state<HTMLElement | null>(null);
  let resolvedSide = $state<Side | undefined>();
  const actualSide = $derived(
    resolvedSide ?? side ?? (sub ? "right" : "bottom"),
  );
  const block = $derived(actualSide === "top" || actualSide === "bottom");
  const offset = $derived(
    typeof sideOffset === "function"
      ? sideOffset({ side: actualSide, align })
      : (sideOffset ?? (sub && !block ? 2 : 8)),
  );
  const alignment = $derived(
    typeof alignOffset === "function"
      ? alignOffset({ side: actualSide, align })
      : (alignOffset ?? (sub && !block ? -6 : 0)),
  );
  $effect(() => {
    if (!element) return;
    const update = () => {
      resolvedSide = element?.dataset.side as Side;
    };
    const observer = new MutationObserver(update);
    observer.observe(element, {
      attributes: true,
      attributeFilter: ["data-side"],
    });
    update();
    return () => observer.disconnect();
  });
</script>

{#if useSDK}
  <DropdownMenu.Content
    {trapFocus}
    bind:ref={element}
    data-kumo-component="DropdownMenu"
    data-kumo-part="positioner"
    data-kumo-placement="sdk"
    class={[motion, "origin-(--transform-origin)", className]}
    style={sdkVariables}
  >
    <!-- Keep the content behavior and direction. The SDK writes the placement attributes. -->
    {#snippet child({ props: { 'data-side': _side, 'data-align': _align, ...props }, wrapperProps })}
      <div {...props} dir={wrapperProps.dir as "auto" | "ltr" | "rtl" | undefined} {@attach positionMenu}>
        {@render children?.()}
      </div>
    {/snippet}
  </DropdownMenu.Content>
{:else}
  <Content
    bind:ref={element}
    {trapFocus}
    {side}
    {align}
    sideOffset={offset}
    alignOffset={alignment}
    data-kumo-component="DropdownMenu"
    data-kumo-part="positioner"
    class={[motion, "origin-(--bits-floating-transform-origin)", className]}
    {...rest}
  >
    {@render children?.()}
  </Content>
{/if}
