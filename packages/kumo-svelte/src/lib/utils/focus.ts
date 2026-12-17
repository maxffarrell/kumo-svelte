export type FocusTarget = HTMLElement | boolean | null | (() => HTMLElement | boolean | null | undefined);

export function applyFocus(target: FocusTarget | undefined, event?: Event) {
  const element = typeof target === 'function' ? target() : target;
  if (element == null || element === true) return false;
  event?.preventDefault();
  if (element !== false) element.focus({ preventScroll: true });
  return true;
}
