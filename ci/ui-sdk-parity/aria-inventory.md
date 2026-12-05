# Component ARIA inventory

Reference: Cloudflare Kumo 2.19.1, [2217abe](https://github.com/cloudflare/kumo/tree/2217abe5963665947dcdb4836148bee6a7d6f4d8).

Names below omit the `aria-` prefix. This is a source inventory, **not** an accessibility-tree comparison: native semantics and attributes produced by Base UI, UI SDK, Bits UI, and descendant components are not inferred. A blank cell does not mean that a component has no ARIA states. Runtime coverage is called out separately.

| Upstream family | Svelte family | Explicit upstream attributes | Explicit Svelte attributes | Runtime |
| --- | --- | --- | --- | --- |
| autocomplete | autocomplete | — | `hidden`, `invalid` | Not run |
| badge | badge | `hidden` | `hidden` | Not run |
| banner | banner | `label` | — | Not run |
| breadcrumbs | breadcrumbs | `current`, `hidden`, `label` | `current`, `hidden`, `label` | Not run |
| button | button | `hidden`, `label`, `labelledby` | `busy`, `hidden`, `label`, `labelledby` | Not run |
| button-group | button-group | `label` | — | Not run |
| chart | chart | `busy`, `describedby`, `hidden`, `label` | `busy`, `describedby`, `hidden`, `label` | Not run |
| checkbox | checkbox | `label`, `labelledby` | `hidden`, `label`, `labelledby` | Not run |
| clipboard-text | clipboard-text | `label`, `live`, `pressed` | `hidden`, `label`, `live`, `pressed` | Not run |
| cloudflare-logo | cloudflare-logo | `label` | `label` | Not run |
| code | code, code-highlighted | — | `hidden`, `label` | Not run |
| collapsible | collapsible | `hidden` | — | Not run |
| combobox | combobox | `describedby`, `label`, `labelledby` | `describedby`, `hidden`, `invalid`, `label`, `labelledby` | Not run |
| command-palette | command-palette | — | `hidden`, `label` | Not run |
| date-picker | date-picker | `disabled`, `hidden` | `hidden`, `label`, `pressed` | Not run |
| date-range-picker | date-range-picker | `label` | `hidden`, `label` | Not run |
| dialog | dialog | — | — | Not run |
| dropdown | dropdown-menu | — | — | Not run |
| empty | empty | `label` | `label` | Not run |
| field | field | `label` | — | Not run |
| flow | flow | `hidden` | `hidden` | Not run |
| grid | grid | — | — | Not run |
| inline-copy-text | inline-copy-text | `hidden`, `label`, `live` | `hidden`, `label`, `live` | Not run |
| input | input, input-area | `label`, `labelledby` | `describedby`, `hidden`, `invalid` | Not run |
| input-group | input-group | `hidden`, `invalid`, `label` | `describedby`, `hidden`, `invalid`, `label` | Not run |
| label | label | `label` | `label` | Not run |
| layer-card | layer-card | — | — | Not run |
| layer-dialog | layer-dialog | `describedby`, `hidden`, `label` | `hidden`, `label` | Not run |
| link | link | `hidden` | `hidden` | Not run |
| loader | loader | `label` | `label` | Not run |
| menubar | menu-bar | `label` | `label` | Not run |
| meter | meter | — | `valuemax`, `valuemin`, `valuenow`, `valuetext` | Not run |
| pagination | pagination | `atomic`, `label`, `live` | `atomic`, `label`, `live` | Not run |
| popover | popover | — | `hidden` | Not run |
| radio | radio | — | `labelledby` | Not run |
| select | select | `label`, `labelledby` | `hidden`, `invalid`, `label`, `labelledby` | Not run |
| sensitive-input | sensitive-input | `describedby`, `disabled`, `hidden`, `label`, `live` | `describedby`, `disabled`, `hidden`, `invalid`, `label`, `live` | Not run |
| sidebar | sidebar | `controls`, `expanded`, `hidden`, `label` | `controls`, `expanded`, `hidden`, `label` | Not run |
| slider | slider | `hidden` | `hidden`, `label`, `labelledby`, `valuetext` | Not run |
| surface | surface | — | — | Not run |
| switch | switch | `busy`, `checked`, `label`, `pressed` | `busy`, `checked`, `hidden`, `label`, `pressed` | Paired fixture (partial state coverage) |
| table | table | `label` | `label` | Not run |
| table-of-contents | table-of-contents | `current`, `label` | `current`, `label` | Not run |
| tabs | tabs | `hidden`, `label`, `selected` | `hidden`, `label`, `selected` | Paired fixture (partial state coverage) |
| tag-input | tag-input | `invalid`, `label` | `describedby`, `invalid`, `label` | Not run |
| text | text | — | — | Not run |
| toast | toasty | `label` | `atomic`, `label`, `live`, `relevant` | Not run |
| toolbar | toolbar | `hidden`, `label`, `labelledby` | `expanded`, `hidden`, `label`, `labelledby` | Not run |
| tooltip | tooltip | — | — | Not run |
| — | logo | — | `hidden`, `label` | Svelte-only |
