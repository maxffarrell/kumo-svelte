import { getContext, setContext } from "svelte";
const key = Symbol("kumo-dropdown-sub");
export const setDropdownSub = (value = true) => setContext(key, value);
export const getDropdownSub = () => getContext<boolean>(key) ?? false;

const openKey = Symbol("kumo-dropdown-open");
export const setDropdownOpen = (get: () => boolean) => setContext(openKey, get);
export const getDropdownOpen = () => getContext<(() => boolean) | undefined>(openKey);

type DropdownAnchor = {
  readonly trigger: HTMLElement | null;
  register: (trigger: HTMLElement) => () => void;
};
const anchorKey = Symbol("kumo-dropdown-anchor");
export const setDropdownAnchor = (anchor: DropdownAnchor) => setContext(anchorKey, anchor);
export const getDropdownAnchor = () => getContext<DropdownAnchor | undefined>(anchorKey);
