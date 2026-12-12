<script lang="ts">
  import type { ComponentProps } from 'svelte';
  import { Command as RawCommand } from '#lib/primitives.js';
  let rawCommandOpen = $state(false);
  let rawCommandSelected = $state('');

  import DropdownFocusProbe from './DropdownFocusProbe.svelte';
  import DropdownAdapterProbe from './DropdownAdapterProbe.svelte';
  import DropdownCompoundProbe from './DropdownCompoundProbe.svelte';
  import TooltipAdapterProbe from './TooltipAdapterProbe.svelte';
  import SliderAdapterProbe from './SliderAdapterProbe.svelte';
  import '#lib/styles.css';
  import { onMount } from "svelte";
  let outsideAction = $state(0);
  let ready = $state(false);
  onMount(() => { ready = true; });
  import { Pagination as SDKPagination, PaginationPrevious as SDKPaginationPrevious,
    PaginationNext as SDKPaginationNext } from '@ui-sdk/svelte/pagination';
  import { PasswordInput as SDKPassword, PasswordInputControl as SDKPasswordControl,
    PasswordInputToggle as SDKPasswordToggle } from '@ui-sdk/svelte/password-input';
  import { Popover as SDKPopover, PopoverTrigger as SDKPopoverTrigger,
    PopoverContent as SDKPopoverContent, PopoverTitle as SDKPopoverTitle } from '@ui-sdk/svelte/popover';
  import { Select as SDKSelect, SelectTrigger as SDKSelectTrigger, SelectContent as SDKSelectContent,
    SelectItem as SDKSelectItem } from '@ui-sdk/svelte/select';
  import * as echarts from 'echarts/core';
  import { BarChart } from 'echarts/charts';
  import { AriaComponent, GridComponent } from 'echarts/components';
  import { CanvasRenderer } from 'echarts/renderers';
  import { ToastRegion as SDKToastRegion, createToaster } from '@ui-sdk/svelte/toast';
  import { Autocomplete } from '#lib/components/autocomplete/index.js';
  import { Combobox } from '#lib/components/combobox/index.js';
  import { CommandPalette } from '#lib/components/command-palette/index.js';
  import { DropdownMenu } from '#lib/components/dropdown-menu/index.js';
  import { Calendar as SDKCalendar } from '@ui-sdk/svelte/calendar';
  import { DateInput as SDKDateInput } from '@ui-sdk/svelte/date-input';
  import { AlertDialog as SDKAlertDialog } from '@ui-sdk/svelte/alert-dialog';
  import {
    Dialog as SDKDialog, DialogBackdrop as SDKDialogBackdrop, DialogClose as SDKDialogClose,
    DialogContent as SDKDialogContent, DialogDescription as SDKDialogDescription,
    DialogTitle as SDKDialogTitle, DialogTrigger as SDKDialogTrigger,
  } from '@ui-sdk/svelte/dialog';
  import { DatePicker as SDKDatePicker, DatePickerInput as SDKDatePickerInput } from '@ui-sdk/svelte/date-picker';
  import { CalendarDate, CalendarDateTime, parseZonedDateTime } from '@internationalized/date';
  import { DatePicker, type DatePickerSelection } from '#lib/components/date-picker/index.js';
  import { DateRangePicker } from '#lib/components/date-range-picker/index.js';
  import { LayerDialog } from '#lib/components/layer-dialog/index.js';
  import { Toasty, createKumoToastManager } from '#lib/components/toasty/index.js';
  import { Chart } from '#lib/components/chart/index.js';
  import List from 'phosphor-svelte/lib/List';
  import SquaresFour from 'phosphor-svelte/lib/SquaresFour';
  import { MenuBar } from '#lib/components/menu-bar/index.js';
  import { Menubar as SDKMenubar } from '@ui-sdk/svelte/menubar';
  import { Menu as SDKMenu, MenuTrigger as SDKMenuTrigger, MenuContent as SDKMenuContent,
    MenuItem as SDKMenuItem, MenuCheckboxItem as SDKMenuCheckboxItem,
    MenuSub as SDKMenuSub, MenuSubTrigger as SDKMenuSubTrigger,
    MenuSubContent as SDKMenuSubContent } from '@ui-sdk/svelte/menu';
  import { Select } from '#lib/components/select/index.js';
  import { Sidebar } from '#lib/components/sidebar/index.js';
  import { Popover } from '#lib/components/popover/index.js';
  import { TagInput } from '#lib/components/tag-input/index.js';
  import { TokenInput as SDKTokens, TokenInputEditor as SDKTokenEditor } from '@ui-sdk/svelte/token-input';
  import { Toolbar as SDKToolbar, ToolbarButton as SDKToolbarButton } from '@ui-sdk/svelte/toolbar';
  import { Toolbar } from '#lib/components/toolbar/index.js';
  import { Dialog } from '#lib/components/dialog/index.js';
  import { Flow } from '#lib/components/flow/index.js';
  import { SensitiveInput } from '#lib/components/sensitive-input/index.js';
  import { TableOfContents } from '#lib/components/table-of-contents/index.js';
  import { Code, CodeBlock, CodeHighlighted } from '#lib/components/code/index.js';
  import { Pagination } from '#lib/components/pagination/index.js';
  import { Field } from '#lib/components/field/index.js';
  import { InputGroup } from '#lib/components/input-group/index.js';
  import { Input, Textarea } from '#lib/components/input/index.js';
  import { Table } from '#lib/components/table/index.js';
  import { ClipboardText } from '#lib/components/clipboard-text/index.js';
  import { InlineCopyText } from '#lib/components/inline-copy-text/index.js';
  import { Banner } from '#lib/components/banner/index.js';
  import { Breadcrumbs } from '#lib/components/breadcrumbs/index.js';
  import { Empty } from '#lib/components/empty/index.js';
  import { Grid, GridItem } from '#lib/components/grid/index.js';
  import { LayerCard } from '#lib/components/layer-card/index.js';
  import { Loader } from '#lib/components/loader/index.js';
  import { Surface } from '#lib/components/surface/index.js';
  import { Button, LinkButton } from '#lib/components/button/index.js';
  import { ButtonGroup } from '#lib/components/button-group/index.js';
  import { Badge } from '#lib/components/badge/index.js';
  import { CloudflareLogo, PoweredByCloudflare } from '#lib/components/cloudflare-logo/index.js';
  import { Link } from '#lib/components/link/index.js';
  import { KumoLogo } from '#lib/components/logo/index.js';
  import { Text } from '#lib/components/text/index.js';
  import { Tooltip, TooltipProvider } from '#lib/components/tooltip/index.js';
  import { Tooltip as SDKTooltip, TooltipContent as SDKTooltipContent, TooltipTrigger as SDKTooltipTrigger } from '@ui-sdk/svelte/tooltip';
  import { Collapsible } from '#lib/components/collapsible/index.js';
  import { Checkbox } from '#lib/components/checkbox/index.js';
  import { Radio } from '#lib/components/radio/index.js';
  import { Label } from '#lib/components/label/index.js';
  import { Slider } from '#lib/components/slider/index.js';
  import { Slider as SDKSlider, SliderControl as SDKSliderControl, SliderThumb as SDKSliderThumb,
    SliderTrack as SDKSliderTrack } from '@ui-sdk/svelte/slider';
  import { Meter } from '#lib/components/meter/index.js';
  import { Switch } from '#lib/components/switch/index.js';
  import { Tabs } from '#lib/components/tabs/index.js';

  echarts.use([BarChart, AriaComponent, GridComponent, CanvasRenderer]);

  const items = [
    { value: 'one', label: 'Overview' },
    { value: 'two', label: 'Activity' },
    { value: 'three', label: 'Longer settings' }
  ];
  const sampleCode = 'const count = 2;\nconsole.log(count);';
  const fruitOptions = ['Apple', 'Apricot', 'Banana', 'Blueberry'];
  let typedSuggestion = $state('');
  let teamChoice = $state<unknown>(null);
  let projectCommandsOpen = $state(false);
  let projectCommandSelection = $state('');
  let customPaletteBackdrop = $state(0);
  const projectCommands = [
    { label: 'Open settings' }, { label: 'Open reports' }, { label: 'Disabled command', disabled: true },
  ];
  let dropdownBookmarks = $state(false);
  let dropdownAction = $state('');
  let calendarMonth = $state<Date | undefined>(new Date(2025, 7, 1));
  let stockLayerTarget = $state<HTMLDivElement>();
  let stockLayerBody = $state<HTMLElement>();
  let vetoedDismissals = $state(0);
  let protectedLayer = $state(false);
  let calendarChanges = $state(0);
  let multipleDates = $state<DatePickerSelection>();
  let limitedRange = $state<DatePickerSelection>();
  let stockStart = $state<string | null>('2025-08-12');
  let stockEnd = $state<string | null>('2025-08-14');
  let calendarDate = $state<DatePickerSelection>(new Date(2025, 7, 12));
  let rangeDays = $state(':');
  const stockToasts = createToaster({ duration: 10000 });
  const toasts = createKumoToastManager();
  let undoCount = $state(0);
  let chartRaised = $state(false);
  let chartNarrow = $state(false);
  let chartNamed = $state(true);
  let chartDark = $state(false);
  let lastChartPoint = $state('');
  let menuView = $state('list');
  let keepCommandDialog = $state(false);
  let tooltipPlacementTarget = $state<HTMLDivElement>();
  let portActions = $state(0);
  let portMenuOffset = $state<ComponentProps<typeof DropdownMenu.Content>['sideOffset']>(19);
  let portMenuAlign = $state<'start' | 'end' | 'center'>('end');
  let portAlignOffset = $state<ComponentProps<typeof DropdownMenu.Content>['alignOffset']>(11);
  let portTeams = $state<unknown>(['Apple']);
  let portSwitch = $state(false);
  let portFieldError = $state(false);
  let stockRegion = $state<string | null>('east');
  let customRegion = $state<unknown>('east');
  let collisionRegion = $state<unknown>('east');
  let controlledSelectOpen = $state(false);
  let selectOpenChanges = $state<boolean[]>([]);
  let selectOpenCompletions = $state<boolean[]>([]);
  let selectChanges = $state<boolean[]>([]);
  let selectCompletions = $state<boolean[]>([]);
  let selectorRegionTarget = $state('#selector-region-first');
  let customRegionPortal = $state<HTMLDivElement>();
  let customRegionAnchor = $state<HTMLDivElement>();
  let selectedRegion = $state<unknown>('east');
  let enabledRegions = $state<unknown>([]);
  const selectRegions = {
    east: 'East',
    blocked: { label: 'Blocked region', disabled: true },
    middle: 'Middle',
    west: 'West',
  };
  let sidebarFixtureOpen = $state(true);
  let toolbarActions = $state(0);
  let dialogOpen = $state(false);
  let dialogChanges = $state<string[]>([]);
  let dialogComplete = $state<boolean[]>([]);
  let protectedOpen = $state(false);
  let alertOpen = $state(false);
  let flowOverflow = $state({ x: false, y: false });
  let fixtureToken = $state('initial fixture');
  let currentContents = $state('introduction');
  let stockPage = $state(1);
  let resultPage = $state(1);
  let unknownPage = $state(1);
  let hostPath = $state('www');
  let queryActions = $state(0);
  let textTitle = $state('Initial title');
  let textDetails = $state('Initial details');
  let textCount = $state<number | string>(3);
  let textValueEvents = $state(0);
  let textInputEvents = $state(0);
  let eastSelected = $state(true);
  let westSelected = $state(false);
  let resizeActions = $state(0);
  let disclosureOpen = $state(false);
  let disclosureChanges = $state(0);
  let disclosureComplete = $state<boolean | undefined>();
  let checked = $state(false);
  let reading = $state(30);
  let choice = $state(false);
  let group = $state(['email']);
  let sliderValue = $state(40);
  let sliderRange = $state([20, 70]);
  let sdkSliderRange = $state<number | number[]>([20, 70]);
  let sliderProbeStep = $state(5);
  let sdkSliderSingle = $state<number | number[]>(40);
  let compoundCommandsOpen = $state(false);
  let compoundCommandQuery = $state('');
  let compoundSelection = $state('');
  const compoundCommands = ['Deploy alpha', 'Deploy beta', 'Disabled deployment'];
  const compoundCommandMatches = $derived(compoundCommands.filter(command =>
    command.toLowerCase().includes(compoundCommandQuery.toLowerCase())));
  let decoratedCommandsOpen = $state(false);
  let decoratedSelection = $state('');
  let buttonActions = $state(0);
  let buttonSubmissions = $state(0);
  let buttonIntent = $state('');
  let tooltipDisabled = $state(false);
  let probeTooltipDisabled = $state(false);
  const probeFirstProvider = { warmUntil: 0 };
  const probeOtherProvider = { warmUntil: 0 };

  let sdkTooltipDisabled = $state(false);
  let formValues = $state(['checked-mixed']);
  let mixedChecked = $state(false);
  let mixedIndeterminate = $state(true);
  let mixedChanges = $state(0);
  const radioCases = [
    { key: 'vertical', direction: 'ltr', orientation: 'vertical', appearance: 'default' },
    { key: 'segmented', direction: 'ltr', orientation: 'horizontal', appearance: 'segmented' },
    { key: 'rtl', direction: 'rtl', orientation: 'horizontal', appearance: 'segmented' }
  ] as const;
  let radioValues = $state<number[]>([10, 10, 10]);
  let submitted = $state(false);
</script>

<main data-ready={ready} style="margin: 24px; width: 440px; font-family: sans-serif">
  <section data-case="autocomplete" style="width: 320px">
    <Autocomplete label="Project search" description="Search terms" items={fruitOptions}
      value={typedSuggestion} onValueChange={(value) => { typedSuggestion = String(value ?? ''); }}>
      <Autocomplete.InputGroup placeholder="Type a project" />
      <Autocomplete.Content>
        <Autocomplete.List>
          {#snippet children(item)}<Autocomplete.Item value={item}>{item}</Autocomplete.Item>{/snippet}
        </Autocomplete.List>
      </Autocomplete.Content>
    </Autocomplete>
    <output>{typedSuggestion}</output>
  </section>
  <section data-case="combobox" style="width: 320px">
    <Combobox label="Team selection" description="Choose a team" items={fruitOptions} bind:value={teamChoice}>
      <Combobox.TriggerInput placeholder="Find a team" />
      <Combobox.Content>
        <Combobox.List>
          {#snippet children(item)}<Combobox.Item value={item}>{item}</Combobox.Item>{/snippet}
        </Combobox.List>
        <Combobox.Empty>No matching teams</Combobox.Empty>
      </Combobox.Content>
    </Combobox>
    <output>{String(teamChoice ?? '')}</output>
  </section>
  <section data-case="command-palette">
    <button type="button" onclick={() => { projectCommandsOpen = true; }}>Open project commands</button>
    <CommandPalette bind:open={projectCommandsOpen} commands={projectCommands}
      placeholder="Search project commands"
      onSelect={(command, details) => { projectCommandSelection = command.label + ':' + details.newTab; }} />
    <output>{projectCommandSelection}</output>
  </section>
  <section data-case="palette-compound">
    <button type="button" onclick={() => { compoundCommandsOpen = true; }}>Open compound commands</button>
    <span id="compound-palette-help">Filter deployment commands.</span>
    <CommandPalette.Root bind:open={compoundCommandsOpen} shouldFilter={false}>
      <CommandPalette.Input bind:value={compoundCommandQuery} aria-label="Search deployment commands"
        aria-describedby="compound-palette-help" placeholder="Filter deployments"
        onkeydown={event => { if (event.shiftKey && event.key === 'End') event.preventDefault(); }} />
      <CommandPalette.List>
        <CommandPalette.Viewport>
          <CommandPalette.Group value="Deployments">
            <CommandPalette.GroupLabel>Deployments</CommandPalette.GroupLabel>
            <CommandPalette.Items>
              {#each compoundCommandMatches as command (command)}
                <CommandPalette.Item value={command} disabled={command === 'Disabled deployment'}
                  onSelect={() => { compoundSelection = command; }}>{command}</CommandPalette.Item>
              {/each}
            </CommandPalette.Items>
          </CommandPalette.Group>
          {#if !compoundCommandQuery}
            <CommandPalette.Separator />
            <CommandPalette.Group value="Resources">
              <CommandPalette.GroupLabel>Resources</CommandPalette.GroupLabel>
              <CommandPalette.LinkItem value="Deployment guide" href="#compound-command-target">
                Deployment guide
              </CommandPalette.LinkItem>
            </CommandPalette.Group>
          {/if}
        </CommandPalette.Viewport>
        <CommandPalette.Empty>No matching deployments.</CommandPalette.Empty>
      </CommandPalette.List>
    </CommandPalette.Root>
    <div id="compound-command-target">Deployment guide destination</div>
    <output data-query>{compoundCommandQuery}</output>
    <output data-picked>{compoundSelection}</output>
  </section>
  <section data-case="palette-raw">
    <button type="button" onclick={() => { rawCommandOpen = true; }}>Open compatibility commands</button>
    <CommandPalette.Root bind:open={rawCommandOpen} shouldFilter={false} label="Search compatibility commands">
      <RawCommand.Input placeholder="Compatibility query" />
      <RawCommand.List>
        <RawCommand.Viewport>
          <RawCommand.Item value="first" onSelect={() => { rawCommandSelected = 'first'; }}>Raw first</RawCommand.Item>
          <RawCommand.Item value="second" onSelect={() => { rawCommandSelected = 'second'; }}>Raw second</RawCommand.Item>
        </RawCommand.Viewport>
      </RawCommand.List>
    </CommandPalette.Root>
    <output>{rawCommandSelected}</output>
  </section>
  <section data-case="palette-input-attributes">
    <button type="button" onclick={() => { decoratedCommandsOpen = true; }}>Open decorated commands</button>
    <span id="decorated-input-hint">Filter the project commands.</span>
    <form id="decorated-commands-form"></form>
    <CommandPalette bind:open={decoratedCommandsOpen} commands={projectCommands}
      inputProps={{
        'aria-label': 'Find a project command',
        'aria-describedby': 'decorated-input-hint',
        'data-project-search': 'custom',
        placeholder: 'Filter commands',
        name: 'command',
        form: 'decorated-commands-form',
        required: true,
        pattern: '[a-z]{3,}',
        maxlength: 12,
        autocomplete: 'organization',
        inputmode: 'search',
        enterkeyhint: 'search',
        spellcheck: false,
      }}
      onSelect={(command) => { decoratedSelection = command.label; }} />
    <output>{decoratedSelection}</output>
  </section>
  <section data-case="palette-dialog">
    <div id="palette-target"></div>
    <CommandPalette.Dialog
      aria-label="Custom project dialog"
      container="#palette-target"
      onBackdropClick={() => { customPaletteBackdrop++; }}
      onEscapeKeydown={(event) => { if (keepCommandDialog) event.preventDefault(); }}
    >
      {#snippet trigger(props)}
        <button type="button" {...props}>Open custom commands</button>
      {/snippet}
      <input aria-label="Custom search" />
      <label><input type="checkbox" bind:checked={keepCommandDialog} />Keep custom dialog open</label>
    </CommandPalette.Dialog>
    <output>{customPaletteBackdrop}</output>
  </section>
  <DropdownAdapterProbe />
  <DropdownAdapterProbe disabledEdges />
  <DropdownAdapterProbe disabledEdges nativeDisabled />
  <DropdownAdapterProbe disabledEdges nativeDisabled guardActivation={false} />
  <section data-case="stock-dropdown">
    <SDKMenu>
      <SDKMenuTrigger>SDK record actions</SDKMenuTrigger>
      <SDKMenuContent>
        <SDKMenuItem>SDK edit record</SDKMenuItem>
        <SDKMenuItem disabled>SDK unavailable action</SDKMenuItem>
        <SDKMenuCheckboxItem value="sdk-bookmarks">SDK bookmarks</SDKMenuCheckboxItem>
        <SDKMenuSub>
          <SDKMenuSubTrigger>SDK more actions</SDKMenuSubTrigger>
          <SDKMenuSubContent><SDKMenuItem>SDK archive record</SDKMenuItem></SDKMenuSubContent>
        </SDKMenuSub>
      </SDKMenuContent>
    </SDKMenu>
  </section>
  {#each ['default', 'element', 'selector'] as const as placement (placement)}
    <DropdownCompoundProbe {placement} />
    <DropdownCompoundProbe sdk {placement} />
    <DropdownCompoundProbe sdk portalShim {placement} />
    <DropdownCompoundProbe sdk portalShim keepRow {placement} />
  {/each}
  <DropdownFocusProbe />
  <DropdownFocusProbe cancelFocusOut />
  <DropdownFocusProbe pointer />
  <section data-case="dropdown">
    <DropdownMenu>
      <DropdownMenu.Trigger>
        {#snippet child({ props })}<button type="button" {...props}>Record actions</button>{/snippet}
      </DropdownMenu.Trigger>
      <DropdownMenu.Content>
        <DropdownMenu.Item onSelect={() => { dropdownAction = 'edit'; }}>Edit record</DropdownMenu.Item>
        <DropdownMenu.Item disabled>Unavailable record action</DropdownMenu.Item>
        <DropdownMenu.CheckboxItem closeOnSelect={false} bind:checked={dropdownBookmarks}>Show bookmarks</DropdownMenu.CheckboxItem>
        <DropdownMenu.Sub>
          <DropdownMenu.SubTrigger>More record actions</DropdownMenu.SubTrigger>
          <DropdownMenu.SubContent>
            <DropdownMenu.Item onSelect={() => { dropdownAction = 'archive'; }}>Archive record</DropdownMenu.Item>
          </DropdownMenu.SubContent>
        </DropdownMenu.Sub>
        <DropdownMenu.LinkItem href="#dropdown-target">Record guide</DropdownMenu.LinkItem>
      </DropdownMenu.Content>
    </DropdownMenu>
    <button type="button">After record actions</button>
    <output>{dropdownAction}:{String(dropdownBookmarks)}</output>
    <div id="dropdown-target">Record guide destination</div>
  </section>
  <section data-case="port-220" style="padding-left: 160px; width: 520px">
    <DropdownMenu>
      <DropdownMenu.Trigger>
        {#snippet child({ props })}<button type="button" {...props}>Standalone alignment</button>{/snippet}
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Positioner>
          <DropdownMenu.Popup><DropdownMenu.Item>Standalone menu item</DropdownMenu.Item></DropdownMenu.Popup>
        </DropdownMenu.Positioner>
      </DropdownMenu.Portal>
    </DropdownMenu>
    <DropdownMenu>
      <DropdownMenu.Trigger>
        {#snippet child({ props })}<button type="button" {...props}>Trapped alignment</button>{/snippet}
      </DropdownMenu.Trigger>
      <DropdownMenu.Content trapFocus><DropdownMenu.Item>Trapped menu item</DropdownMenu.Item></DropdownMenu.Content>
    </DropdownMenu>
    <DropdownMenu>
      <DropdownMenu.Trigger>
        {#snippet child({ props })}<button type="button" {...props}>Functional offset alignment</button>{/snippet}
      </DropdownMenu.Trigger>
      <DropdownMenu.Content trapFocus sideOffset={({ side }) => side === 'bottom' ? 19 : 6}>
        <DropdownMenu.Item>Functional offset menu item</DropdownMenu.Item>
      </DropdownMenu.Content>
    </DropdownMenu>
    <DropdownMenu>
      <DropdownMenu.Trigger>
        {#snippet child({ props })}<button type="button" {...props}>Numeric offset alignment</button>{/snippet}
      </DropdownMenu.Trigger>
      <DropdownMenu.Content trapFocus sideOffset={portMenuOffset} align={portMenuAlign} alignOffset={portAlignOffset}>
        <DropdownMenu.Item>Numeric offset menu item</DropdownMenu.Item>
      </DropdownMenu.Content>
    </DropdownMenu>
    <button type="button" data-set-menu-offset onclick={() => { portMenuOffset = 0; }}>Move menu</button>
    <button type="button" data-set-menu-callback onclick={() => { portMenuOffset = ({ side }) => side === 'top' ? 13 : 7; }}>Set offset callback</button>
    <button type="button" data-center-menu onclick={() => { portMenuAlign = 'center'; }}>Center menu</button>
    <button type="button" data-start-menu onclick={() => {
      portMenuAlign = 'start';
      portAlignOffset = ({ align }) => align === 'start' ? 13 : 11;
    }}>Start menu</button>
    <div data-port-button>
      <Button disabled title="Team policy" onclick={() => { portActions += 1; }}>Unavailable save</Button>
      <LinkButton disabled title="External policy" href="#port-target">Unavailable link</LinkButton>
      <output>{portActions}</output>
      <span id="port-target">Policy destination</span>
    </div>
    <div data-port-combobox>
      <Combobox multiple items={fruitOptions} bind:value={portTeams}>
        <Combobox.TriggerMultipleWithInput aria-label="Filter pinned teams" placeholder="Find a pinned team">
          {#snippet children(item)}<Combobox.Chip value={item}>{item}</Combobox.Chip>{/snippet}
        </Combobox.TriggerMultipleWithInput>
        <Combobox.Content>
          <Combobox.List>
            {#snippet children(item)}<Combobox.Item value={item}>{item}</Combobox.Item>{/snippet}
          </Combobox.List>
        </Combobox.Content>
      </Combobox>
      <output>{Array.isArray(portTeams) ? portTeams.join(',') : ''}</output>
    </div>
    <div data-port-field>
      <Field controlFirst label="Send updates" labelFor="port-updates" labelId="port-updates-label" descriptionId="port-updates-description"
        description="Updates go to your account inbox." error={portFieldError ? 'Choose whether to send updates.' : undefined}>
        <Switch id="port-updates" aria-labelledby="port-updates-label" aria-describedby="port-updates-description" bind:checked={portSwitch} />
      </Field>
      <button type="button" onclick={() => { portFieldError = !portFieldError; }}>Toggle field error</button>
    </div>
    <Dialog title="Review the selected deployment and confirm the long running update"
      description="Check the project before proceeding.">
      {#snippet trigger(props)}<button type="button" {...props}>Open wrapping dialog</button>{/snippet}
    </Dialog>
  </section>
  <section data-case="tooltip-placement" style="width: 560px; padding-inline: 130px">
    <div data-tooltip-placement-target id="tooltip-placement-target" bind:this={tooltipPlacementTarget}></div>
    {#each ['top', 'right', 'bottom', 'left'] as const as side (side)}
      <TooltipProvider>
        <Tooltip {side} delay={0}
          container={side === 'right' ? tooltipPlacementTarget : side === 'left' ? '#tooltip-placement-target' : undefined}
          content={`Place ${side}`}>
          {#snippet trigger(props)}<button type="button" {...props}>Hint {side}</button>{/snippet}
        </Tooltip>
      </TooltipProvider>
    {/each}
  </section>
  <section data-case="date-picker">
    <DatePicker mode="single" bind:month={calendarMonth}
      bind:selected={calendarDate} disabled={new Date(2025, 7, 13)}
      endMonth={new Date(2025, 8, 1)} onChange={() => { calendarChanges += 1; }} />
    <output
      data-month={calendarMonth?.getMonth()}
      data-hours={calendarDate instanceof Date ? calendarDate.getHours() : undefined}
      data-changes={calendarChanges}
    >{calendarDate instanceof Date ? calendarDate.getDate() : ''}</output>
    <button type="button" onclick={() => {
      calendarMonth = new Date(2025, 7, 1);
      calendarDate = new Date(2025, 7, 12);
    }}>Restore August selection</button>
  </section>
  <section data-case="date-picker-multiple">
    <DatePicker mode="multiple" month={new Date(2026, 1, 1)} numberOfMonths={2}
      fixedWeeks={false} hidden={new Date(2026, 1, 28)}
      bind:selected={multipleDates} required max={2} />
    <output>{Array.isArray(multipleDates) ? multipleDates.map(date => date.getDate()).join(':') : ''}</output>
  </section>
  <section data-case="date-picker-limited-range">
    <DatePicker mode="range" month={new Date(2025, 7, 1)} bind:selected={limitedRange}
      disabled={new Date(2025, 7, 13)} excludeDisabled min={2} max={4} />
    <output>{limitedRange && !(limitedRange instanceof Date) && !Array.isArray(limitedRange)
      ? (limitedRange.from?.getDate() ?? '') + ':' + (limitedRange.to?.getDate() ?? '')
      : ''}</output>
  </section>
  <form data-case="date-range">
    <DateRangePicker placeholder={new CalendarDate(2025, 8, 1)} startName="from" endName="to"
      onValueChange={(next) => { rangeDays = (next.start?.day ?? '') + ':' + (next.end?.day ?? ''); }} />
    <output>{rangeDays}</output>
    <button type="reset">Reset date fields</button>
  </form>
  <section data-case="date-range-custom-week">
    <DateRangePicker placeholder={new CalendarDate(2026, 1, 1)} locale="en-GB"
      weekStartsOn={1} fixedWeeks={false} numberOfMonths={1} calendarLabel="Invoice dates" />
  </section>
  <form data-case="date-range-with-time">
    <DateRangePicker placeholder={new CalendarDateTime(2025, 8, 1, 9, 30)}
      granularity="minute" hourCycle={24} numberOfMonths={1} startName="from" endName="to" />
  </form>
  <form data-case="date-range-zoned">
    <DateRangePicker placeholder={parseZonedDateTime('2025-11-01T09:30[America/New_York]')}
      granularity="minute" hourCycle={24} numberOfMonths={1} startName="from" endName="to" />
  </form>
  <section data-case="stock-calendar">
    <SDKCalendar mode="single" defaultMonth="2025-08" defaultValue="2025-08-12" />
    <button type="button">After SDK calendar</button>
  </section>
  <section data-case="stock-range-picker">
    <SDKDatePicker mode="range">
      <SDKDatePickerInput aria-label="Stock start date" />
      <SDKDatePickerInput end aria-label="Stock end date" />
    </SDKDatePicker>
  </section>
  <form data-case="stock-range-segments">
    <SDKDateInput name="from" bind:value={stockStart} locale="en-US" />
    <SDKDateInput name="to" bind:value={stockEnd} locale="en-US" />
    <output>{stockStart}:{stockEnd}</output>
    <button type="reset">Reset stock dates</button>
  </form>
  <section data-case="layer-dialog">
    <LayerDialog bind:open={protectedLayer} dismissDisabled>
      <LayerDialog.Trigger>Open protected layer</LayerDialog.Trigger>
      <LayerDialog.Content closeLabel="Dismiss protected layer">
        <LayerDialog.Title>Protected layer</LayerDialog.Title>
        <LayerDialog.Description>Work is in progress.</LayerDialog.Description>
        <LayerDialog.Body>
          <button type="button" onclick={() => { protectedLayer = false; }}>Finish work</button>
        </LayerDialog.Body>
      </LayerDialog.Content>
    </LayerDialog>
    <div id="layer-portal-target"></div>
    <LayerDialog>
      <LayerDialog.Trigger>Open editable layer</LayerDialog.Trigger>
      <LayerDialog.Content closeLabel="Dismiss editable layer" container="#layer-portal-target"
        onEscapeKeydown={(event: KeyboardEvent) => { event.preventDefault(); vetoedDismissals++; }}>
        <LayerDialog.Title>Editable layer</LayerDialog.Title>
        <LayerDialog.Description>Escape keeps the draft open.</LayerDialog.Description>
        <LayerDialog.Body><output>{vetoedDismissals}</output></LayerDialog.Body>
      </LayerDialog.Content>
    </LayerDialog>
    <LayerDialog>
      <LayerDialog.Trigger>Open long profile</LayerDialog.Trigger>
      <LayerDialog.Content>
        <LayerDialog.Title>Long profile</LayerDialog.Title>
        <LayerDialog.Description>Scroll for more profile fields.</LayerDialog.Description>
        <LayerDialog.Body>
          <div data-case="long-profile-content" style="min-height:1100px">Profile history</div>
        </LayerDialog.Body>
      </LayerDialog.Content>
    </LayerDialog>
    <LayerDialog>
      <LayerDialog.Trigger>Open profile</LayerDialog.Trigger>
      <LayerDialog.Content size="base" closeLabel="Close profile">
        <LayerDialog.Title>Edit profile</LayerDialog.Title>
        <LayerDialog.Description>Update the profile details.</LayerDialog.Description>
        <LayerDialog.Body>
          <input type="text" aria-label="Profile name" />
          <LayerDialog.Alert>
            <LayerDialog.Trigger>Delete profile</LayerDialog.Trigger>
            <LayerDialog.Content>
              <LayerDialog.Title>Confirm deletion</LayerDialog.Title>
              <LayerDialog.Description>This cannot be undone.</LayerDialog.Description>
              <LayerDialog.Body>Removes the saved profile.</LayerDialog.Body>
              <LayerDialog.Actions dismissLabel="Keep profile">
                <LayerDialog.Action variant="destructive">Delete permanently</LayerDialog.Action>
              </LayerDialog.Actions>
            </LayerDialog.Content>
          </LayerDialog.Alert>
        </LayerDialog.Body>
      </LayerDialog.Content>
    </LayerDialog>
  </section>
  <section data-case="layer-nested-portals">
    {#each ['standard', 'custom'] as placement (placement)}
      <LayerDialog>
        <LayerDialog.Trigger>Open {placement} profile</LayerDialog.Trigger>
        <LayerDialog.Content>
          <LayerDialog.Title>{placement} profile</LayerDialog.Title>
          <LayerDialog.Description>Edit your saved profile.</LayerDialog.Description>
          <LayerDialog.Body>
            <input aria-label="Layer editable value" />
            <div id={'nested-target-' + placement}></div>
            <LayerDialog.Alert>
              <LayerDialog.Trigger>Open nested confirmation</LayerDialog.Trigger>
              <LayerDialog.Content container={placement === 'custom' ? '#nested-target-custom' : undefined}>
                <LayerDialog.Title>Nested confirmation</LayerDialog.Title>
                <LayerDialog.Description>Confirm the pending change.</LayerDialog.Description>
                <LayerDialog.Body>Review the pending change.</LayerDialog.Body>
                <LayerDialog.Actions dismissLabel="Cancel nested confirmation">
                  <LayerDialog.Action>Apply change</LayerDialog.Action>
                </LayerDialog.Actions>
              </LayerDialog.Content>
            </LayerDialog.Alert>
          </LayerDialog.Body>
        </LayerDialog.Content>
      </LayerDialog>
    {/each}
  </section>
  <section data-case="stock-layer-nested" bind:this={stockLayerBody}>
    {#each ['standard', 'custom'] as placement (placement)}
      <SDKDialog container={stockLayerBody}>
        <SDKDialogTrigger>Open {placement} stock layer</SDKDialogTrigger>
        <SDKDialogBackdrop />
        <SDKDialogContent initialFocus="content">
          <SDKDialogTitle>{placement} stock layer</SDKDialogTitle>
          <SDKDialogDescription>Stock layer description</SDKDialogDescription>
          <input aria-label="Stock editable value" />
          {#if placement === 'custom'}
            <div id="stock-nested-target" bind:this={stockLayerTarget}></div>
          {/if}
          <SDKAlertDialog container={placement === 'custom' ? stockLayerTarget : stockLayerBody}>
            <SDKDialogTrigger>Open stock confirmation</SDKDialogTrigger>
            <SDKDialogBackdrop />
            <SDKDialogContent initialFocus="content">
              <SDKDialogTitle>Stock confirmation</SDKDialogTitle>
              <SDKDialogDescription>Stock confirmation description</SDKDialogDescription>
              <SDKDialogClose>Cancel stock confirmation</SDKDialogClose>
              <button type="button">Confirm stock action</button>
            </SDKDialogContent>
          </SDKAlertDialog>
          <SDKDialogClose>Close stock layer</SDKDialogClose>
        </SDKDialogContent>
      </SDKDialog>
    {/each}
  </section>
  <section data-case="stock-toast">
    <button type="button" onclick={() => stockToasts('SDK notification')}>Notify with SDK</button>
    <SDKToastRegion toaster={stockToasts} aria-label="SDK notifications" />
  </section>
  <section data-case="toast">
    <Toasty toastManager={toasts}>
      <button type="button" onclick={() => toasts.add({
        id: 'deployment', title: 'Deployment saved', description: 'Changes were published',
        timeout: 0, variant: 'success', actions: [{ children: 'Undo', onClick: () => { undoCount++; } }],
      })}>Notify</button>
      <output>{undoCount}</output>
    </Toasty>
  </section>
  <section data-case="chart" style:width={chartNarrow ? '240px' : '360px'}>
    <Chart {echarts} height={180} isDarkMode={chartDark}
      options={{
        aria: { enabled: chartNamed, label: { description: 'Requests in London and Paris' } },
        grid: { left: 0, right: 0, top: 0, bottom: 0 },
        xAxis: { type: 'category', data: ['London', 'Paris'], show: false },
        yAxis: { type: 'value', max: 10, show: false },
        series: [{ type: 'bar', barWidth: 36, data: [chartRaised ? 8 : 3, 5] }],
        animationDuration: 0,
        animationDurationUpdate: 550,
        animationEasingUpdate: 'linear',
      }}
      onEvents={{ click: (point) => { lastChartPoint = point.name + ':' + point.value; } }} />
    <button type="button" onclick={() => { chartRaised = true; }}>Increase requests</button>
    <button type="button" onclick={() => { chartNarrow = true; }}>Narrow chart</button>
    <button type="button" onclick={() => { chartNamed = false; }}>Remove chart name</button>
    <button type="button" onclick={() => { chartDark = true; }}>Dark chart</button>
    <output>{lastChartPoint}</output>
  </section>
  <section data-case="menubar">
    <MenuBar class="h-9 w-fit" isActive={menuView} optionIds options={[
      { id: 'list', icon: List, tooltip: 'List view', onClick: () => { menuView = 'list'; } },
      { id: 'grid', icon: SquaresFour, tooltip: 'Grid view', onClick: () => { menuView = 'grid'; } },
    ]} />
    <button type="button">After views</button>
    <output>{menuView}</output>
  </section>
  <section data-case="stock-menubar">
    <SDKMenubar aria-label="Stock view menus">
      <SDKMenu>
        <SDKMenuTrigger>List view</SDKMenuTrigger>
        <SDKMenuContent><SDKMenuItem>List action</SDKMenuItem></SDKMenuContent>
      </SDKMenu>
      <SDKMenu>
        <SDKMenuTrigger>Grid view</SDKMenuTrigger>
        <SDKMenuContent><SDKMenuItem>Grid action</SDKMenuItem></SDKMenuContent>
      </SDKMenu>
    </SDKMenubar>
    <button type="button">After views</button>
  </section>
  <section data-case="native">
    <Text as="h2" variant="heading">Service status</Text>
    <Text as="p" size="sm" color="subtle">Current region</Text>
    <div data-native="badges">
      <Badge>Active</Badge>
      <Badge appearance="dot" variant="success">Healthy</Badge>
      <Badge variant="outline">External</Badge>
    </div>
    <div data-native="links">
      <Link href="#native-destination">Status details</Link>
      <Link href="#native-plain-destination" variant="plain">Plain details</Link>
    </div>
    <div data-native="logos">
      <CloudflareLogo style="width: 96px" />
      <CloudflareLogo variant="glyph" color="black" style="width: 32px" />
      <PoweredByCloudflare href="#powered-destination" />
    </div>
    <div id="native-destination">Details destination</div>
    <div id="native-plain-destination">Plain destination</div>
    <div id="powered-destination">Powered link destination</div>
    <div data-native="kumo-logos">
      <KumoLogo />
      <KumoLogo title="Kumo mark" wordmark={false} />
    </div>
  </section>
  <section data-case="collapsible" id="collapsible-details">
    <Collapsible.Root bind:open={disclosureOpen} onOpenChange={() => disclosureChanges++}
      onOpenChangeComplete={(next) => { disclosureComplete = next; }}>
      <Collapsible.DefaultTrigger>Details</Collapsible.DefaultTrigger>
      <Collapsible.DefaultPanel hiddenUntilFound><a href="#collapsible-details">More information</a></Collapsible.DefaultPanel>
    </Collapsible.Root>
    <Collapsible.Root disabled>
      <Collapsible.DefaultTrigger>Unavailable details</Collapsible.DefaultTrigger>
      <Collapsible.DefaultPanel hiddenUntilFound>Not available</Collapsible.DefaultPanel>
    </Collapsible.Root>
    <output>{disclosureOpen}:{disclosureChanges}:{disclosureComplete}</output>
    <button type="button" onclick={() => { disclosureOpen = !disclosureOpen; }}>Set disclosure</button>
  </section>
  <section data-case="layout">
    <div data-layout="banner">
      <Banner variant="alert" title="Maintenance" description="Scheduled window">
        {#snippet action()}<Banner.Action href="#warning-destination">View window</Banner.Action>{/snippet}
      </Banner>
    </div>
    <Breadcrumbs size="sm" aria-label="Workspace trail">
      <Breadcrumbs.Link href="#layout-home">Home</Breadcrumbs.Link>
      <Breadcrumbs.Separator />
      <Breadcrumbs.Link href="#layout-project">Projects</Breadcrumbs.Link>
      <Breadcrumbs.Separator />
      <Breadcrumbs.Current>Active project</Breadcrumbs.Current>
    </Breadcrumbs>
    <Breadcrumbs size="sm" aria-label="Items trail" items={[
      { label: 'Home', href: '#layout-home' },
      { label: 'Projects', href: '#layout-project' },
      { label: 'Active project' }
    ]} />
    <Grid variant="2up" gap="base" data-layout="grid">
      <GridItem>First tile</GridItem>
      <GridItem>Second tile</GridItem>
    </Grid>
    <LayerCard as="section" aria-label="Account details">
      <LayerCard.Primary>Main details</LayerCard.Primary>
      <LayerCard.Secondary>Secondary details</LayerCard.Secondary>
    </LayerCard>
    <Surface as="section" color="secondary" aria-label="Legacy details">Legacy content</Surface>
    <div data-layout="empty">
      <Empty size="sm" title="No regions" description="Add your first region" commandLine="region list" />
    </div>
    <Loader size="sm" aria-label="Loading regions" />
    <div id="warning-destination">Maintenance window</div>
    <div id="layout-home">Home destination</div>
    <div id="layout-project">Project destination</div>
  </section>
  <section data-case="tooltip" style="padding: 32px 120px">
    <button type="button">Before tooltip</button>
    <TooltipProvider>
      <Tooltip content="Save your changes" delay={180}>
        {#snippet trigger(props)}
          <button {...props} type="button">Save draft</button>
        {/snippet}
      </Tooltip>
      <Tooltip content="Unavailable explanation" disabled>Unavailable hint</Tooltip>
    </TooltipProvider>
    <button type="button">After tooltip</button>
    <TooltipProvider disabled>
      <Tooltip content="Provider-disabled explanation" delay={0}>
        {#snippet trigger(props)}
          <button {...props} type="button">Provider-disabled hint</button>
        {/snippet}
      </Tooltip>
      <SDKTooltip delay={0}>
        <SDKTooltipTrigger>Stock SDK hint</SDKTooltipTrigger>
        <SDKTooltipContent>SDK description</SDKTooltipContent>
      </SDKTooltip>
    </TooltipProvider>
  </section>
  <section data-case="tooltip-adapter" style:padding="76px 12px" style:display="flex" style:gap="14px">
    <TooltipAdapterProbe label="First provider" group={probeFirstProvider} />
    <TooltipAdapterProbe label="Same provider" group={probeFirstProvider} />
    <TooltipAdapterProbe label="Other provider" group={probeOtherProvider} disabled={probeTooltipDisabled} />
    <button type="button" onclick={() => { probeTooltipDisabled = !probeTooltipDisabled; }}>Toggle other hint</button>
  </section>
  <section data-case="tooltip-retained-transit" style:padding="76px 12px">
    <TooltipProvider>
      <Tooltip delay={300} sideOffset={36} content="Retained exit hint">Retained exit</Tooltip>
    </TooltipProvider>
  </section>
  <section data-case="tooltip-controller-exit" style:padding="76px 12px">
    <TooltipAdapterProbe label="Timer exit" group={{ warmUntil: 0 }} exit="timer" />
    <TooltipAdapterProbe label="Controller exit" group={{ warmUntil: 0 }} exit="none" />
  </section>
  <section data-case="tooltip-providers" style="padding: 80px 40px; display: flex; gap: 14px">
    <TooltipProvider>
      <Tooltip delay={300} content="First provider hint">First provider</Tooltip>
      <Tooltip delay={300} content="Same provider hint">Same provider</Tooltip>
    </TooltipProvider>
    <TooltipProvider>
      <Tooltip delay={300} disabled={tooltipDisabled} content="Other provider hint">Other provider</Tooltip>
    </TooltipProvider>
    <button type="button" onclick={() => { tooltipDisabled = !tooltipDisabled; }}>Toggle other hint</button>
  </section>
  <section data-case="sdk-tooltip-providers" style="padding: 80px 40px; display: flex; gap: 14px">
    <TooltipProvider>
      <SDKTooltip delay={300}>
        <SDKTooltipTrigger>First provider</SDKTooltipTrigger>
        <SDKTooltipContent class="sdk-tooltip-timing">First provider hint</SDKTooltipContent>
      </SDKTooltip>
      <SDKTooltip delay={300}>
        <SDKTooltipTrigger>Same provider</SDKTooltipTrigger>
        <SDKTooltipContent class="sdk-tooltip-timing">Same provider hint</SDKTooltipContent>
      </SDKTooltip>
    </TooltipProvider>
    <TooltipProvider>
      <SDKTooltip delay={300} disabled={sdkTooltipDisabled}>
        <SDKTooltipTrigger>Other provider</SDKTooltipTrigger>
        <SDKTooltipContent class="sdk-tooltip-timing">Other provider hint</SDKTooltipContent>
      </SDKTooltip>
    </TooltipProvider>
    <button type="button" onclick={() => { sdkTooltipDisabled = !sdkTooltipDisabled; }}>Toggle other hint</button>
  </section>
  <section data-case="button">
    <form onsubmit={event => {
      event.preventDefault();
      buttonSubmissions++;
      buttonIntent = 'intent:' + new FormData(event.currentTarget, event.submitter).get('intent');
    }}>
      <ButtonGroup aria-label="Record actions">
        <Button onclick={() => { buttonActions++; }}>Run action</Button>
        <Button disabled onclick={() => { buttonActions++; }}>Unavailable action</Button>
        <Button type="submit" name="intent" value="save">Submit record</Button>
      </ButtonGroup>
      <Button loading aria-label="Saving record">Saving record</Button>
      <LinkButton href="#record-destination">Record details</LinkButton>
      <LinkButton href="#record-destination" disabled>Unavailable details</LinkButton>
      <Button variant="outline">Outline action</Button>
      <Button title="Details help">Help action</Button>
      <output>{buttonActions};{buttonSubmissions};{buttonIntent}</output>
    </form>
    <div id="record-destination">Record destination</div>
  </section>
  <section data-case="table" style:width="320px">
    <Table aria-label="Regions" layout="fixed">
      <Table.Header variant="compact" sticky>
        <Table.Row>
          <Table.CheckHead checked={eastSelected && westSelected} indeterminate={eastSelected !== westSelected}
            onCheckedChange={checked => { eastSelected = checked; westSelected = checked; }} />
          <Table.Head scope="col">
            Region<Table.ResizeHandle onclick={() => { resizeActions += 1; }} />
          </Table.Head>
        </Table.Row>
      </Table.Header>
      <Table.Body>
        <Table.Row>
          <Table.CheckCell label="Select East" checked={eastSelected} onCheckedChange={checked => { eastSelected = checked; }} />
          <Table.Cell id="region-east"><a href="#region-east">East</a></Table.Cell>
        </Table.Row>
        <Table.Row>
          <Table.CheckCell label="Select West" checked={westSelected} onCheckedChange={checked => { westSelected = checked; }} />
          <Table.Cell>West</Table.Cell>
        </Table.Row>
        <Table.Row>
          <Table.CheckCell label="Select unavailable" disabled />
          <Table.Cell>Unavailable</Table.Cell>
        </Table.Row>
      </Table.Body>
      <Table.Footer><Table.Row><Table.Cell colspan={2}>Total 3</Table.Cell></Table.Row></Table.Footer>
    </Table>
    <output>{resizeActions}</output>
  </section>
  <form data-case="text-controls" style:width="320px">
    <Input id="text-title" label="Title" description="Public label" name="title"
      bind:value={textTitle} onValueChange={() => { textValueEvents += 1; }}
      oninput={() => { textInputEvents += 1; }} />
    <Textarea id="text-details" label="Details" description="Visible description" rows={3} name="details"
      bind:value={textDetails} defaultValue="Saved details"
      onValueChange={() => { textValueEvents += 1; }} oninput={() => { textInputEvents += 1; }} />
    <Field label="Reference" labelFor="text-reference" description="External reference" required={false}>
      <Input id="text-reference" name="reference" value="REG-1" defaultValue="REG-1" />
    </Field>
    <Input aria-label="Unavailable input" disabled name="disabled" value="Never submitted" />
    <output>{textTitle}|{textDetails}</output>
    <button type="reset">Reset controls</button>
  </form>
  <section data-case="text-extensions">
    <Input type="number" aria-label="Report count" bind:value={textCount} />
    <output data-count>{typeof textCount}:{textCount}</output>
    <output data-text-events>{textValueEvents}:{textInputEvents}</output>
  </section>
  <section data-case="pagination" style:width="440px">
    <Pagination bind:page={resultPage} perPage={10} totalCount={25} />
    <Pagination bind:page={unknownPage} hasNextPage={unknownPage === 1} labels={{ navigation: 'More results' }} />
    <output>{resultPage}:{unknownPage}</output>
  </section>
  <section data-case="stock-pagination">
    <button type="button">Before stock pages</button>
    <SDKPagination bind:page={stockPage} pageCount={3} aria-label="Stock pagination">
      <SDKPaginationPrevious aria-label="Previous stock page">Previous</SDKPaginationPrevious>
      <SDKPaginationNext aria-label="Next stock page">Next</SDKPaginationNext>
    </SDKPagination>
    <output>{stockPage}</output>
  </section>
  <section data-case="content" style:width="440px">
    <TableOfContents aria-label="Fixture contents">
      <TableOfContents.Title>In this guide</TableOfContents.Title>
      <TableOfContents.List>
        <TableOfContents.Item href="#content-intro" active={currentContents === 'introduction'}
          onclick={() => { currentContents = 'introduction'; }}>Introduction</TableOfContents.Item>
        <TableOfContents.Group label="Setup">
          <TableOfContents.Item href="#content-install" active={currentContents === 'install'}
            onclick={() => { currentContents = 'install'; }}>Installation</TableOfContents.Item>
        </TableOfContents.Group>
      </TableOfContents.List>
    </TableOfContents>
    <p id="content-intro">Start here</p>
    <p id="content-install">Install the tool</p>
    <section data-code="plain"><Code code={sampleCode} lang="ts" /></section>
    <section data-code="block"><CodeBlock code={sampleCode} lang="ts" /></section>
    <section data-code="highlight">
      <CodeHighlighted code={sampleCode} lang="typescript" showLineNumbers showCopyButton highlightLines={[2]} />
    </section>
  </section>
  <form data-case="input-group" style:width="360px">
    <InputGroup label="Hostname" description="Choose a subdomain">
      <InputGroup.Input name="path" bind:value={hostPath} />
      <InputGroup.Suffix>.example.test</InputGroup.Suffix>
    </InputGroup>
    <InputGroup aria-label="Actions" focusMode="individual">
      <InputGroup.Input aria-label="Query" name="query" disabled value="locked" />
      <InputGroup.Button aria-label="Refresh query" onclick={() => { queryActions += 1; }}>Refresh</InputGroup.Button>
    </InputGroup>
    <output>{hostPath}:{queryActions}</output>
    <button type="reset">Reset controls</button>
  </form>
  <form data-case="sensitive" style:width="320px">
    <SensitiveInput id="sensitive-fixture" label="Fixture token" aria-label="Fixture token" name="token"
      bind:value={fixtureToken} />
    <SensitiveInput label="Unavailable fixture" aria-label="Unavailable fixture" name="disabled"
      defaultValue="disabled fixture" disabled />
    <button type="button">After token</button>
    <button type="reset">Reset token</button>
    <output>{fixtureToken}</output>
  </form>
  <section data-case="stock-password">
    <SDKPassword defaultValue="stock fixture">
      <SDKPasswordControl aria-label="Stock password" />
      <SDKPasswordToggle>Show stock password</SDKPasswordToggle>
    </SDKPassword>
  </section>
  <section data-case="flow" style:width="240px">
    <div style:height="110px" style:display="flex">
      <Flow padding={{ x: 12, y: 12 }} onOverflowChange={value => { flowOverflow = value; }}>
        <Flow.Node id="flow-start"><button type="button" style:width="100px">Start node</button></Flow.Node>
        <Flow.Node id="flow-middle"><span style:display="block" style:width="100px">Middle node</span></Flow.Node>
        <Flow.Node id="flow-end"><span style:display="block" style:width="100px">End node</span></Flow.Node>
      </Flow>
    </div>
    <output>{String(flowOverflow.x)}:{String(flowOverflow.y)}</output>
  </section>
  <form data-case="tags" style:width="360px">
    <TagInput label="Regions" aria-label="Regions" description="Choose supported regions" name="region" required
      defaultValue={['east']} maxValues={3} validateValue={value => value !== 'bad'} />
    <button type="button">After regions</button>
    <TagInput label="Locked regions" aria-label="Locked regions" name="locked" defaultValue={['saved']} readOnly />
  </form>
  <section data-case="stock-tags">
    <SDKTokens>
      <SDKTokenEditor aria-label="Stock token editor" />
    </SDKTokens>
  </section>
  <section data-case="popover" style:padding="64px 80px" style:display="flex" style:gap="24px">
    <Popover title="Result details" description="Details about this result." side="bottom" align="start" sideOffset={12}>
      {#snippet trigger(props)}<button {...props}>Open details</button>{/snippet}
      <button type="button">First popover action</button>
      <button type="button">Last popover action</button>
    </Popover>
    <Popover title="Hover result" description="Move into this popup." side="bottom" align="start"
      sideOffset={12} openOnHover delay={300}>
      {#snippet trigger(props)}<button {...props}>Hover details</button>{/snippet}
    </Popover>
    <button type="button" onclick={() => { outsideAction++; }}>Outside popover</button>
    <output hidden>{outsideAction}</output>
  </section>
  <section data-case="popover-compound-parts">
    <Popover>
      {#snippet trigger(props)}<button {...props}>Open compound details</button>{/snippet}
      <Popover.Title>Compound details</Popover.Title>
      <Popover.Description>Choose how to close these details.</Popover.Description>
      <Popover.Close onclick={(event: MouseEvent) => event.preventDefault()}>Keep details open</Popover.Close>
      <Popover.Close>Close details</Popover.Close>
      <Popover.Close>
        {#snippet child({ props })}<button {...props} data-custom-close="">Close with custom content</button>{/snippet}
      </Popover.Close>
    </Popover>
  </section>
  <section data-case="stock-popover">
    <SDKPopover>
      <SDKPopoverTrigger>Stock popover trigger</SDKPopoverTrigger>
      <SDKPopoverContent finalFocus="trigger">
        <SDKPopoverTitle>Stock popover details</SDKPopoverTitle>
        <button type="button">Stock popover action</button>
      </SDKPopoverContent>
    </SDKPopover>
    <button type="button">Outside stock popover</button>
  </section>
  <section data-case="sidebar" style:height="180px">
    <Sidebar.Provider contained collapsible="icon" animationDuration={200} bind:open={sidebarFixtureOpen}>
      <Sidebar aria-label="Fixture navigation">
        <Sidebar.Content>
          <Sidebar.Menu>
            <Sidebar.MenuButton active href="#sidebar-target" aria-label="Sidebar home">Sidebar home</Sidebar.MenuButton>
          </Sidebar.Menu>
        </Sidebar.Content>
      </Sidebar>
      <div>
        <Sidebar.Trigger />
        <span id="sidebar-target">Sidebar destination</span>
        <output>{sidebarFixtureOpen}</output>
      </div>
    </Sidebar.Provider>
  </section>
  <form data-case="select" style:width="360px">
    <Select aria-label="Deployment region" name="region" items={selectRegions} bind:value={selectedRegion} />
    <output>{String(selectedRegion)}</output>
    <button type="reset">Reset controls</button>
  </form>
  <form data-case="select-multiple" style:width="360px">
    <Select multiple required aria-label="Enabled regions" name="regions" items={selectRegions} bind:value={enabledRegions} />
  </form>
  <div data-select-custom-portal bind:this={customRegionPortal}></div>
  <div data-select-custom-anchor bind:this={customRegionAnchor} style="margin-left: 32px; width: 220px; height: 12px"></div>
  <form data-case="select-custom-trigger" style:width="360px">
    <Select aria-label="Custom deployment region" name="region" items={selectRegions}
      bind:value={customRegion} container={customRegionPortal} customAnchor={customRegionAnchor}>
      {#snippet trigger({ props, value })}
        <button {...props} data-custom-region="">{value}</button>
      {/snippet}
    </Select>
    <output>{String(customRegion)}</output>
    <button type="reset">Reset controls</button>
  </form>
  <form data-case="select-virtual-anchor" style:width="360px">
    <Select aria-label="Virtual deployment region" name="region" items={selectRegions} defaultValue="east"
      customAnchor={customRegionAnchor ? {
        getBoundingClientRect: () => {
          const bounds = customRegionAnchor?.getBoundingClientRect();
          return bounds ? new DOMRect(bounds.x + 48, bounds.y, bounds.width, bounds.height) : new DOMRect();
        }
      } : undefined}
      container={customRegionPortal} />
  </form>
  <form data-case="select-selector" style:width="360px">
    <Select aria-label="Selector deployment region" name="region" items={selectRegions} defaultValue="east"
      customAnchor="#selector-region-anchor" container={selectorRegionTarget} />
    <button type="button" onclick={() => { selectorRegionTarget = '#selector-region-second'; }}>Move selector portal</button>
    <button type="reset">Reset controls</button>
  </form>
  <div id="selector-region-anchor" style="margin-left: 76px; width: 180px; height: 12px"></div>
  <div id="selector-region-first"></div>
  <div id="selector-region-second"></div>
  <form data-case="select-collision">
    <Select aria-label="Flipping deployment region" name="region" items={selectRegions} bind:value={collisionRegion} loop
      align="end" avoidCollisions={true} collisionPadding={{ top: 24, right: 24, bottom: 24, left: 24 }} />
    <Select aria-label="Fixed side deployment region" items={selectRegions} defaultValue="east"
      avoidCollisions={false} />
    <output class="sr-only">{String(collisionRegion)}</output>
    <button type="reset">Reset placement</button>
  </form>
  <section data-case="select-controlled-open" style:width="360px">
    <Select aria-label="Controlled deployment region" items={selectRegions} defaultValue="east"
      open={controlledSelectOpen}
      onOpenChange={(next) => { controlledSelectOpen = next; selectOpenChanges = [...selectOpenChanges, next]; }}
      onOpenChangeComplete={(next) => { selectOpenCompletions = [...selectOpenCompletions, next]; }} />
    <button type="button" onclick={() => { controlledSelectOpen = !controlledSelectOpen; }}>Toggle controlled list</button>
    <output data-select-open>{controlledSelectOpen}</output>
    <output data-select-change>{selectOpenChanges.join(',')}</output>
    <output data-select-complete>{selectOpenCompletions.join(',')}</output>
  </section>
  <section data-case="select-open-events" style:width="360px">
    <Select aria-label="Deployment region with events" items={selectRegions} defaultValue="east"
      onOpenChange={(next) => { selectChanges = [...selectChanges, next]; }}
      onOpenChangeComplete={(next) => { selectCompletions = [...selectCompletions, next]; }} />
    <output data-select-change>{selectChanges.join(',')}</output>
    <output data-select-complete>{selectCompletions.join(',')}</output>
  </section>
  <form data-case="select-stock">
    <SDKSelect bind:value={stockRegion} name="region">
      <SDKSelectTrigger aria-label="Stock deployment region">{stockRegion}</SDKSelectTrigger>
      <SDKSelectContent>
        <SDKSelectItem value="east" label="East">East</SDKSelectItem>
        <SDKSelectItem value="blocked" label="Blocked region" disabled>Blocked region</SDKSelectItem>
        <SDKSelectItem value="middle" label="Middle">Middle</SDKSelectItem>
        <SDKSelectItem value="west" label="West">West</SDKSelectItem>
      </SDKSelectContent>
    </SDKSelect>
    <output>{stockRegion}</output>
    <button type="reset">Reset controls</button>
  </form>
  <section data-case="toolbar">
    <Toolbar aria-label="Result tools">
      <Toolbar.Button onclick={() => { toolbarActions += 1; }}>Run search</Toolbar.Button>
      <Toolbar.Button disabled>Unavailable action</Toolbar.Button>
      <Toolbar.Input aria-label="Search terms" value="abc" />
      <Toolbar.Link href="#toolbar-target">Result help</Toolbar.Link>
    </Toolbar>
    <button type="button">After result toolbar</button>
    <span id="toolbar-target">Result help destination</span>
    <output>{toolbarActions}</output>
  </section>
  <section data-case="stock-toolbar">
    <SDKToolbar aria-label="Stock toolbar">
      <SDKToolbarButton>First stock tool</SDKToolbarButton>
      <SDKToolbarButton>Second stock tool</SDKToolbarButton>
    </SDKToolbar>
    <button type="button">After stock toolbar</button>
  </section>
  <div id="fixture-dialog-portal"></div>
  <div data-dialog="normal">
    <Dialog title="Edit fixture" description="Use the available actions." bind:open={dialogOpen}
      onOpenChange={(open) => { dialogChanges.push(`${open}:${dialogOpen}`); }}
      onOpenChangeComplete={(open) => { dialogComplete.push(open); }}>
      {#snippet trigger(props)}<button {...props}>Edit fixture</button>{/snippet}
      <button type="button" onclick={() => { dialogOpen = false; }}>Cancel action</button>
      <button type="button">Continue action</button>
    </Dialog>
    <output>{dialogChanges.join(",")}|{dialogComplete.join(",")}</output>
  </div>
  <div data-dialog="protected">
    <Dialog title="Protected fixture" description="Use the available actions."
      bind:open={protectedOpen} disablePointerDismissal container="#fixture-dialog-portal">
      {#snippet trigger(props)}<Button {...props}>Protected fixture</Button>{/snippet}
      <button type="button" onclick={() => { protectedOpen = false; }}>Cancel action</button>
      <button type="button">Continue action</button>
    </Dialog>
  </div>
  <div data-dialog="alert">
    <Dialog title="Confirm removal" description="Use the available actions." role="alertdialog" bind:open={alertOpen}>
      {#snippet trigger(props)}<button {...props}>Confirm removal</button>{/snippet}
      <button type="button" onclick={() => { alertOpen = false; }}>Cancel action</button>
      <button type="button">Continue action</button>
    </Dialog>
  </div>
  <form data-case="copy" style:width="320px">
    <div data-copy="masked">
      <ClipboardText size="base" text="Visible fixture" textToCopy="Copied fixture" masked
        tooltip={{ text: 'Write fixture', copiedText: 'Fixture written' }} />
    </div>
    <div data-copy="inline">
      <InlineCopyText value="Inline fixture value">Inline fixture display</InlineCopyText>
    </div>
  </form>
  <section data-case="label">
    <form>
      <Label for="parity-account" showOptional optionalLabel="(optional)">Account name</Label>
      <input id="parity-account" name="account" />
      <label for="parity-team"><Label asContent>Team name</Label></label>
      <input id="parity-team" name="team" />
    </form>
  </section>
  <section data-case="slider">
    <form data-slider="single">
      <Slider label="Volume" name="volume" bind:value={sliderValue} step={sliderProbeStep} class="parity-slider" />
      <output>{sliderValue}</output>
      <button type="reset">Reset controls</button>
    </form>
    <form data-slider="range">
      <Slider label="Price" name="price" bind:value={sliderRange} step={5}
        getAriaLabel={(index) => index === 0 ? 'Minimum price' : 'Maximum price'}
        format={{ style: 'currency', currency: 'USD' }} locale="en-US" size="sm" class="parity-slider" />
      <output>{sliderRange.join(',')}</output>
      <button type="reset">Reset controls</button>
    </form>
    <section data-slider="stock-scalar" style:width="440px">
      <SDKSlider bind:value={sdkSliderSingle} step={sliderProbeStep}>
        <SDKSliderControl style="height: 26px">
          <SDKSliderTrack style="height: 100%">
            <SDKSliderThumb aria-label="Stock volume" style="width: 16px; height: 26px" />
          </SDKSliderTrack>
        </SDKSliderControl>
      </SDKSlider>
      <output>{sdkSliderSingle}</output>
    </section>
    <button type="button" onclick={() => { sliderProbeStep = 0.3; }}>Change scalar step</button>
    <SliderAdapterProbe />
    <SliderAdapterProbe pointerCrossing />
    <form data-slider="stock">
      <SDKSlider name="price" bind:value={sdkSliderRange} step={5}>
        <SDKSliderControl style="height: 24px">
          <SDKSliderTrack style="height: 100%">
            <SDKSliderThumb index={0} aria-label="Minimum price" style="width: 16px; height: 24px" />
            <SDKSliderThumb index={1} aria-label="Maximum price" style="width: 16px; height: 24px" />
          </SDKSliderTrack>
        </SDKSliderControl>
      </SDKSlider>
      <output>{String(sdkSliderRange)}</output>
    </form>
  </section>
  <section data-case="meter">
    <Meter label="Storage" min={10} max={110} value={reading} indicatorClassName="parity-meter-indicator" />
    <Meter label="Requests" value={75} customValue="750 / 1,000" />
    <Meter label="Quiet" value={150} showValue={false} />
    <button type="button" onclick={() => { reading = 90; }}>Update storage</button>
  </section>
  <section data-case="checkbox">
    <form onsubmit={(event) => { event.preventDefault(); submitted = true; }} data-submitted={submitted ? 'true' : undefined}>
      <Checkbox label="Updates" bind:checked={choice} name="updates" value="yes" />
      <Checkbox label="Partial" indeterminate />
      <Checkbox label="Unavailable option" disabled />
      <Checkbox.Group legend="Delivery options" appearance="card" bind:value={group}>
        <Checkbox.Item label="Email delivery" value="email" name="delivery" />
        <Checkbox.Item label="SMS delivery" value="sms" name="delivery" />
            <Checkbox.Item label="Mixed delivery" value="mixed" name="delivery" indeterminate />
      </Checkbox.Group>
      <button type="submit">Submit</button>
      <output>{String(choice)}:{group.join(',')}</output>
      <button type="reset">Reset controls</button>
    </form>
  </section>
  <section data-case="checkbox-contract">
    <form>
      <Checkbox.Group legend="Required delivery" required name="group-wire" bind:value={formValues}>
        <Checkbox.Item label="Checked mixed delivery" value="checked-mixed" name="override-wire"
          bind:checked={mixedChecked} bind:indeterminate={mixedIndeterminate}
          onIndeterminateChange={() => { mixedChanges++; }} />
        <Checkbox.Item label="Second delivery" value="second" />
        <Checkbox.Item label="Disabled delivery" value="disabled" disabled />
      </Checkbox.Group>
      <output>{formValues.join(',')}:{mixedChecked}:{mixedIndeterminate}:{mixedChanges}</output>
      <button type="button" onclick={() => { formValues = ['second']; }}>Set delivery</button>
      <button type="reset">Reset controls</button>
    </form>
  </section>
  {#each radioCases as item, i (item.key)}
    <form data-radio={item.key} dir={item.direction}>
      <Radio.Group legend="Page size" name="size" orientation={item.orientation}
        appearance={item.appearance} bind:value={radioValues[i]}>
        <Radio.Item label="Ten" value={10} />
        <Radio.Item label="Twenty" value={20} disabled />
        <Radio.Item label="Fifty" value={50} />
        <Radio.Item label="Ninety" value={90} />
      </Radio.Group>
      <output>{typeof radioValues[i]}:{radioValues[i]}</output>
      <button type="reset">Reset controls</button>
    </form>
  {/each}
  <section data-case="switch">
    <Switch aria-label="Notifications" bind:checked />
    <Switch aria-label="Unavailable" disabled />
    <Switch aria-label="Saving" transitioning checked />
    <Switch aria-label="Toggle flavor" role="button" />
    <Switch.Group legend="Channels">
      <Switch.Item label="Email" checked />
      <Switch.Item label="SMS" />
    </Switch.Group>
  </section>
  <section data-case="manual" style="margin-top: 20px">
    <Tabs tabs={items} selectedValue="one" variant="segmented" indicatorClassName="parity-indicator" />
  </section>
  <section data-case="automatic" style="margin-top: 20px">
    <Tabs tabs={items} selectedValue="one" variant="underline" activateOnFocus indicatorClassName="parity-indicator" />
  </section>
  {#snippet panel()}Settings panel{/snippet}
  <section data-case="svelte-extensions" dir="rtl" style="margin-top: 20px">
    <Tabs tabs={[
      { value: "one", label: "Overview" },
      { value: "two", label: "Unavailable", disabled: true },
      { value: "three", label: "Longer settings", content: panel }
    ]} selectedValue="one" activateOnFocus />
  </section>
</main>
