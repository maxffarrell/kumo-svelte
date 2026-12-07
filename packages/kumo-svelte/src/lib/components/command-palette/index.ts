import CommandPaletteLinkItem from './CommandPaletteLinkItem.svelte';
import CommandPaletteSeparator from './CommandPaletteSeparator.svelte';
import CommandPaletteViewport from './CommandPaletteViewport.svelte';
import CommandPaletteRoot from './CommandPalette.svelte';
import CommandPaletteDialog from './CommandPaletteDialog.svelte';
import CommandPalettePanel from './CommandPalettePanel.svelte';
import CommandPaletteInput from './CommandPaletteInput.svelte';
import CommandPaletteList from './CommandPaletteList.svelte';
import CommandPaletteGroup from './CommandPaletteGroup.svelte';
import CommandPaletteGroupLabel from './CommandPaletteGroupLabel.svelte';
import CommandPaletteItems from './CommandPaletteItems.svelte';
import CommandPaletteItem from './CommandPaletteItem.svelte';
import CommandPaletteResultItem from './CommandPaletteResultItem.svelte';
import CommandPaletteHighlightedText from './CommandPaletteHighlightedText.svelte';
import CommandPaletteEmpty from './CommandPaletteEmpty.svelte';
import CommandPaletteLoading from './CommandPaletteLoading.svelte';
import CommandPaletteFooter from './CommandPaletteFooter.svelte';

export { default as CommandPaletteRoot } from './CommandPalette.svelte';
export { default as CommandPaletteDialog } from './CommandPaletteDialog.svelte';
export { default as CommandPalettePanel } from './CommandPalettePanel.svelte';
export { default as CommandPaletteInput } from './CommandPaletteInput.svelte';
export { default as CommandPaletteList } from './CommandPaletteList.svelte';
export { default as CommandPaletteGroup } from './CommandPaletteGroup.svelte';
export { default as CommandPaletteGroupLabel } from './CommandPaletteGroupLabel.svelte';
export { default as CommandPaletteItems } from './CommandPaletteItems.svelte';
export { default as CommandPaletteItem } from './CommandPaletteItem.svelte';
export { default as CommandPaletteResultItem } from './CommandPaletteResultItem.svelte';
export { default as CommandPaletteHighlightedText } from './CommandPaletteHighlightedText.svelte';
export { default as CommandPaletteEmpty } from './CommandPaletteEmpty.svelte';
export { default as CommandPaletteLoading } from './CommandPaletteLoading.svelte';
export { default as CommandPaletteFooter } from './CommandPaletteFooter.svelte';
export type { CommandPaletteCommand } from './CommandPalette.svelte';

export const CommandPalette = Object.assign(CommandPaletteRoot, {
  Root: CommandPaletteRoot,
  Dialog: CommandPaletteDialog,
  Panel: CommandPalettePanel,
  Input: CommandPaletteInput,
  List: CommandPaletteList,
  Viewport: CommandPaletteViewport,
  Results: CommandPaletteList,
  Group: CommandPaletteGroup,
  GroupLabel: CommandPaletteGroupLabel,
  GroupHeading: CommandPaletteGroupLabel,
  Items: CommandPaletteItems,
  Item: CommandPaletteItem,
  LinkItem: CommandPaletteLinkItem,
  ResultItem: CommandPaletteResultItem,
  HighlightedText: CommandPaletteHighlightedText,
  Empty: CommandPaletteEmpty,
  Loading: CommandPaletteLoading,
  Separator: CommandPaletteSeparator,
  Footer: CommandPaletteFooter
}) as typeof CommandPaletteRoot & {
  Root: typeof CommandPaletteRoot;
  Dialog: typeof CommandPaletteDialog;
  Panel: typeof CommandPalettePanel;
  Input: typeof CommandPaletteInput;
  List: typeof CommandPaletteList;
  Viewport: typeof CommandPaletteViewport;
  Results: typeof CommandPaletteList;
  Group: typeof CommandPaletteGroup;
  GroupLabel: typeof CommandPaletteGroupLabel;
  GroupHeading: typeof CommandPaletteGroupLabel;
  Items: typeof CommandPaletteItems;
  Item: typeof CommandPaletteItem;
  LinkItem: typeof CommandPaletteLinkItem;
  ResultItem: typeof CommandPaletteResultItem;
  HighlightedText: typeof CommandPaletteHighlightedText;
  Empty: typeof CommandPaletteEmpty;
  Loading: typeof CommandPaletteLoading;
  Separator: typeof CommandPaletteSeparator;
  Footer: typeof CommandPaletteFooter;
};

export default CommandPalette;
