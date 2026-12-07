---
title: Slider
description: An input for picking a number, or a range between two numbers, by dragging a thumb along a track.
---

<script>
import ComponentExample from '#lib/docs/ComponentExample.svelte';
</script>

<ComponentExample demo="SliderRangeDemo" />

## Installation

### Barrel

```ts
import { Slider } from "kumo-svelte";
```

### Granular

```ts
import { Slider } from "kumo-svelte/components/slider";
```

## Usage

```svelte
<script>
  import { Slider } from "kumo-svelte";
</script>

<Slider label="Volume" defaultValue={40} />
```

Use `defaultValue` for an initial value or `bind:value` to keep state in sync with the slider. `onValueChange` runs during interaction and `onValueCommitted` runs when the interaction finishes.

## Examples

### Basic Slider

The value badge sits below the thumb, with the minimum and maximum at opposite ends.

<ComponentExample demo="SliderBasicDemo" />

### Range

Pass an array to render one thumb per value. Use `getAriaLabel` to name each thumb separately.

<ComponentExample demo="SliderRangeDemo" />

### Custom Range and Step

Set `min`, `max`, and `step` to constrain the values.

<ComponentExample demo="SliderStepDemo" />

### Formatted Values

Pass `Intl.NumberFormat` options to `format` to format the badges, range labels, and announced value.

<ComponentExample demo="SliderFormatDemo" />

### Sizes

Use `size="sm"` for dense layouts.

<ComponentExample demo="SliderSizesDemo" />

### Controlled

Bind the value to use it elsewhere in the page.

<ComponentExample demo="SliderControlledDemo" />

### Disabled

<ComponentExample demo="SliderDisabledDemo" />

## Accessibility

- Arrow keys, Page Up, Page Down, Home, and End change the focused thumb's value.
- Provide a visible `label` or an accessible name through `getAriaLabel`, `aria-label`, or `aria-labelledby`.
- Value badges and range labels are hidden from assistive technology. Each thumb announces its formatted value.

## API Reference

| Prop | Description |
| --- | --- |
| `size` | Track size. Defaults to `"base"`; use `"sm"` for a compact track. |
| `value`, `defaultValue` | Current or initial value. Supports a number or an array of numbers. |
| `min`, `max`, `step` | Defaults to 0, 100, and 1. |
| `format`, `locale` | Options and locale for number formatting. |
| `getAriaLabel` | Returns an accessible name for the thumb at the given index. |
| `onValueChange`, `onValueCommitted` | Callbacks for value changes and completed interactions. |
| `thumbAlignment` | Defaults to `"edge"`, which keeps thumbs within the track. Use `"center"` to center thumbs on the track endpoints. |
| `disabled` | Disables the slider. |
| `name`, `form` | Include the value in form submission. Use `form` to specify an external form ID. Form reset restores the initial value. |
