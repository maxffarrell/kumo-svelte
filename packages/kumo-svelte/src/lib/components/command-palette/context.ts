import { getContext, setContext } from 'svelte';

const key = Symbol('CommandPalette');

interface CommandPaletteContext {
  readonly usesSDK: boolean;
  readonly label: string;
  readonly query: string;
  setQuery(value: string): void;
  handleKeydown(event: KeyboardEvent): void;
  connectInput(update: (value: string) => void): () => void;
}

export const setCommandPaletteContext = (context: CommandPaletteContext) => setContext(key, context);
export const getCommandPaletteContext = () => getContext<CommandPaletteContext | undefined>(key);
