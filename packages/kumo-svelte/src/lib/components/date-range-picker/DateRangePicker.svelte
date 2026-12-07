<script module lang="ts">
  import { cn } from '#lib/utils/cn.js';

  export const DATE_RANGE_CELL_BACKGROUNDS = {
    outOfRange: 'bg-transparent',
    enabled: 'bg-transparent',
    selectedStart: '!bg-kumo-contrast rounded-tl-[5px] rounded-bl-[5px]',
    selectedEnd: '!bg-kumo-contrast rounded-tr-[5px] rounded-br-[5px]',
    selected: 'bg-kumo-interact',
    selectedOutOfRange: 'bg-kumo-fill'
  } as const;

  export const KUMO_DATE_RANGE_PICKER_VARIANTS = {
    size: {
      sm: { classes: 'p-3 gap-2' },
      base: { classes: 'p-4 gap-2.5' },
      lg: { classes: 'p-5 gap-3' }
    },
    variant: {
      default: { classes: 'bg-kumo-overlay' },
      subtle: { classes: 'bg-kumo-base' }
    }
  } as const;

  export const KUMO_DATE_RANGE_PICKER_DEFAULT_VARIANTS = { size: 'base', variant: 'default' } as const;
  export type KumoDateRangePickerSize = keyof typeof KUMO_DATE_RANGE_PICKER_VARIANTS.size;
  export type KumoDateRangePickerVariant = keyof typeof KUMO_DATE_RANGE_PICKER_VARIANTS.variant;

  export function dateRangePickerVariants({
    size = KUMO_DATE_RANGE_PICKER_DEFAULT_VARIANTS.size,
    variant = KUMO_DATE_RANGE_PICKER_DEFAULT_VARIANTS.variant
  }: { size?: KumoDateRangePickerSize; variant?: KumoDateRangePickerVariant } = {}) {
    return cn(
      'flex w-fit flex-col rounded-xl select-none',
      KUMO_DATE_RANGE_PICKER_VARIANTS.variant[variant].classes,
      KUMO_DATE_RANGE_PICKER_VARIANTS.size[size].classes
    );
  }

  export function dateRangePickerDayCellClasses(_size: KumoDateRangePickerSize = 'base') {
    return cn(
      'data-[selection-start]:!bg-kumo-contrast data-[selection-start]:rounded-tl-[5px]',
      'data-[selection-end]:!bg-kumo-contrast data-[selection-end]:rounded-tr-[5px]'
    );
  }
</script>

<script lang="ts">
  import { CalendarDate, CalendarDateTime, ZonedDateTime, getDayOfWeek, parseDate, type DateValue } from '@internationalized/date';
  import { Calendar, CalendarGrid } from '@ui-sdk/svelte/calendar';
  import type { DateRange } from 'bits-ui';
  import type { Snippet } from 'svelte';
  import CalendarIcon from 'phosphor-svelte/lib/Calendar';
  import CaretLeft from 'phosphor-svelte/lib/CaretLeft';
  import CaretRight from 'phosphor-svelte/lib/CaretRight';
  import { DateRangePicker as DateRangePickerPrimitive } from 'bits-ui';

  interface Props {
    value?: DateRange;
    placeholder?: DateValue;
    open?: boolean;
    onValueChange?: (value: DateRange) => void;
    class?: string;
    calendarClass?: string;
    triggerClass?: string;
    contentClass?: string;
    startName?: string;
    endName?: string;
    disabled?: boolean;
    readonly?: boolean;
    locale?: string;
    weekdayFormat?: Intl.DateTimeFormatOptions['weekday'];
    numberOfMonths?: number;
    fixedWeeks?: boolean;
    calendarLabel?: string;
    children?: Snippet;
    [key: string]: unknown;
  }

  let {
    value = $bindable({ start: undefined, end: undefined }),
    placeholder = $bindable(),
    open = $bindable(false),
    onValueChange,
    class: className,
    calendarClass,
    triggerClass,
    contentClass,
    startName,
    endName,
    disabled = false,
    readonly = false,
    locale = 'en-US',
    weekdayFormat = 'short',
    numberOfMonths = 2,
    fixedWeeks = true,
    calendarLabel = 'Choose date range',
    children,
    ...rest
  }: Props = $props();

  function handleValueChange(nextValue: DateRange) {
    value = nextValue;
    onValueChange?.(nextValue);
  }

  function supportsSDKGrid(month: DateValue | undefined) {
    return (month instanceof CalendarDate || month instanceof CalendarDateTime || month instanceof ZonedDateTime) &&
      month.calendar.identifier === 'gregory' &&
      month.era === 'AD' && month.year > 100 && month.year < 9999;
  }

  function gridDate(iso: string, month: DateValue) {
    const day = parseDate(iso);
    // The SDK grid owns the civil date. The segmented editor supplies the clock.
    return month instanceof CalendarDateTime
      ? month.set({ year: day.year, month: day.month, day: day.day })
      : day;
  }

  function gridWeeks(sdkWeeks: readonly (readonly { date: string }[])[], nativeWeeks: DateValue[][], month: DateValue) {
    if (!(month instanceof ZonedDateTime)) {
      return sdkWeeks.map(week => week.map(cell => gridDate(cell.date, month)));
    }

    // Keep the original zoned values, including their offsets and any civil days skipped by the time zone.
    const nativeDays = new Map(nativeWeeks.flat().map(date => [date.toString().slice(0, 10), date]));
    const weeks: DateValue[][] = [];
    for (const week of sdkWeeks) {
      const days: DateValue[] = [];
      for (const cell of week) {
        const date = nativeDays.get(cell.date);
        if (!date) return nativeWeeks;
        days.push(date);
      }
      weeks.push(days);
    }
    return weeks.length === nativeWeeks.length ? weeks : nativeWeeks;
  }

  const rootClass = $derived(cn('inline-flex flex-col gap-2', className));
</script>

{#snippet dateInput(type: 'start' | 'end', name: string | undefined)}
  <DateRangePickerPrimitive.Input {type} {name} class="flex min-w-0 items-center gap-0.5 text-left">
    {#snippet children({ segments })}
      {#each segments as segment, index (`${type}-${segment.part}-${index}`)}
        <DateRangePickerPrimitive.Segment
          part={segment.part}
          class={cn(
            'rounded-sm px-0.5 outline-none focus-visible:outline-hidden focus:bg-kumo-tint focus:text-kumo-default',
            segment.part !== 'literal' && segment.value === segment.part ? 'text-kumo-placeholder' : undefined
          )}
        >
          {segment.value}
        </DateRangePickerPrimitive.Segment>
      {/each}
    {/snippet}
  </DateRangePickerPrimitive.Input>
{/snippet}

{#snippet rangeGrid(month: DateValue, weeks: DateValue[][], weekdays: string[])}
  <DateRangePickerPrimitive.Grid class="w-full border-separate border-spacing-1">
    <DateRangePickerPrimitive.GridHead>
      <DateRangePickerPrimitive.GridRow>
        {#each weekdays as day (day)}
          <DateRangePickerPrimitive.HeadCell class="size-8 text-center text-xs font-medium text-kumo-subtle">
            {day}
          </DateRangePickerPrimitive.HeadCell>
        {/each}
      </DateRangePickerPrimitive.GridRow>
    </DateRangePickerPrimitive.GridHead>
    <DateRangePickerPrimitive.GridBody>
      {#each weeks as week, weekIndex (weekIndex)}
        <DateRangePickerPrimitive.GridRow>
          {#each week as date (date.toString())}
            <DateRangePickerPrimitive.Cell {date} {month} class="p-0">
              <DateRangePickerPrimitive.Day
                class={cn(
                  'inline-flex size-8 items-center justify-center rounded-md text-sm outline-none transition',
                  'hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-brand',
                  'data-[selected]:bg-kumo-brand data-[selected]:text-white',
                  'data-[highlighted]:bg-kumo-tint data-[highlighted]:text-kumo-default',
                  'data-[selection-start]:rounded-l-md data-[selection-end]:rounded-r-md',
                  'data-[disabled]:pointer-events-none data-[disabled]:text-kumo-subtle/50',
                  'data-[unavailable]:line-through data-[unavailable]:opacity-60',
                  'data-[outside-month]:text-kumo-subtle/50'
                )}
              />
            </DateRangePickerPrimitive.Cell>
          {/each}
        </DateRangePickerPrimitive.GridRow>
      {/each}
    </DateRangePickerPrimitive.GridBody>
  </DateRangePickerPrimitive.Grid>
{/snippet}

{#snippet grids(months: { value: DateValue; weeks: DateValue[][] }[], weekdays: string[])}
  {@const firstMonth = months[0]}
  {@const lastMonth = months[months.length - 1]}
  {#snippet gridLayout(useSDK: boolean)}
    <div class="grid gap-4" style={`grid-template-columns: repeat(${months.length}, minmax(0, 1fr));`}>
      {#each months as month, offset (month.value.toString())}
        {#if useSDK}
          <CalendarGrid {offset}>
            {#snippet render({ state })}
              {@render rangeGrid(month.value, gridWeeks(state.weeks, month.weeks, month.value), weekdays)}
            {/snippet}
          </CalendarGrid>
        {:else}
          {@render rangeGrid(month.value, month.weeks, weekdays)}
        {/if}
      {/each}
    </div>
  {/snippet}
  {#if supportsSDKGrid(firstMonth?.value) && supportsSDKGrid(lastMonth?.value)}
    <Calendar
      mode="range"
      month={firstMonth.value.toString().slice(0, 7)}
      months={months.length}
      weekStartsOn={getDayOfWeek(firstMonth.weeks[0][0], 'en-US')}
      {fixedWeeks}
      {locale}
      class="contents"
    >
      {@render gridLayout(true)}
    </Calendar>
  {:else}
    {@render gridLayout(false)}
  {/if}
{/snippet}

<DateRangePickerPrimitive.Root
  bind:value
  bind:placeholder
  bind:open
  onValueChange={handleValueChange}
  {disabled}
  {readonly}
  {locale}
  {weekdayFormat}
  {numberOfMonths}
  {fixedWeeks}
  {calendarLabel}
  data-kumo-component="DateRangePicker"
  data-kumo-part="date-range-picker"
  {...rest}
>
  <div class={rootClass}>
    <DateRangePickerPrimitive.Trigger
      class={cn(
        'inline-flex h-9 w-full min-w-80 items-center justify-between gap-2 rounded-lg bg-kumo-base px-3 text-base text-kumo-default shadow-xs outline-none ring ring-kumo-line transition focus:ring-2 focus:ring-kumo-focus/50 disabled:cursor-not-allowed disabled:opacity-50 data-[placeholder]:text-kumo-placeholder',
        triggerClass
      )}
    >
      <span class="flex min-w-0 flex-1 items-center gap-1">
        {@render dateInput('start', startName)}
        <span class="shrink-0 text-kumo-subtle">-</span>
        {@render dateInput('end', endName)}
      </span>
      <CalendarIcon class="size-4 shrink-0 text-kumo-subtle" aria-hidden="true" />
    </DateRangePickerPrimitive.Trigger>

    <DateRangePickerPrimitive.Content
      class={cn('z-50 rounded-lg bg-kumo-base p-3 text-kumo-default shadow-lg ring ring-kumo-line outline-none', contentClass)}
      sideOffset={6}
    >
      <DateRangePickerPrimitive.Calendar class={cn('space-y-3', calendarClass)}>
        {#snippet children({ months, weekdays })}
          <DateRangePickerPrimitive.Header class="flex items-center justify-between gap-2">
            <DateRangePickerPrimitive.PrevButton
              class="inline-flex size-8 items-center justify-center rounded-md text-kumo-muted outline-none transition hover:bg-kumo-tint hover:text-kumo-default focus-visible:ring-2 focus-visible:ring-kumo-brand disabled:pointer-events-none disabled:opacity-40"
              aria-label="Previous month"
            >
              <CaretLeft class="size-4" aria-hidden="true" />
            </DateRangePickerPrimitive.PrevButton>
            <DateRangePickerPrimitive.Heading class="text-sm font-medium text-kumo-default" />
            <DateRangePickerPrimitive.NextButton
              class="inline-flex size-8 items-center justify-center rounded-md text-kumo-muted outline-none transition hover:bg-kumo-tint hover:text-kumo-default focus-visible:ring-2 focus-visible:ring-kumo-brand disabled:pointer-events-none disabled:opacity-40"
              aria-label="Next month"
            >
              <CaretRight class="size-4" aria-hidden="true" />
            </DateRangePickerPrimitive.NextButton>
          </DateRangePickerPrimitive.Header>

          {@render grids(months, weekdays)}
        {/snippet}
      </DateRangePickerPrimitive.Calendar>

      {@render children?.()}
    </DateRangePickerPrimitive.Content>
  </div>
</DateRangePickerPrimitive.Root>
