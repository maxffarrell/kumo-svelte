import { getContext, setContext } from 'svelte';

export interface LayerDialogContextValue {
  get alert(): boolean;
  get dismissDisabled(): boolean;
  get hasOpenChild(): boolean;
  registerOpenChild(): () => void;
}

const LAYER_DIALOG_CONTEXT = Symbol('kumo-layer-dialog');

export function setLayerDialogContext(context: LayerDialogContextValue) {
  setContext(LAYER_DIALOG_CONTEXT, context);
}

export function getOptionalLayerDialogContext() {
  return getContext<LayerDialogContextValue | undefined>(LAYER_DIALOG_CONTEXT);
}

export function getLayerDialogContext(component: string) {
  const context = getOptionalLayerDialogContext();
  if (!context) throw new Error(`${component} must be used inside <LayerDialog>.`);
  return context;
}
