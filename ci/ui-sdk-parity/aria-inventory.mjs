// Inventory all component families, including those without explicit aria-* markers.
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const upstream = '2217abe5963665947dcdb4836148bee6a7d6f4d8';
const upstreamRoot = 'packages/kumo/src/components';
const svelteRoot = 'packages/kumo-svelte/src/lib/components';
const ref = (args) => execFileSync('git', args, { encoding: 'utf8' });
const files = ref(['ls-tree', '-r', '--name-only', upstream, upstreamRoot]).trim().split('\n');
const aliases = { code: ['code', 'code-highlighted'], dropdown: ['dropdown-menu'], input: ['input', 'input-area'], menubar: ['menu-bar'], toast: ['toasty'] };
const families = new Set(files.filter((p) => p.split('/').length > 5).map((p) => p.split('/')[4]));
const coverage = new Set(['switch', 'tabs']);
const packages = (source) => {
  const bits = /from\s*['"]bits-ui['"]/.test(source);
  const sdk = /from\s*['"]@ui-sdk\/svelte(?:\/[^'"]*)?['"]/.test(source);
  return bits && sdk ? 'Mixed' : bits ? 'Bits UI' : sdk ? 'UI SDK' : 'No direct import';
};
const notes = {
  'code': 'Paired code text, hidden line numbers, styling, highlight and clipboard action',
  'table-of-contents': 'Paired native lists, named links, current state, focus and navigation',
  autocomplete: 'Paired field association, live listbox and option IDs, filtering, keyboard and pointer selection, and Escape',
  combobox: 'Paired field association, live listbox options, filter, portaled pointer selection, and committed value on Escape',
  'command-palette': 'Paired selection, shortcuts, dialog focus, transitions and portal; SDK external-filter compound parts, custom input and native form attributes',
  badge: 'Paired native text, decorative dot, layout and styles',
  'cloudflare-logo': 'Paired native images, accessible link, popup navigation and layout',
  button: 'Paired action, disabled and busy states, native submission and outline motion',
  'button-group': 'Paired named group, focus order and joined button geometry',
  banner: 'Paired native message, action navigation and warning styles',
  breadcrumbs: 'Paired landmark, current state, focus and responsive variants',
  'date-picker': 'SDK grids and month state, plus single, ordered multiple and completed-range selection; paired limited ranges, multi-month geometry, motion and local-date checks',
  'date-range-picker': 'SDK Gregorian date and local and zoned DateTime grids, DST offsets; paired selection, segment ARIA and form reset',
  dialog: 'Paired modal and alert names and relationships, focus, dismissal, portal and running motion',
  dropdown: 'Paired menu and nested focus, checkbox, links and motion; compound disabled states and portal targets; native-row adapter replaces an item on live disabling',
  empty: 'Paired heading, clipboard effect and feedback motion differences',
  field: 'Paired label association, descriptions, focus and layout; Svelte Field description is not automatically associated',
  'input-group': 'Paired group and field names, suffix focus, sibling action, canceled reset and data',
  input: 'Paired text controls, names and descriptions, focus, trusted and scripted reset and form values',
  flow: 'Paired native list, hidden SVG connectors, keyboard focus and wheel and pointer panning',
  grid: 'Paired responsive CSS layout with no widget semantics',
  'layer-dialog': 'Paired nested alert names and portal targets, role suppression and focus in Svelte, dismissal veto, motion, and SDK scrolling',
  'layer-card': 'Paired named region and layer geometry and styles',
  loader: 'Paired named status and running SVG motion in both preferences',
  select: 'Paired live listbox states, virtual focus, custom trigger, element and selector portals, element, selector and virtual anchors, validation and reset',
  'sensitive-input': 'Paired reveal-first mask, focus, clipboard and trusted and scripted reset; stock SDK negative',
  sidebar: 'Paired desktop and mobile landmarks, focus, bound reopen and width and sheet motion',
  slider: 'Paired layout and form state; pointer-capture probe crosses and retains repeated fields; SDK range bounds still differ',
  surface: 'Paired native compatibility wrapper and computed styles',
  label: 'Paired native association, accessible names, optional content and focus',
  link: 'Paired native focus, navigation, visual variants and hover transitions',
  table: 'Paired native table semantics, mixed selection, focus, resize handle and geometry',
  text: 'Paired native heading, paragraph and typography',
  pagination: 'Paired landmarks, native disabled boundaries, live range text, step focus and page editing',
  menubar: 'Paired native navigation, named view buttons, sequential and arrow focus, action and motion',
  meter: 'Paired named ranges, clamping, custom value and running width motion',
  chart: 'Paired low-level canvas, named image and focus, real drawing motion, resize, click and theme rebind',
  'clipboard-text': 'Paired mask state, real clipboard writes, live feedback and icon motion',
  'inline-copy-text': 'Paired real clipboard writes, cancelable button activation, focus and reduced motion',
  checkbox: 'Paired mixed/checked states, card layout, focus and native submission/reset',
  collapsible: 'Paired findable opening and closing motion, live controls, and programmatic focus return',
  'tag-input': 'Paired validation, real paste, chip actions, focus and repeated form values',
  toolbar: 'Paired toolbar names, actions, caret and arrow focus; stock SDK has one Tab stop',
  popover: 'Paired named dialog, compound close and veto, delayed hover, motion, and focus restoration',
  toast: 'Paired named notifications, Undo and Close focus, pointer hit target, deduplication and actual entrance/exit motion',
  tooltip: 'Paired scoped timing and disable; controller probe needs geometry-aware pointer exit after delayed open',
  radio: 'Paired controls, RTL, layout and immediate reset with native submission compatibility',
  logo: 'Svelte-only; browser-verified names, dimensions and decorative paths'
};
const seen = new Set();
const markers = (source) => [...new Set(source.match(/\baria-[a-z][a-z-]*(?=["'\s=:])/g) ?? [])].sort();
const isSource = (p, extension) => p.endsWith(extension) && !/\.(?:test|spec)\.|\/__tests__\/|\/demos?\//.test(p);
const list = (values) => values.map((s) => '\x60'+s.replace(/^aria-/, '')+'\x60').join(', ') || '—';

console.log('# Component ARIA inventory\n');
console.log(`Reference: Cloudflare Kumo 2.19.1, [${upstream.slice(0, 7)}](https://github.com/cloudflare/kumo/tree/${upstream}).\n`);
console.log('Names below omit the `aria-` prefix. This is a source inventory, **not** an accessibility-tree comparison: native semantics and attributes produced by Base UI, UI SDK, Bits UI, and descendant components are not inferred. A blank cell does not mean that a component has no ARIA states. Primitive imports are direct only, not inherited through shared components. Runtime coverage is called out separately.\n');
console.log('| Upstream family | Svelte family | Explicit upstream attributes | Explicit Svelte attributes | Direct primitive | Runtime |');
console.log('| --- | --- | --- | --- | --- | --- |');
for (const name of [...families].sort()) {
  const choice = aliases[name] ?? [name];
  choice.forEach((dir) => seen.add(dir));
  const u = files.filter((p) => p.startsWith(`${upstreamRoot}/${name}/`) && isSource(p, '.tsx'))
    .map((p) => ref(['show', `${upstream}:${p}`])).join('\n');
  const s = choice.flatMap((dir) => readdirSync(join(svelteRoot, dir), { recursive: true })
    .filter((p) => isSource(p, '.svelte') && !/TestHost\.svelte$/.test(p))
    .map((p) => readFileSync(join(svelteRoot, dir, p), 'utf8'))).join('\n');
  console.log(`| ${name} | ${choice.join(', ')} | ${list(markers(u))} | ${list(markers(s))} | ${packages(s)} | ${notes[name] ?? (coverage.has(name) ? 'Paired fixture (partial state coverage)' : 'Not run')} |`);
}
const unpaired = readdirSync(svelteRoot, { withFileTypes: true })
  .filter((e) => e.isDirectory() && !seen.has(e.name)).map((e) => e.name);
for (const name of unpaired) {
  if (name !== 'logo') throw new Error('Unmapped Svelte family: ' + name);
  const source = readFileSync(join(svelteRoot, name, 'KumoLogo.svelte'), 'utf8');
  console.log('| — | logo | — | ' + list(markers(source)) + ' | ' + packages(source) + ' | ' + notes.logo + ' |');
}
