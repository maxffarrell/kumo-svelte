import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ListIcon, SquaresFourIcon } from '@phosphor-icons/react';
import { MenuBar } from '@cloudflare/kumo/components/menubar';
import * as echarts from 'echarts/core';
import { BarChart } from 'echarts/charts';
import { AriaComponent, GridComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import { Chart } from '@cloudflare/kumo/components/chart';
import { Toasty, createKumoToastManager } from '@cloudflare/kumo/components/toast';
import { LayerDialog } from '@cloudflare/kumo/components/layer-dialog';
import { DatePicker } from '@cloudflare/kumo/components/date-picker';
import { DateRangePicker } from '@cloudflare/kumo/components/date-range-picker';
import { DropdownMenu } from '@cloudflare/kumo/components/dropdown';
import { Autocomplete } from '@cloudflare/kumo/components/autocomplete';
import { Combobox } from '@cloudflare/kumo/components/combobox';
import { CommandPalette } from '@cloudflare/kumo/components/command-palette';
import { Select } from '@cloudflare/kumo/components/select';
import { Sidebar } from '@cloudflare/kumo/components/sidebar';
import { Popover } from '@cloudflare/kumo/components/popover';
import { TagInput } from '@cloudflare/kumo/components/tag-input';
import { Toolbar } from '@cloudflare/kumo/components/toolbar';
import { Dialog } from '@cloudflare/kumo/components/dialog';
import { Flow } from '@cloudflare/kumo/components/flow';
import { SensitiveInput } from '@cloudflare/kumo/components/sensitive-input';
import { TableOfContents } from '@cloudflare/kumo/components/table-of-contents';
import { Code, CodeBlock } from '@cloudflare/kumo/components/code';
import { CodeHighlighted, ShikiProvider } from '@cloudflare/kumo/code';
import { Pagination } from '@cloudflare/kumo/components/pagination';
import { Field } from '@cloudflare/kumo/components/field';
import { Input, InputGroup, Textarea } from '@cloudflare/kumo/components/input';
import { Table } from '@cloudflare/kumo/components/table';
import { ClipboardText } from '@cloudflare/kumo/components/clipboard-text';
import { InlineCopyText } from '@cloudflare/kumo/components/inline-copy-text';
import { Banner } from '@cloudflare/kumo/components/banner';
import { Breadcrumbs } from '@cloudflare/kumo/components/breadcrumbs';
import { Empty } from '@cloudflare/kumo/components/empty';
import { Grid, GridItem } from '@cloudflare/kumo/components/grid';
import { LayerCard } from '@cloudflare/kumo/components/layer-card';
import { Loader } from '@cloudflare/kumo/components/loader';
import { Surface } from '@cloudflare/kumo/components/surface';
import { Button, LinkButton } from '@cloudflare/kumo/components/button';
import { ButtonGroup } from '@cloudflare/kumo/components/button-group';
import { Badge } from '@cloudflare/kumo/components/badge';
import { CloudflareLogo, PoweredByCloudflare } from '@cloudflare/kumo/components/cloudflare-logo';
import { Link } from '@cloudflare/kumo/components/link';
import { Text } from '@cloudflare/kumo/components/text';
import { Tooltip, TooltipProvider } from '@cloudflare/kumo/components/tooltip';
import { Collapsible } from '@cloudflare/kumo/components/collapsible';
import { Checkbox } from '@cloudflare/kumo/components/checkbox';
import { Radio } from '@cloudflare/kumo/components/radio';
import { Label } from '@cloudflare/kumo/components/label';
import { Slider } from '@cloudflare/kumo/components/slider';
import { Meter } from '@cloudflare/kumo/components/meter';
import { Switch } from '@cloudflare/kumo/components/switch';
import { Tabs } from '@cloudflare/kumo/components/tabs';
import '@cloudflare/kumo/styles/standalone';

echarts.use([BarChart, AriaComponent, GridComponent, CanvasRenderer]);

const items = [
  { value: 'one', label: 'Overview' },
  { value: 'two', label: 'Activity' },
  { value: 'three', label: 'Longer settings' }
];

const sampleCode = 'const count = 2;\nconsole.log(count);';

const selectRegions = {
  east: 'East',
  blocked: { label: 'Blocked region', disabled: true },
  middle: 'Middle',
  west: 'West',
};

const fruitOptions = ['Apple', 'Apricot', 'Banana', 'Blueberry'];

function QueryFixture() {
  const [suggestion, setSuggestion] = useState('');
  const [choice, setChoice] = useState(null);
  return (<>
    <section data-case="autocomplete" style={{ width: 320 }}>
      <Autocomplete label="Project search" description="Search terms" items={fruitOptions}
        value={suggestion} onValueChange={setSuggestion}>
        <Autocomplete.InputGroup placeholder="Type a project" />
        <Autocomplete.Content>
          <Autocomplete.List>{item => <Autocomplete.Item value={item}>{item}</Autocomplete.Item>}</Autocomplete.List>
        </Autocomplete.Content>
      </Autocomplete>
      <output>{suggestion}</output>
    </section>
    <section data-case="combobox" style={{ width: 320 }}>
      <Combobox label="Team selection" description="Choose a team" items={fruitOptions} value={choice} onValueChange={setChoice}>
        <Combobox.TriggerInput placeholder="Find a team" />
        <Combobox.Content>
          <Combobox.List>{item => <Combobox.Item value={item}>{item}</Combobox.Item>}</Combobox.List>
          <Combobox.Empty>No matching teams</Combobox.Empty>
        </Combobox.Content>
      </Combobox>
      <output>{choice ?? ''}</output>
    </section>
  </>);
}

const commandOptions = ['Open settings', 'Open reports', 'Disabled command'];

function CommandFixture() {
  const [open, setOpen] = useState(false);
  const [selection, setSelection] = useState('');
  const [query, setQuery] = useState('');
  return (
    <section data-case="command-palette">
      <button type="button" onClick={() => setOpen(true)}>Open project commands</button>
      <CommandPalette.Root open={open} onOpenChange={setOpen} items={commandOptions} value={query} onValueChange={setQuery}
        filter={(item, text) => item.toLowerCase().includes(text.toLowerCase())}
        getSelectableItems={items => items.filter(item => item.toLowerCase().includes(query.toLowerCase()))}
        onSelect={(item, details) => setSelection(item + ':' + details.newTab)}>
        <CommandPalette.Input placeholder="Search project commands" />
        <CommandPalette.List>
          <CommandPalette.Results>{item => (
            <CommandPalette.Item value={item} disabled={item === 'Disabled command'}
              onClick={event => setSelection(item + ':' + (event.metaKey || event.ctrlKey))}>{item}</CommandPalette.Item>
          )}</CommandPalette.Results>
          <CommandPalette.Empty>No results found.</CommandPalette.Empty>
        </CommandPalette.List>
      </CommandPalette.Root>
      <output>{selection}</output>
    </section>
  );
}

function CompoundCommandFixture() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [selection, setSelection] = useState('');
  const items = ['Deploy alpha', 'Deploy beta', 'Disabled deployment'].filter(item =>
    item.toLowerCase().includes(query.toLowerCase()));
  return (
    <section data-case="palette-compound">
      <button type="button" onClick={() => setOpen(true)}>Open compound commands</button>
      <span id="compound-palette-help">Filter deployment commands.</span>
      <CommandPalette.Root open={open} onOpenChange={setOpen} value={query} onValueChange={setQuery}
        items={items} filter={() => true} getSelectableItems={matching => matching}
        onSelect={setSelection}>
        <CommandPalette.Input aria-label="Search deployment commands" placeholder="Filter deployments"
          aria-describedby="compound-palette-help" />
        <CommandPalette.List>
          <CommandPalette.Results>{item => (
            <CommandPalette.Item value={item} disabled={item === 'Disabled deployment'}
              onClick={() => setSelection(item)}>{item}</CommandPalette.Item>
          )}</CommandPalette.Results>
          <CommandPalette.Empty>No matching deployments.</CommandPalette.Empty>
        </CommandPalette.List>
      </CommandPalette.Root>
      <output data-query>{query}</output>
      <output data-picked>{selection}</output>
    </section>
  );
}

function DropdownFixture() {
  const [bookmarks, setBookmarks] = useState(false);
  const [action, setAction] = useState('');
  return (
    <section data-case="dropdown">
      <DropdownMenu>
        <DropdownMenu.Trigger>Record actions</DropdownMenu.Trigger>
        <DropdownMenu.Content>
          <DropdownMenu.Item onClick={() => setAction('edit')}>Edit record</DropdownMenu.Item>
          <DropdownMenu.Item disabled>Unavailable record action</DropdownMenu.Item>
          <DropdownMenu.CheckboxItem closeOnClick={false} checked={bookmarks} onCheckedChange={setBookmarks}>Show bookmarks</DropdownMenu.CheckboxItem>
          <DropdownMenu.Sub>
            <DropdownMenu.SubTrigger>More record actions</DropdownMenu.SubTrigger>
            <DropdownMenu.SubContent>
              <DropdownMenu.Item onClick={() => setAction('archive')}>Archive record</DropdownMenu.Item>
            </DropdownMenu.SubContent>
          </DropdownMenu.Sub>
          <DropdownMenu.LinkItem href="#dropdown-target">Record guide</DropdownMenu.LinkItem>
        </DropdownMenu.Content>
      </DropdownMenu>
      <button type="button">After record actions</button>
      <output>{action}:{String(bookmarks)}</output>
      <div id="dropdown-target">Record guide destination</div>
    </section>
  );
}

function Port220Fixture() {
  const [actions, setActions] = useState(0);
  const [menuOffset, setMenuOffset] = useState(19);
  const [menuAlign, setMenuAlign] = useState('end');
  const [alignOffset, setAlignOffset] = useState(11);
  const [teams, setTeams] = useState(['Apple']);
  const [active, setActive] = useState(false);
  const [fieldError, setFieldError] = useState(false);
  return <section data-case="port-220" style={{ paddingLeft: 160, width: 520 }}>
    <DropdownMenu>
      <DropdownMenu.Trigger>Standalone alignment</DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Positioner>
          <DropdownMenu.Popup><DropdownMenu.Item>Standalone menu item</DropdownMenu.Item></DropdownMenu.Popup>
        </DropdownMenu.Positioner>
      </DropdownMenu.Portal>
    </DropdownMenu>
    <DropdownMenu modal>
      <DropdownMenu.Trigger>Trapped alignment</DropdownMenu.Trigger>
      <DropdownMenu.Content><DropdownMenu.Item>Trapped menu item</DropdownMenu.Item></DropdownMenu.Content>
    </DropdownMenu>
    <DropdownMenu modal>
      <DropdownMenu.Trigger>Numeric offset alignment</DropdownMenu.Trigger>
      <DropdownMenu.Content sideOffset={menuOffset} align={menuAlign} alignOffset={alignOffset}><DropdownMenu.Item>Numeric offset menu item</DropdownMenu.Item></DropdownMenu.Content>
    </DropdownMenu>
    <button type="button" data-set-menu-offset="" onClick={() => setMenuOffset(0)}>Move menu</button>
    <button type="button" data-set-menu-callback="" onClick={() => setMenuOffset(() => ({ side }) => side === 'top' ? 13 : 7)}>Set offset callback</button>
    <button type="button" data-center-menu="" onClick={() => setMenuAlign('center')}>Center menu</button>
    <button type="button" data-start-menu="" onClick={() => {
      setMenuAlign('start');
      setAlignOffset(() => ({ align }) => align === 'start' ? 13 : 11);
    }}>Start menu</button>
    <div data-port-button="">
      <Button disabled title="Team policy" onClick={() => setActions(count => count + 1)}>Unavailable save</Button>
      <LinkButton disabled title="External policy" href="#port-target">Unavailable link</LinkButton>
      <output>{actions}</output>
      <span id="port-target">Policy destination</span>
    </div>
    <div data-port-combobox="">
      <Combobox multiple items={fruitOptions} value={teams} onValueChange={setTeams}>
        <Combobox.TriggerMultipleWithInput aria-label="Filter pinned teams" placeholder="Find a pinned team"
          renderItem={item => <Combobox.Chip key={item} value={item}>{item}</Combobox.Chip>} />
        <Combobox.Content>
          <Combobox.List>{item => <Combobox.Item value={item}>{item}</Combobox.Item>}</Combobox.List>
        </Combobox.Content>
      </Combobox>
      <output>{teams.join(',')}</output>
    </div>
    <div data-port-field="">
      <Field controlFirst label="Send updates" description="Updates go to your account inbox."
        error={fieldError ? { message: 'Choose whether to send updates.', match: true } : undefined}>
        <Switch checked={active} onCheckedChange={setActive} />
      </Field>
      <button type="button" onClick={() => setFieldError(value => !value)}>Toggle field error</button>
    </div>
    <Dialog.Root>
      <Dialog.Trigger>Open wrapping dialog</Dialog.Trigger>
      <Dialog>
        <Dialog.Title>Review the selected deployment and confirm the long running update</Dialog.Title>
        <Dialog.Description>Check the project before proceeding.</Dialog.Description>
      </Dialog>
    </Dialog.Root>
  </section>;
}

function DateFixture() {
  const [month, setMonth] = useState(new Date(2025, 7, 1));
  const [date, setDate] = useState(new Date(2025, 7, 12));
  const [multipleDates, setMultipleDates] = useState([]);
  const [limitedRange, setLimitedRange] = useState(undefined);
  const [start, setStart] = useState(null);
  const [end, setEnd] = useState(null);
  return (<>
    <section data-case="date-picker">
      <DatePicker mode="single" month={month}
        onMonthChange={setMonth} selected={date} onChange={setDate} disabled={new Date(2025, 7, 13)} />
      <output>{date?.getDate() ?? ''}</output>
    </section>
    <section data-case="date-picker-multiple">
      <DatePicker mode="multiple" month={new Date(2026, 1, 1)} numberOfMonths={2}
        fixedWeeks={false} hidden={new Date(2026, 1, 28)}
        selected={multipleDates} onChange={setMultipleDates} required max={2} />
      <output>{multipleDates.map(date => date.getDate()).join(':')}</output>
    </section>
    <section data-case="date-picker-limited-range">
      <DatePicker mode="range" month={new Date(2025, 7, 1)} selected={limitedRange}
        onChange={setLimitedRange} disabled={new Date(2025, 7, 13)} excludeDisabled min={2} max={4} />
      <output>{limitedRange?.from?.getDate() ?? ''}:{limitedRange?.to?.getDate() ?? ''}</output>
    </section>
    <section data-case="date-range">
      <DateRangePicker onStartDateChange={setStart} onEndDateChange={setEnd} />
      <output>{start?.getDate() ?? ''}:{end?.getDate() ?? ''}</output>
    </section>
  </>);
}

function LayerFixture() {
  const [protectedOpen, setProtectedOpen] = useState(false);
  const [customTarget, setCustomTarget] = useState(null);
  return (
    <section data-case="layer-dialog">
      <LayerDialog open={protectedOpen} onOpenChange={setProtectedOpen} dismissDisabled>
        <LayerDialog.Trigger>Open protected layer</LayerDialog.Trigger>
        <LayerDialog.Content closeLabel="Dismiss protected layer">
          <LayerDialog.Title>Protected layer</LayerDialog.Title>
          <LayerDialog.Description>Work is in progress.</LayerDialog.Description>
          <LayerDialog.Body>
            <button type="button" onClick={() => setProtectedOpen(false)}>Finish work</button>
          </LayerDialog.Body>
        </LayerDialog.Content>
      </LayerDialog>
      <LayerDialog>
        <LayerDialog.Trigger>Open long profile</LayerDialog.Trigger>
        <LayerDialog.Content>
          <LayerDialog.Title>Long profile</LayerDialog.Title>
          <LayerDialog.Description>Scroll for more profile fields.</LayerDialog.Description>
          <LayerDialog.Body>
            <div data-case="long-profile-content" style={{ minHeight: 1100 }}>Profile history</div>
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
      {['standard', 'custom'].map(placement => (
        <LayerDialog key={placement}>
          <LayerDialog.Trigger>Open {placement} profile</LayerDialog.Trigger>
          <LayerDialog.Content>
            <LayerDialog.Title>{placement} profile</LayerDialog.Title>
            <LayerDialog.Description>Edit your saved profile.</LayerDialog.Description>
            <LayerDialog.Body>
              <input aria-label="Layer editable value" />
              <div id={'nested-target-' + placement} ref={placement === 'custom' ? setCustomTarget : undefined} />
              <LayerDialog.Alert>
                <LayerDialog.Trigger>Open nested confirmation</LayerDialog.Trigger>
                <LayerDialog.Content container={placement === 'custom' ? (customTarget ?? undefined) : undefined}>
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
      ))}
    </section>
  );
}

function ToastFixture() {
  const [manager] = useState(() => createKumoToastManager());
  const [undo, setUndo] = useState(0);
  return (
    <section data-case="toast">
      <Toasty toastManager={manager}>
        <button type="button" onClick={() => manager.add({
          id: 'deployment', title: 'Deployment saved', description: 'Changes were published',
          timeout: 0, variant: 'success', actions: [{ children: 'Undo', onClick: () => setUndo(count => count + 1) }],
        })}>Notify</button>
        <output>{undo}</output>
      </Toasty>
    </section>
  );
}

function ChartFixture() {
  const [raised, setRaised] = useState(false);
  const [narrow, setNarrow] = useState(false);
  const [named, setNamed] = useState(true);
  const [dark, setDark] = useState(false);
  const [lastPoint, setLastPoint] = useState('');
  return (
    <section data-case="chart" style={{ width: narrow ? 240 : 360 }}>
      <Chart echarts={echarts} height={180} isDarkMode={dark}
        options={{
          aria: { enabled: named, label: { description: 'Requests in London and Paris' } },
          grid: { left: 0, right: 0, top: 0, bottom: 0 },
          xAxis: { type: 'category', data: ['London', 'Paris'], show: false },
          yAxis: { type: 'value', max: 10, show: false },
          series: [{ type: 'bar', barWidth: 36, data: [raised ? 8 : 3, 5] }],
          animationDuration: 0,
          animationDurationUpdate: 550,
          animationEasingUpdate: 'linear',
        }}
        onEvents={{ click: (point) => setLastPoint(point.name + ':' + point.value) }} />
      <button type="button" onClick={() => setRaised(true)}>Increase requests</button>
      <button type="button" onClick={() => setNarrow(true)}>Narrow chart</button>
      <button type="button" onClick={() => setNamed(false)}>Remove chart name</button>
      <button type="button" onClick={() => setDark(true)}>Dark chart</button>
      <output>{lastPoint}</output>
    </section>
  );
}

function MenuBarFixture() {
  const [view, setView] = useState('list');
  return (
    <section data-case="menubar">
      <MenuBar className="h-9 w-fit" isActive={view} optionIds options={[
        { id: 'list', icon: <ListIcon />, tooltip: 'List view', onClick: () => setView('list') },
        { id: 'grid', icon: <SquaresFourIcon />, tooltip: 'Grid view', onClick: () => setView('grid') },
      ]} />
      <button type="button">After views</button>
      <output>{view}</output>
    </section>
  );
}

function SelectFixture() {
  const [region, setRegion] = useState('east');
  const [customRegion, setCustomRegion] = useState('east');
  const [collisionRegion, setCollisionRegion] = useState('east');
  const [controlledOpen, setControlledOpen] = useState(false);
  const [openChanges, setOpenChanges] = useState([]);
  const [openCompletions, setOpenCompletions] = useState([]);
  const [changes, setChanges] = useState([]);
  const [completions, setCompletions] = useState([]);
  const [customRegionPortal, setCustomRegionPortal] = useState(null);
  const [customRegionAnchor, setCustomRegionAnchor] = useState(null);
  const [regions, setRegions] = useState([]);
  const [selectorAnchor, setSelectorAnchor] = useState(null);
  const [selectorFirst, setSelectorFirst] = useState(null);
  const [selectorSecond, setSelectorSecond] = useState(null);
  const [moveSelector, setMoveSelector] = useState(false);
  return (<>
    <form data-case="select" style={{ width: 360 }}>
      <Select aria-label="Deployment region" name="region" items={selectRegions}
        value={region} onValueChange={setRegion} />
      <output>{region}</output>
      <button type="reset">Reset controls</button>
    </form>
    <div data-select-custom-portal="" ref={setCustomRegionPortal} />
    <div data-select-custom-anchor="" ref={setCustomRegionAnchor} style={{ marginLeft: 32, width: 220, height: 12 }} />
    <form data-case="select-custom-trigger" style={{ width: 360 }}>
      <Select aria-label="Custom deployment region" name="region" items={selectRegions}
        value={customRegion} onValueChange={setCustomRegion} container={customRegionPortal} anchor={customRegionAnchor} side="bottom" align="start" sideOffset={4}
        alignItemWithTrigger={false} render={<button data-custom-region="" />} />
      <output>{customRegion}</output>
      <button type="reset">Reset controls</button>
    </form>
    <form data-case="select-virtual-anchor" style={{ width: 360 }}>
      <Select aria-label="Virtual deployment region" name="region" items={selectRegions} defaultValue="east"
        container={customRegionPortal} side="bottom" align="start" sideOffset={4} alignItemWithTrigger={false}
        anchor={customRegionAnchor ? {
          getBoundingClientRect: () => {
            const bounds = customRegionAnchor.getBoundingClientRect();
            return new DOMRect(bounds.x + 48, bounds.y, bounds.width, bounds.height);
          }
        } : undefined} />
    </form>
    <form data-case="select-selector" style={{ width: 360 }}>
      <Select aria-label="Selector deployment region" name="region" items={selectRegions} defaultValue="east"
        anchor={selectorAnchor} container={moveSelector ? selectorSecond : selectorFirst}
        side="bottom" align="start" sideOffset={4} alignItemWithTrigger={false} />
      <button type="button" onClick={() => setMoveSelector(true)}>Move selector portal</button>
      <button type="reset">Reset controls</button>
    </form>
    <div id="selector-region-anchor" ref={setSelectorAnchor} style={{ marginLeft: 76, width: 180, height: 12 }} />
    <div id="selector-region-first" ref={setSelectorFirst} />
    <div id="selector-region-second" ref={setSelectorSecond} />
    <form data-case="select-collision">
      <Select className="w-full" aria-label="Flipping deployment region" name="region" items={selectRegions} value={collisionRegion} onValueChange={setCollisionRegion}
        side="bottom" align="end" sideOffset={4} alignItemWithTrigger={false}
        collisionPadding={{ top: 24, right: 24, bottom: 24, left: 24 }} />
      <Select className="w-full" aria-label="Fixed side deployment region" items={selectRegions} defaultValue="east"
        side="bottom" align="start" alignItemWithTrigger={false}
        collisionAvoidance={{ side: 'none', align: 'none', fallbackAxisSide: 'none' }} />
      <output className="sr-only">{collisionRegion}</output>
      <button type="reset">Reset placement</button>
    </form>
    <section data-case="select-controlled-open" style={{ width: 360 }}>
      <Select aria-label="Controlled deployment region" items={selectRegions} defaultValue="east"
        open={controlledOpen}
        onOpenChange={next => { setControlledOpen(next); setOpenChanges(changes => [...changes, next]); }}
        onOpenChangeComplete={next => setOpenCompletions(changes => [...changes, next])} />
      <button type="button" onClick={() => setControlledOpen(open => !open)}>Toggle controlled list</button>
      <output data-select-open="">{String(controlledOpen)}</output>
      <output data-select-change="">{openChanges.join(',')}</output>
      <output data-select-complete="">{openCompletions.join(',')}</output>
    </section>
    <section data-case="select-open-events" style={{ width: 360 }}>
      <Select aria-label="Deployment region with events" items={selectRegions} defaultValue="east"
        onOpenChange={next => setChanges(values => [...values, next])}
        onOpenChangeComplete={next => setCompletions(values => [...values, next])} />
      <output data-select-change="">{changes.join(',')}</output>
      <output data-select-complete="">{completions.join(',')}</output>
    </section>
    <form data-case="select-multiple" style={{ width: 360 }}>
      <Select multiple required aria-label="Enabled regions" name="regions" items={selectRegions}
        value={regions} onValueChange={setRegions} />
    </form>
  </>);
}

function ToolbarFixture() {
  const [actions, setActions] = useState(0);
  return (
    <section data-case="toolbar">
      <Toolbar aria-label="Result tools">
        <Toolbar.Button onClick={() => setActions(value => value + 1)}>Run search</Toolbar.Button>
        <Toolbar.Button disabled>Unavailable action</Toolbar.Button>
        <Toolbar.Input aria-label="Search terms" defaultValue="abc" />
        <Toolbar.Link href="#toolbar-target">Result help</Toolbar.Link>
      </Toolbar>
      <button type="button">After result toolbar</button>
      <span id="toolbar-target">Result help destination</span>
      <output>{actions}</output>
    </section>
  );
}

function DialogFixture({ alert = false, preventOutside = false }) {
  const [open, setOpen] = useState(false);
  const title = alert ? 'Confirm removal' : preventOutside ? 'Protected fixture' : 'Edit fixture';
  return (
    <div data-dialog={alert ? 'alert' : preventOutside ? 'protected' : 'normal'}>
      <Dialog.Root role={alert ? 'alertdialog' : 'dialog'} open={open} onOpenChange={setOpen}
        disablePointerDismissal={preventOutside}>
        <Dialog.Trigger>{title}</Dialog.Trigger>
        <Dialog container={preventOutside ? document.getElementById("fixture-dialog-portal") : undefined}>
          <Dialog.Title>{title}</Dialog.Title>
          <Dialog.Description>Use the available actions.</Dialog.Description>
          <div style={{ marginTop: 16 }}>
            <button type="button" onClick={() => setOpen(false)}>Cancel action</button>
            <button type="button">Continue action</button>
          </div>
        </Dialog>
      </Dialog.Root>
    </div>
  );
}

function FlowFixture() {
  const [overflow, setOverflow] = useState({ x: false, y: false });
  return (
    <section data-case="flow" style={{ width: 240 }}>
      <div style={{ height: 110, display: "flex" }}>
        <Flow padding={{ x: 12, y: 12 }} onOverflowChange={setOverflow}>
          <Flow.Node id="flow-start"><button type="button" style={{ width: 100 }}>Start node</button></Flow.Node>
          <Flow.Node id="flow-middle"><span style={{ display: 'block', width: 100 }}>Middle node</span></Flow.Node>
          <Flow.Node id="flow-end"><span style={{ display: 'block', width: 100 }}>End node</span></Flow.Node>
        </Flow>
      </div>
      <output>{String(overflow.x)}:{String(overflow.y)}</output>
    </section>
  );
}

function SensitiveInputFixture() {
  const [value, setValue] = useState('initial fixture');
  return (
    <form data-case="sensitive" style={{ width: 320 }}>
      <SensitiveInput id="sensitive-fixture" label="Fixture token" aria-label="Fixture token" name="token"
        value={value} onValueChange={setValue} />
      <SensitiveInput label="Unavailable fixture" aria-label="Unavailable fixture" name="disabled"
        defaultValue="disabled fixture" disabled />
      <button type="button">After token</button>
      <button type="reset">Reset token</button>
      <output>{value}</output>
    </form>
  );
}

function ContentFixture() {
  const [section, setSection] = useState('introduction');
  return (
    <section data-case="content" style={{ width: 440 }}>
      <TableOfContents aria-label="Fixture contents">
        <TableOfContents.Title>In this guide</TableOfContents.Title>
        <TableOfContents.List>
          <TableOfContents.Item href="#content-intro" active={section === 'introduction'}
            onClick={() => setSection('introduction')}>Introduction</TableOfContents.Item>
          <TableOfContents.Group label="Setup">
            <TableOfContents.Item href="#content-install" active={section === 'install'}
              onClick={() => setSection('install')}>Installation</TableOfContents.Item>
          </TableOfContents.Group>
        </TableOfContents.List>
      </TableOfContents>
      <p id="content-intro">Start here</p>
      <p id="content-install">Install the tool</p>
      <section data-code="plain"><Code code={sampleCode} lang="ts" /></section>
      <section data-code="block"><CodeBlock code={sampleCode} lang="ts" /></section>
      <section data-code="highlight">
        <ShikiProvider engine="javascript" languages={['typescript']}>
          <CodeHighlighted code={sampleCode} lang="typescript" showLineNumbers showCopyButton
            highlightLines={[2]} />
        </ShikiProvider>
      </section>
    </section>
  );
}

function PaginationFixture() {
  const [page, setPage] = useState(1);
  const [unknownPage, setUnknownPage] = useState(1);
  return (
    <section data-case="pagination" style={{ width: 440 }}>
      <Pagination page={page} setPage={setPage} perPage={10} totalCount={25} />
      <Pagination page={unknownPage} setPage={setUnknownPage} hasNextPage={unknownPage === 1}
        labels={{ navigation: 'More results' }} />
      <output>{page}:{unknownPage}</output>
    </section>
  );
}

function InputGroupFixture() {
  const [path, setPath] = useState('www');
  const [actions, setActions] = useState(0);
  return (
    <form data-case="input-group" style={{ width: 360 }}>
      <InputGroup label="Hostname" description="Choose a subdomain">
        <InputGroup.Input name="path" value={path} onValueChange={setPath} />
        <InputGroup.Suffix>.example.test</InputGroup.Suffix>
      </InputGroup>
      <InputGroup aria-label="Actions">
        <InputGroup.Input aria-label="Query" name="query" disabled defaultValue="locked" />
        <InputGroup.Button aria-label="Refresh query" onClick={() => setActions(count => count + 1)}>Refresh</InputGroup.Button>
      </InputGroup>
      <output>{path}:{actions}</output>
      <button type="reset">Reset controls</button>
    </form>
  );
}

function TextControlsFixture() {
  const [title, setTitle] = useState('Initial title');
  const [details, setDetails] = useState('Initial details');
  return (
    <form data-case="text-controls" style={{ width: 320 }}>
      <Input id="text-title" label="Title" description="Public label" name="title"
        value={title} onValueChange={setTitle} />
      <Textarea id="text-details" label="Details" description="Visible description" rows={3} name="details"
        value={details} onChange={event => setDetails(event.currentTarget.value)} />
      <Field label="Reference" description="External reference" required={false}>
        <Input id="text-reference" name="reference" defaultValue="REG-1" />
      </Field>
      <Input aria-label="Unavailable input" disabled name="disabled" defaultValue="Never submitted" />
      <output>{title}|{details}</output>
      <button type="reset">Reset controls</button>
    </form>
  );
}

function TableFixture() {
  const [east, setEast] = useState(true);
  const [west, setWest] = useState(false);
  const [resizeActions, setResizeActions] = useState(0);
  return (
    <section data-case="table" style={{ width: 320 }}>
      <Table aria-label="Regions" layout="fixed">
        <Table.Header variant="compact" sticky>
          <Table.Row>
            <Table.CheckHead checked={east && west} indeterminate={east !== west}
              onCheckedChange={checked => { setEast(checked); setWest(checked); }} />
            <Table.Head scope="col">
              Region<Table.ResizeHandle onClick={() => setResizeActions(actions => actions + 1)} />
            </Table.Head>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          <Table.Row>
            <Table.CheckCell label="Select East" checked={east} onCheckedChange={setEast} />
            <Table.Cell id="region-east"><a href="#region-east">East</a></Table.Cell>
          </Table.Row>
          <Table.Row>
            <Table.CheckCell label="Select West" checked={west} onCheckedChange={setWest} />
            <Table.Cell>West</Table.Cell>
          </Table.Row>
          <Table.Row>
            <Table.CheckCell label="Select unavailable" disabled />
            <Table.Cell>Unavailable</Table.Cell>
          </Table.Row>
        </Table.Body>
        <Table.Footer><Table.Row><Table.Cell colSpan={2}>Total 3</Table.Cell></Table.Row></Table.Footer>
      </Table>
      <output>{resizeActions}</output>
    </section>
  );
}

function RadioFixture({ name, direction, orientation, appearance }) {
  const [value, setValue] = useState(10);
  return (
    <form data-radio={name} dir={direction}>
      <Radio.Group legend="Page size" name="size" orientation={orientation} appearance={appearance}
        value={value} onValueChange={setValue}>
        <Radio.Item label="Ten" value={10} />
        <Radio.Item label="Twenty" value={20} disabled />
        <Radio.Item label="Fifty" value={50} />
        <Radio.Item label="Ninety" value={90} />
      </Radio.Group>
      <output>{typeof value}:{value}</output>
      <button type="reset">Reset controls</button>
    </form>
  );
}

function TooltipProvidersFixture() {
  const [disabled, setDisabled] = useState(false);
  return (
    <section data-case="tooltip-providers" style={{ padding: '80px 40px', display: 'flex', gap: 14 }}>
      <TooltipProvider>
        <Tooltip delay={300} content="First provider hint" render={<button type="button" />}>First provider</Tooltip>
        <Tooltip delay={300} content="Same provider hint" render={<button type="button" />}>Same provider</Tooltip>
      </TooltipProvider>
      <TooltipProvider>
        <Tooltip delay={300} disabled={disabled} content="Other provider hint" render={<button type="button" />}>Other provider</Tooltip>
      </TooltipProvider>
      <button type="button" onClick={() => setDisabled(value => !value)}>Toggle other hint</button>
    </section>
  );
}

function TooltipPlacementFixture() {
  const [target, setTarget] = useState(null);
  return <section data-case="tooltip-placement" style={{ width: 560, paddingInline: 130 }}>
    <div data-tooltip-placement-target="" ref={setTarget} />
    {['top', 'right', 'bottom', 'left'].map(side => (
      <TooltipProvider key={side}>
        <Tooltip side={side} delay={0} container={side === 'right' || side === 'left' ? target : undefined}
          content={`Place ${side}`} render={<button type="button" />}>{`Hint ${side}`}</Tooltip>
      </TooltipProvider>
    ))}
  </section>;
}

function ButtonFixture() {
  const [actions, setActions] = useState(0);
  const [submissions, setSubmissions] = useState(0);
  const [intent, setIntent] = useState('');
  return (
    <section data-case="button">
      <form onSubmit={event => {
        event.preventDefault();
        setSubmissions(count => count + 1);
        setIntent('intent:' + new FormData(event.currentTarget, event.nativeEvent.submitter).get('intent'));
      }}>
        <ButtonGroup aria-label="Record actions">
          <Button onClick={() => setActions(count => count + 1)}>Run action</Button>
          <Button disabled onClick={() => setActions(count => count + 1)}>Unavailable action</Button>
          <Button type="submit" name="intent" value="save">Submit record</Button>
        </ButtonGroup>
        <Button loading aria-label="Saving record">Saving record</Button>
        <LinkButton href="#record-destination">Record details</LinkButton>
        <LinkButton href="#record-destination" disabled>Unavailable details</LinkButton>
        <Button variant="outline">Outline action</Button>
        <Button title="Details help">Help action</Button>
        <output>{actions};{submissions};{intent}</output>
      </form>
      <div id="record-destination">Record destination</div>
    </section>
  );
}

function SliderFixture() {
  const [value, setValue] = useState(40);
  const [range, setRange] = useState([20, 70]);
  return (
    <section data-case="slider">
      <form data-slider="single">
        <Slider label="Volume" name="volume" value={value} onValueChange={setValue} step={5}
          className="parity-slider" />
        <output>{value}</output>
        <button type="reset">Reset controls</button>
      </form>
      <form data-slider="range">
        <Slider label="Price" name="price" value={range} onValueChange={setRange} step={5}
          getAriaLabel={index => index === 0 ? 'Minimum price' : 'Maximum price'}
          format={{ style: 'currency', currency: 'USD' }} locale="en-US" size="sm"
          className="parity-slider" />
        <output>{range.join(',')}</output>
        <button type="reset">Reset controls</button>
      </form>
    </section>
  );
}

function Fixture() {
  const [outsideAction, setOutsideAction] = useState(0);
  const [checked, setChecked] = useState(false);
  const [reading, setReading] = useState(30);
  const [choice, setChoice] = useState(false);
  const [group, setGroup] = useState(['email']);
  return (
    <main style={{ margin: 24, width: 440, fontFamily: 'sans-serif' }}>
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
          <CloudflareLogo style={{ width: '96px' }} />
          <CloudflareLogo variant="glyph" color="black" style={{ width: '32px' }} />
          <PoweredByCloudflare href="#powered-destination" />
        </div>
        <div id="native-destination">Details destination</div>
        <div id="native-plain-destination">Plain destination</div>
        <div id="powered-destination">Powered link destination</div>
      </section>
      <section data-case="collapsible" id="collapsible-details">
        <Collapsible.Root>
          <Collapsible.DefaultTrigger>Details</Collapsible.DefaultTrigger>
          <Collapsible.DefaultPanel hiddenUntilFound><a href="#collapsible-details">More information</a></Collapsible.DefaultPanel>
        </Collapsible.Root>
        <Collapsible.Root disabled>
          <Collapsible.DefaultTrigger disabled>Unavailable details</Collapsible.DefaultTrigger>
          <Collapsible.DefaultPanel hiddenUntilFound>Not available</Collapsible.DefaultPanel>
        </Collapsible.Root>
      </section>
      <section data-case="layout">
        <div data-layout="banner">
          <Banner variant="alert" title="Maintenance" description="Scheduled window"
            action={<Banner.Action href="#warning-destination">View window</Banner.Action>} />
        </div>
        <Breadcrumbs size="sm" aria-label="Workspace trail">
          <Breadcrumbs.Link href="#layout-home">Home</Breadcrumbs.Link>
          <Breadcrumbs.Separator />
          <Breadcrumbs.Link href="#layout-project">Projects</Breadcrumbs.Link>
          <Breadcrumbs.Separator />
          <Breadcrumbs.Current>Active project</Breadcrumbs.Current>
        </Breadcrumbs>
        <Grid variant="2up" gap="base" data-layout="grid">
          <GridItem>First tile</GridItem>
          <GridItem>Second tile</GridItem>
        </Grid>
        <LayerCard render={<section />} aria-label="Account details">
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
      <section data-case="tooltip" style={{ padding: '32px 120px' }}>
        <button type="button">Before tooltip</button>
        <TooltipProvider>
          <Tooltip content="Save your changes" delay={180} render={<button type="button" />}>
            Save draft
          </Tooltip>
          <Tooltip content="Unavailable explanation" disabled>
            Unavailable hint
          </Tooltip>
        </TooltipProvider>
        <button type="button">After tooltip</button>
      </section>
      <TooltipProvidersFixture />
      <TooltipPlacementFixture />
      <TableFixture />
      <TextControlsFixture />
      <InputGroupFixture />
      <PaginationFixture />
      <ContentFixture />
      <SensitiveInputFixture />
      <FlowFixture />
      <div id="fixture-dialog-portal" />
      <form data-case="tags" style={{ width: 360 }}>
        <TagInput label="Regions" aria-label="Regions" description="Choose supported regions" name="region" required
          defaultValue={['east']} maxValues={3} validateValue={value => value !== 'bad'} />
        <button type="button">After regions</button>
        <TagInput label="Locked regions" aria-label="Locked regions" name="locked" defaultValue={['saved']} readOnly />
      </form>
      <section data-case="popover" style={{ padding: '64px 80px', display: 'flex', gap: 24 }}>
        <Popover.Root>
          <Popover.Trigger>Open details</Popover.Trigger>
          <Popover.Content side="bottom" align="start" sideOffset={12}>
            <Popover.Title>Result details</Popover.Title>
            <Popover.Description>Details about this result.</Popover.Description>
            <button type="button">First popover action</button>
            <button type="button">Last popover action</button>
          </Popover.Content>
        </Popover.Root>
        <Popover.Root>
          <Popover.Trigger openOnHover delay={300} closeDelay={300}>Hover details</Popover.Trigger>
          <Popover.Content side="bottom" align="start" sideOffset={12}>
            <Popover.Title>Hover result</Popover.Title>
            <Popover.Description>Move into this popup.</Popover.Description>
          </Popover.Content>
        </Popover.Root>
        <button type="button" onClick={() => setOutsideAction(count => count + 1)}>Outside popover</button>
        <output hidden>{outsideAction}</output>
      </section>
      <section data-case="popover-compound-parts">
        <Popover.Root>
          <Popover.Trigger>Open compound details</Popover.Trigger>
          <Popover.Content>
            <Popover.Title>Compound details</Popover.Title>
            <Popover.Description>Choose how to close these details.</Popover.Description>
            <Popover.Close onClick={event => event.preventBaseUIHandler()}>Keep details open</Popover.Close>
            <Popover.Close>Close details</Popover.Close>
            <Popover.Close render={<button data-custom-close="" />}>Close with custom content</Popover.Close>
          </Popover.Content>
        </Popover.Root>
      </section>
      <section data-case="sidebar" style={{ height: 180 }}>
        <Sidebar.Provider contained collapsible="icon" animationDuration={200}>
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
          </div>
        </Sidebar.Provider>
      </section>
      <QueryFixture />
      <CommandFixture />
      <CompoundCommandFixture />
      <DropdownFixture />
      <Port220Fixture />
      <DateFixture />
      <LayerFixture />
      <ToastFixture />
      <ChartFixture />
      <MenuBarFixture />
      <SelectFixture />
      <ToolbarFixture />
      <DialogFixture />
      <DialogFixture preventOutside />
      <DialogFixture alert />
      <form data-case="copy" style={{ width: 320 }}>
        <div data-copy="masked">
          <ClipboardText size="base" text="Visible fixture" textToCopy="Copied fixture" masked
            tooltip={{ text: "Write fixture", copiedText: "Fixture written" }} />
        </div>
        <div data-copy="inline">
          <InlineCopyText value="Inline fixture value">Inline fixture display</InlineCopyText>
        </div>
      </form>
      <section data-case="label">
        <form>
          <Label htmlFor="parity-account" showOptional optionalLabel="(optional)">Account name</Label>
          <input id="parity-account" name="account" />
          <label htmlFor="parity-team"><Label asContent>Team name</Label></label>
          <input id="parity-team" name="team" />
        </form>
      </section>
      <ButtonFixture />
      <SliderFixture />
      <section data-case="meter">
        <Meter label="Storage" min={10} max={110} value={reading} indicatorClassName="parity-meter-indicator" />
        <Meter label="Requests" value={75} customValue="750 / 1,000" aria-valuetext="750 / 1,000" />
        <Meter label="Quiet" value={150} showValue={false} />
        <button type="button" onClick={() => setReading(90)}>Update storage</button>
      </section>
      <section data-case="checkbox">
        <form onSubmit={(event) => { event.preventDefault(); event.currentTarget.dataset.submitted = 'true'; }}>
          <Checkbox label="Updates" checked={choice} onCheckedChange={setChoice} name="updates" value="yes" />
          <Checkbox label="Partial" indeterminate />
          <Checkbox label="Unavailable option" disabled />
          <Checkbox.Group legend="Delivery options" appearance="card" value={group} onValueChange={setGroup}>
            <Checkbox.Item label="Email delivery" value="email" name="delivery" />
            <Checkbox.Item label="SMS delivery" value="sms" name="delivery" />
            <Checkbox.Item label="Mixed delivery" value="mixed" name="delivery" indeterminate />
          </Checkbox.Group>
          <button type="submit">Submit</button>
          <output>{String(choice)}:{group.join(',')}</output>
          <button type="reset">Reset controls</button>
        </form>
      </section>
      <RadioFixture name="vertical" direction="ltr" orientation="vertical" appearance="default" />
      <RadioFixture name="segmented" direction="ltr" orientation="horizontal" appearance="segmented" />
      <RadioFixture name="rtl" direction="rtl" orientation="horizontal" appearance="segmented" />
      <section data-case="switch">
        <Switch aria-label="Notifications" checked={checked} onCheckedChange={setChecked} />
        <Switch aria-label="Unavailable" disabled />
        <Switch aria-label="Saving" transitioning checked />
        <Switch aria-label="Toggle flavor" role="button" />
        <Switch.Group legend="Channels">
          <Switch.Item label="Email" checked />
          <Switch.Item label="SMS" />
        </Switch.Group>
      </section>
      <section data-case="manual" style={{ marginTop: 20 }}>
        <Tabs tabs={items} selectedValue="one" variant="segmented" indicatorClassName="parity-indicator" />
      </section>
      <section data-case="automatic" style={{ marginTop: 20 }}>
        <Tabs tabs={items} selectedValue="one" variant="underline" activateOnFocus indicatorClassName="parity-indicator" />
      </section>
    </main>
  );
}

createRoot(document.getElementById('root')).render(<Fixture />);
