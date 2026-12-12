export function isCompositionKey(event: KeyboardEvent) {
  return event.isComposing || event.keyCode === 229;
}

export function stopCompositionKey(event: KeyboardEvent) {
  if (!isCompositionKey(event)) return false;
  event.stopPropagation();
  return true;
}
