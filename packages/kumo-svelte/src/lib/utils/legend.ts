// Compound children render inside the items snippet. A fieldset needs its legend first.
export function groupLegend(node: HTMLLegendElement) {
  const group = node.closest('fieldset');
  if (!group || node.parentElement === group) return;
  group.prepend(node);
  return { destroy: () => node.remove() };
}
