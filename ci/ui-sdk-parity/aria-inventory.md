# Component ARIA inventory

Reference: Cloudflare Kumo 2.19.1, [2217abe](https://github.com/cloudflare/kumo/tree/2217abe5963665947dcdb4836148bee6a7d6f4d8).

Names below omit the `aria-` prefix. This is a source inventory, **not** an accessibility-tree comparison: native semantics and attributes produced by Base UI, UI SDK, Bits UI, and descendant components are not inferred. A blank cell does not mean that a component has no ARIA states. Primitive imports are direct only, not inherited through shared components. Runtime coverage is called out separately.

| Upstream family | Svelte family | Explicit upstream attributes | Explicit Svelte attributes | Direct primitive | Runtime |
| --- | --- | --- | --- | --- | --- |
| autocomplete | autocomplete | — | `describedby`, `hidden`, `invalid`, `label`, `labelledby` | Bits UI | Paired field association, live listbox and option IDs, filtering, keyboard and pointer selection, and Escape |
| badge | badge | `hidden` | `hidden` | No direct import | Paired native text, decorative dot, layout and styles |
| banner | banner | `label` | — | No direct import | Paired native message, action navigation and warning styles |
| breadcrumbs | breadcrumbs | `current`, `hidden`, `label` | `current`, `hidden`, `label` | No direct import | Paired landmark, current state, focus and responsive variants |
| button | button | `hidden`, `label`, `labelledby` | `busy`, `describedby`, `disabled`, `hidden`, `label`, `labelledby` | UI SDK | Paired action, disabled and busy states, native submission and outline motion |
| button-group | button-group | `label` | — | No direct import | Paired named group, focus order and joined button geometry |
| chart | chart | `busy`, `describedby`, `hidden`, `label` | `busy`, `describedby`, `hidden`, `label` | Bits UI | Paired low-level canvas, named image and focus, real drawing motion, resize, click and theme rebind |
| checkbox | checkbox | `label`, `labelledby` | `checked`, `hidden`, `label`, `labelledby`, `required` | UI SDK | Paired mixed/checked states, card layout, focus and native submission/reset |
| clipboard-text | clipboard-text | `label`, `live`, `pressed` | `hidden`, `label`, `live`, `pressed` | No direct import | Paired mask state, real clipboard writes, live feedback and icon motion |
| cloudflare-logo | cloudflare-logo | `label` | `label` | No direct import | Paired native images, accessible link, popup navigation and layout |
| code | code, code-highlighted | — | `hidden`, `label` | No direct import | Paired code text, hidden line numbers, styling, highlight and clipboard action |
| collapsible | collapsible | `hidden` | `expanded`, `hidden` | UI SDK | Paired findable opening and closing motion, live controls, and programmatic focus return |
| combobox | combobox | `describedby`, `label`, `labelledby` | `describedby`, `hidden`, `invalid`, `label`, `labelledby` | Bits UI | Paired field association, live listbox options, filter, portaled pointer selection, and committed value on Escape |
| command-palette | command-palette | — | `controls`, `describedby`, `disabled`, `expanded`, `hidden`, `label`, `labelledby` | Mixed | Paired selection, shortcuts, dialog focus, transitions and portal; SDK external-filter compound parts, custom input and native form attributes |
| date-picker | date-picker | `disabled`, `hidden` | `hidden`, `label`, `pressed` | UI SDK | SDK grids and month state, plus single, ordered multiple and completed-range selection; paired limited ranges, multi-month geometry, motion and local-date checks |
| date-range-picker | date-range-picker | `label` | `hidden`, `label` | Mixed | SDK Gregorian date and local and zoned DateTime grids, DST offsets; paired selection, segment ARIA and form reset |
| dialog | dialog | — | `expanded` | UI SDK | Paired modal and alert names and relationships, focus, dismissal, portal and running motion |
| dropdown | dropdown-menu | — | — | Mixed | SDK placement for both root focus modes; paired 2.20 placement and nested focus; stable disabled rows, groups and portal targets |
| empty | empty | `label` | `label` | No direct import | Paired heading, clipboard effect and feedback motion differences |
| field | field | `label` | — | No direct import | Paired label association, descriptions, focus and layout; Svelte Field description is not automatically associated |
| flow | flow | `hidden` | `hidden` | No direct import | Paired native list, hidden SVG connectors, keyboard focus and wheel and pointer panning |
| grid | grid | — | — | No direct import | Paired responsive CSS layout with no widget semantics |
| inline-copy-text | inline-copy-text | `hidden`, `label`, `live` | `hidden`, `label`, `live` | No direct import | Paired real clipboard writes, cancelable button activation, focus and reduced motion |
| input | input, input-area | `label`, `labelledby` | `describedby`, `hidden`, `invalid` | UI SDK | Paired text controls, names and descriptions, focus, trusted and scripted reset and form values |
| input-group | input-group | `hidden`, `invalid`, `label` | `describedby`, `hidden`, `invalid`, `label` | UI SDK | Paired group and field names, suffix focus, sibling action, canceled reset and data |
| label | label | `label` | `label` | UI SDK | Paired native association, accessible names, optional content and focus |
| layer-card | layer-card | — | — | No direct import | Paired named region and layer geometry and styles |
| layer-dialog | layer-dialog | `describedby`, `hidden`, `label` | `hidden`, `label`, `modal` | Mixed | Paired nested alert names and portal targets, role suppression and focus in Svelte, dismissal veto, motion, and SDK scrolling |
| link | link | `hidden` | `hidden` | No direct import | Paired native focus, navigation, visual variants and hover transitions |
| loader | loader | `label` | `label` | No direct import | Paired named status and running SVG motion in both preferences |
| menubar | menu-bar | `label` | `label` | No direct import | Paired native navigation, named view buttons, sequential and arrow focus, action and motion |
| meter | meter | — | — | UI SDK | Paired named ranges, clamping, custom value and running width motion |
| pagination | pagination | `atomic`, `label`, `live` | `atomic`, `label`, `live` | UI SDK | Paired landmarks, native disabled boundaries, live range text, step focus and page editing |
| popover | popover | — | `expanded`, `hidden` | Mixed | Paired named dialog, compound close and veto, delayed hover, motion, and focus restoration |
| radio | radio | — | `labelledby` | UI SDK | Paired controls, RTL, layout and immediate reset with native submission compatibility |
| select | select | `label`, `labelledby` | `disabled`, `hidden`, `invalid`, `label`, `labelledby` | Mixed | Paired live listbox states, virtual focus, custom trigger, element and selector portals, element, selector and virtual anchors, validation and reset |
| sensitive-input | sensitive-input | `describedby`, `disabled`, `hidden`, `label`, `live` | `describedby`, `disabled`, `hidden`, `invalid`, `label`, `live` | UI SDK | Paired reveal-first mask, focus, clipboard and trusted and scripted reset; stock SDK negative |
| sidebar | sidebar | `controls`, `expanded`, `hidden`, `label` | `controls`, `expanded`, `hidden`, `label` | No direct import | Paired desktop and mobile landmarks, focus, bound reopen and width and sheet motion |
| slider | slider | `hidden` | `hidden`, `label`, `labelledby`, `valuetext` | Bits UI | Paired layout and form state; pointer-capture probe crosses and retains repeated fields; SDK range bounds still differ |
| surface | surface | — | — | No direct import | Paired native compatibility wrapper and computed styles |
| switch | switch | `busy`, `checked`, `label`, `pressed` | `busy`, `checked`, `hidden`, `label`, `pressed` | UI SDK | Paired fixture (partial state coverage) |
| table | table | `label` | `label` | No direct import | Paired native table semantics, mixed selection, focus, resize handle and geometry |
| table-of-contents | table-of-contents | `current`, `label` | `current`, `label` | No direct import | Paired native lists, named links, current state, focus and navigation |
| tabs | tabs | `hidden`, `label`, `selected` | `hidden`, `label`, `selected` | UI SDK | Paired fixture (partial state coverage) |
| tag-input | tag-input | `invalid`, `label` | `describedby`, `invalid`, `label` | UI SDK | Paired validation, real paste, chip actions, focus and repeated form values |
| text | text | — | — | No direct import | Paired native heading, paragraph and typography |
| toast | toasty | `label` | `atomic`, `label`, `live`, `relevant` | Bits UI | Paired named notifications, Undo and Close focus, pointer hit target, deduplication and actual entrance/exit motion |
| toolbar | toolbar | `hidden`, `label`, `labelledby` | `expanded`, `hidden`, `label`, `labelledby` | No direct import | Paired toolbar names, actions, caret and arrow focus; stock SDK has one Tab stop |
| tooltip | tooltip | — | `hidden` | Mixed | SDK placement with paired arrows, portals and collision flip; Bits UI scoped timing, disabled state and hover transit |
| — | logo | — | `hidden`, `label` | No direct import | Svelte-only; browser-verified names, dimensions and decorative paths |
