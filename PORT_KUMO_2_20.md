# Kumo 2.20.0 port

Upstream range: `@cloudflare/kumo@2.19.1..@cloudflare/kumo@2.20.0`. The Changesets release targets `kumo-svelte@0.20.0`.

| Upstream | Disposition |
| --- | --- |
| `04b3ed53` | Ported searchable block names, category grouping, and multiword fallback. The registry loader already includes blocks. |
| `66f68116` | Already equivalent. The lockfile resolves ECharts 6.1.0 and the workspace enforces that minimum. |
| `054bbacd` | Upstream only. Svelte tooling uses Vite's glob imports. |
| `6ef76c47` | Upstream only. The Hono dependency belongs to Kumo's screenshot Worker. |
| `cdda864e` | Already equivalent. The Svelte lockfile resolves esbuild 0.28.2. |
| `f5b5e1c0` | Already equivalent. The Svelte workspace uses Happy DOM 21.0.4. |
| `fc24865e` | Upstream only. The Svelte site uses SvelteKit. |
| `789a36c5` | Upstream only. The Svelte workspace has no Zod dependency. |
| `bb47c74f` | The Svelte workspace already runs Vite 8 and Vitest 5 directly. Vite+ configuration is upstream-specific. |
| `6b9c3449` | Upstream React lint, test, and toolchain follow-ups. |
| `e16510ac` | Ported input-group focus styling and full-container popup anchoring. |
| `fe87bcb5` | Upstream only. Bits UI ScrollArea does not write the four Base UI overflow properties. |
| `ee011992` | Ported control-first hit area and full-width help and error text. |
| `993d394d` | Ported title wrapping for regular and alert dialogs. |
| `449382bf` | Ported end alignment for composed root menus. Submenus and standalone Positioner retain start alignment. |
| `1ba25ad3` | Ported focusable title tooltips and suppressed activation for unavailable buttons and LinkButtons. |
| `96b2cb62` | Ported the highlight fill to component items and docs search. |
| `8ab12025` | Ported the composition guard, including Safari's legacy key code. |
| `7c4846d2` | Svelte Changesets records the minor bump and generates the Version Packages PR. |

Slider was unchanged in the upstream tag range. The separate Slider fix extends the Bits UI indicator over both grips and restores the upstream example coverage and order.
