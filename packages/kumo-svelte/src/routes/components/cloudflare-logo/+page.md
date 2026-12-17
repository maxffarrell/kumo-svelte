---
title: "CloudflareLogo"
description: "Official Cloudflare logo component with glyph and full logo variants."
sourceFile: "components/cloudflare-logo"
---

<script>
  import PropsTable from '#lib/docs/PropsTable.svelte';
  import ComponentExample from '#lib/docs/ComponentExample.svelte';
  import ComponentSection from '#lib/docs/ComponentSection.svelte';
</script>

<!-- Hero Demo -->

<ComponentSection>
  <ComponentExample demo="CloudflareLogoBasicDemo" />
</ComponentSection>

<!-- Installation -->

<ComponentSection>

## Installation

### Barrel

```typescript
import { CloudflareLogo, PoweredByCloudflare } from 'kumo-svelte';
```

### Granular

```typescript
import { CloudflareLogo, PoweredByCloudflare } from 'kumo-svelte/components/cloudflare-logo';
```

</ComponentSection>

<!-- Usage -->

<ComponentSection>

## Usage

```svelte
<script lang="ts">
  import { CloudflareLogo } from 'kumo-svelte';
</script>

<CloudflareLogo class="w-36" />
```

</ComponentSection>

<!-- Examples -->

<ComponentSection>

## Examples

### Glyph Only


Use <code>variant="glyph"</code> to display just the cloud icon without the
  wordmark.

<ComponentExample demo="CloudflareLogoGlyphDemo" />

### Color Variants


The logo supports three color schemes: brand colors, black, and white.

<ComponentExample demo="CloudflareLogoColorVariantsDemo" />

### Glyph Color Variants

<ComponentExample demo="CloudflareLogoGlyphVariantsDemo" />

### Sizing


Size the logo using CSS width classes. The height adjusts automatically to
  maintain aspect ratio.

<ComponentExample demo="CloudflareLogoSizesDemo" />

### Brand Assets Menu

  
Combine with DropdownMenu to create a brand assets menu. Use <code>generateCloudflareLogoSvg()</code> to
    get copy-paste ready SVG markup.

  <ComponentExample demo="CloudflareLogoCopyDemo" />
</ComponentSection>

<!-- PoweredByCloudflare -->

<ComponentSection>

## PoweredByCloudflare

  
A pre-built "Powered by Cloudflare" badge component for footers and attribution.


### Basic Usage

<ComponentExample demo="PoweredByCloudflareBasicDemo" />

### Color Variants

<ComponentExample demo="PoweredByCloudflareVariantsDemo" />

### Footer Example

  <ComponentExample demo="PoweredByCloudflareFooterDemo" />
</ComponentSection>

<!-- SVG Generation -->

<ComponentSection>

## SVG Generation

  
Use <code>generateCloudflareLogoSvg()</code> to get copy-paste ready SVG markup for non-React contexts.


```ts
import { generateCloudflareLogoSvg } from "kumo-svelte";

// Generate glyph SVG (cloud only)
const glyphSvg = generateCloudflareLogoSvg({ variant: "glyph" });

// Generate full logo SVG
const fullSvg = generateCloudflareLogoSvg({ variant: "full" });

// Generate black logo
const blackSvg = generateCloudflareLogoSvg({ color: "black" });

// Copy to clipboard
await navigator.clipboard.writeText(
  generateCloudflareLogoSvg({ variant: "glyph", color: "color" }),
);
```

</ComponentSection>

<!-- API Reference -->

<ComponentSection>

## API Reference

  
CloudflareLogo extends <code>SVGSVGElement</code> and accepts all standard SVG attributes.

  <PropsTable component="CloudflareLogo" />

### CloudflareLogo.PoweredByCloudflare

  
Extends <code>HTMLAnchorElement</code> and accepts all standard anchor attributes.

  <PropsTable component="CloudflareLogo.PoweredByCloudflare" />
</ComponentSection>
