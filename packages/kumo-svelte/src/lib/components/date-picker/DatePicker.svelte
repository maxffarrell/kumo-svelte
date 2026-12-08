<script module lang="ts">
  export type DatePickerMode = 'single' | 'multiple' | 'range';

  export interface DateRange {
    from?: Date;
    to?: Date;
  }

  export type DatePickerSelection = Date | Date[] | DateRange | undefined;
  export type DateMatcher =
    | boolean
    | Date
    | DateRange
    | { before: Date }
    | { after: Date }
    | { from: Date; to: Date }
    | { dayOfWeek: number[] }
    | ((date: Date) => boolean);
</script>

<script lang="ts">
  import { Calendar, CalendarGrid, createCalendarController, type CalendarValue } from '@ui-sdk/svelte/calendar';
  import CaretLeft from 'phosphor-svelte/lib/CaretLeft';
  import CaretRight from 'phosphor-svelte/lib/CaretRight';
  import { onDestroy, type Snippet } from 'svelte';
  import { Button } from '#lib/components/button/index.js';
  import { cn } from '#lib/utils/cn.js';

  type CaptionLayout = 'label' | 'dropdown' | 'dropdown-months' | 'dropdown-years';
  type NavLayout = 'around' | 'after';

  interface Props {
    mode?: DatePickerMode;
    selected?: DatePickerSelection;
    onChange?: (selection: DatePickerSelection) => void;
    month?: Date;
    onMonthChange?: (month: Date) => void;
    numberOfMonths?: number;
    showOutsideDays?: boolean;
    min?: number;
    max?: number;
    required?: boolean;
    excludeDisabled?: boolean;
    disabled?: DateMatcher | DateMatcher[];
    hidden?: DateMatcher | DateMatcher[];
    startMonth?: Date;
    endMonth?: Date;
    fromMonth?: Date;
    toMonth?: Date;
    captionLayout?: CaptionLayout;
    navLayout?: NavLayout;
    hideNavigation?: boolean;
    disableNavigation?: boolean;
    footer?: Snippet | string;
    fixedWeeks?: boolean;
    locale?: string;
    class?: string;
    className?: string;
    classNames?: Record<string, string | undefined>;
    [key: string]: unknown;
  }

  let {
    mode = 'single',
    selected = $bindable<DatePickerSelection>(),
    onChange,
    month = $bindable<Date | undefined>(),
    onMonthChange,
    numberOfMonths = 1,
    showOutsideDays,
    min,
    max,
    required = false,
    excludeDisabled = false,
    disabled = false,
    hidden,
    startMonth,
    endMonth,
    fromMonth,
    toMonth,
    captionLayout = 'label',
    navLayout = 'after',
    hideNavigation = false,
    disableNavigation = false,
    footer,
    fixedWeeks = true,
    locale = 'en-US',
    class: className,
    className: reactClassName,
    classNames,
    ...rest
  }: Props = $props();

  const today = startOfDay(new Date());
  let internalMonth = $state(startOfMonth(month ?? getSelectionMonth(selected) ?? today));
  let navigationDirection = $state<'before' | 'after' | undefined>();
  let animationTimer: ReturnType<typeof setTimeout> | undefined;

  onDestroy(() => { if (animationTimer) clearTimeout(animationTimer); });

  const displayMonth = $derived(startOfMonth(month ?? internalMonth));
  const visibleMonths = $derived(
    Array.from({ length: Math.max(1, numberOfMonths) }, (_, index) => addMonths(displayMonth, index))
  );
  const navigationStart = $derived(startMonth ?? fromMonth);
  const navigationEnd = $derived(endMonth ?? toMonth);
  const canNavigatePrevious = $derived(!disableNavigation && (!navigationStart || compareMonths(addMonths(displayMonth, -1), navigationStart) >= 0));
  const canNavigateNext = $derived(
    !disableNavigation && (!navigationEnd || compareMonths(addMonths(displayMonth, numberOfMonths), navigationEnd) <= 0)
  );
  const calendar = createCalendarController();
  // The SDK calendar uses four-digit Gregorian dates. Keep the native grid outside its range.
  const sdkCalendar = $derived(
    visibleMonths.length > 0 && displayMonth.getFullYear() > 100 &&
      (visibleMonths.at(-1)?.getFullYear() ?? 9999) < 9999
  );
  const sdkMonth = $derived(toISODate(displayMonth).slice(0, 7));
  const sdkDates = $derived.by(() => {
    if (mode !== 'multiple') return undefined;
    const dates = Array.isArray(selected) ? selected : [];
    if (!dates.every(sdkDateSupported)) return undefined;
    const values = dates.map(toISODate);
    return new Set(values).size === values.length ? values : undefined;
  });
  const sdkValue = $derived.by<CalendarValue>(() => {
    if (mode === 'multiple') return sdkDates ?? null;
    if (mode === 'range' && isDateRange(selected) && selected.from && selected.to &&
        sdkDateSupported(selected.from) && sdkDateSupported(selected.to) &&
        compareDays(selected.from, selected.to) <= 0) {
      return [toISODate(selected.from), toISODate(selected.to)];
    }
    return mode === 'single' && selected instanceof Date ? toISODate(selected) : null;
  });
  const showCaptionDropdowns = $derived(captionLayout !== 'label');
  const rootClass = $derived(cn('rdp-root relative isolate w-fit rounded-xl bg-kumo-base text-sm select-none [--cell-size:--spacing(8)] [--cell-width:--spacing(9)]', classNames?.root, reactClassName, className));

  const dayButtonClassName = "m-0 border-0 bg-transparent p-0 flex size-(--cell-size) items-center justify-center rounded-md text-base text-kumo-default tabular-nums transition-colors outline-none focus-visible:outline-hidden cursor-pointer hover:bg-kumo-tint focus-visible:relative focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-kumo-brand [td[data-day][data-disabled]_&]:cursor-not-allowed [td[data-day][data-disabled]_&]:text-kumo-inactive [td[data-day][data-disabled]_&]:hover:bg-transparent [td[data-day][data-outside]:not([data-selected])_&]:text-kumo-inactive [td[data-day][data-today]:not([data-selected],[data-outside])_&]:font-semibold [td[data-day][data-today]:not([data-selected],[data-outside],[data-disabled])_&]:text-kumo-link [td[data-day][data-selected]:not([data-range-middle])_&]:bg-kumo-contrast [td[data-day][data-selected]:not([data-range-middle])_&]:text-kumo-inverse [td[data-day][data-selected]:not([data-range-middle])_&]:hover:bg-kumo-contrast [td[data-day][data-range-middle]:not([data-disabled])_&]:hover:bg-kumo-interact [td[data-day][data-range-start]:not([data-range-end],:last-of-type)_&]:rounded-e-none [td[data-day][data-range-end]:not([data-range-start],:first-of-type)_&]:rounded-s-none";
  const navButtonClassName = "size-(--cell-size) rounded-md disabled:cursor-not-allowed disabled:opacity-50";

  function emit(nextSelection: DatePickerSelection) {
    selected = nextSelection;
    onChange?.(nextSelection);
  }

  function setMonth(nextMonth: Date) {
    const normalized = clampMonth(startOfMonth(nextMonth));
    const year = normalized.getFullYear();
    if (sdkCalendar && year > 100 && year < 9999) {
      calendar.setMonth(toISODate(normalized).slice(0, 7));
    } else {
      updateMonth(normalized);
    }
  }

  function updateMonth(normalized: Date) {
    if (compareMonths(normalized, displayMonth) === 0) return;
    navigationDirection = normalized.getTime() > displayMonth.getTime() ? 'after' : 'before';
    internalMonth = normalized;
    month = normalized;
    onMonthChange?.(normalized);
    if (animationTimer) clearTimeout(animationTimer);
    animationTimer = setTimeout(() => {
      navigationDirection = undefined;
      animationTimer = undefined;
    }, 200);
  }

  function handleDayClick(day: Date) {
    if (isDisabled(day)) return;

    if (mode === 'multiple') {
      const dates = Array.isArray(selected) ? selected : [];
      const existingIndex = dates.findIndex((date) => isSameDay(date, day));

      if (existingIndex >= 0) {
        if (required && dates.length <= Math.max(1, min ?? 0)) return;
        updateMultiple(dates.filter((_, index) => index !== existingIndex));
        return;
      }

      if (max !== undefined && dates.length >= max) return;
      updateMultiple([...dates, day]);
      return;
    }

    if (mode === 'range') {
      const range = isDateRange(selected) ? selected : undefined;

      if (!range?.from || range.to || compareDays(day, range.from) < 0) {
        emit({ from: day, to: undefined });
        return;
      }

      const nights = differenceInDays(range.from, day);
      if ((min !== undefined && nights < min) || (max !== undefined && nights > max)) return;
      if (excludeDisabled && rangeContainsMatcher(range.from, day, disabled)) return;
      if (sdkCalendar && sdkDateSupported(range.from) && sdkDateSupported(day)) {
        calendar.setValue([toISODate(range.from), toISODate(day)], { reason: 'item-press' });
      } else {
        emit({ from: range.from, to: day });
      }
      return;
    }

    if (required && selected instanceof Date && isSameDay(selected, day)) return;
    if (sdkCalendar && !(selected instanceof Date && isSameDay(selected, day))) {
      calendar.setValue(toISODate(day), { reason: 'item-press' });
    } else {
      emit(day);
    }
  }

  function updateMultiple(dates: Date[]) {
    if (sdkCalendar && sdkDates && dates.every(sdkDateSupported)) {
      calendar.setValue(dates.map(toISODate), { reason: 'item-press' });
    } else {
      emit(dates);
    }
  }

  function updateCalendarValue(value: CalendarValue) {
    if (typeof value === 'string') {
      emit(fromISODate(value));
    } else if (mode === 'range' && value?.length === 2) {
      const [start, end] = value;
      const current = isDateRange(selected) ? selected.from : undefined;
      emit({ from: current && toISODate(current) === start ? current : fromISODate(start), to: fromISODate(end) });
    } else if (mode === 'multiple' && value) {
      // Keep the public insertion order and existing Date objects when the SDK sorts its dates.
      const dates = Array.isArray(selected) ? selected : [];
      const remaining = new Set(value);
      const retained = dates.filter(date => remaining.delete(toISODate(date)));
      emit([...retained, ...Array.from(remaining, fromISODate)]);
    }
  }

  function sdkDateSupported(date: Date) {
    const year = date.getFullYear();
    return year > 100 && year < 9999;
  }

  function toISODate(date: Date) {
    const year = String(date.getFullYear()).padStart(4, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function fromISODate(iso: string) {
    return new Date(`${iso}T00:00:00`);
  }

  function isDisabled(day: Date) {
    return matches(day, disabled);
  }

  function isHidden(day: Date) {
    return matches(day, hidden);
  }

  function isSelected(day: Date) {
    if (mode === 'multiple') {
      return Array.isArray(selected) && selected.some((date) => isSameDay(date, day));
    }

    if (mode === 'range') {
      const range = isDateRange(selected) ? selected : undefined;
      return Boolean(range?.from && isSameDay(range.from, day)) || Boolean(range?.to && isSameDay(range.to, day));
    }

    return selected instanceof Date && isSameDay(selected, day);
  }

  function isRangeStart(day: Date) {
    return mode === 'range' && isDateRange(selected) && Boolean(selected.from && isSameDay(selected.from, day));
  }

  function isRangeEnd(day: Date) {
    return mode === 'range' && isDateRange(selected) && Boolean(selected.to && isSameDay(selected.to, day));
  }

  function isRangeMiddle(day: Date) {
    if (mode !== 'range' || !isDateRange(selected) || !selected.from || !selected.to) return false;
    return compareDays(day, selected.from) > 0 && compareDays(day, selected.to) < 0;
  }

  function getMonthLabel(date: Date) {
    return new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(date);
  }

  function getWeekdayLabels() {
    const baseSunday = new Date(2026, 0, 4);
    return Array.from({ length: 7 }, (_, index) => {
      const label = new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(addDays(baseSunday, index));
      return label.replace(/\.$/, '').slice(0, 2);
    });
  }

  function getMonthOptions() {
    return Array.from({ length: 12 }, (_, index) => {
      const optionMonth = new Date(displayMonth.getFullYear(), index, 1);
      return {
        value: String(index),
        label: new Intl.DateTimeFormat(locale, { month: 'long' }).format(optionMonth)
      };
    });
  }

  function getYearOptions() {
    const currentYear = displayMonth.getFullYear();
    const startYear = navigationStart?.getFullYear() ?? currentYear - 100;
    const endYear = navigationEnd?.getFullYear() ?? currentYear + 100;
    return Array.from({ length: Math.max(1, endYear - startYear + 1) }, (_, index) => startYear + index);
  }

  // Kumo reserves a fifth week even when the month fits in four rows.
  function getWeekCount(monthDate: Date) {
    return fixedWeeks ? 6 : Math.max(5, Math.ceil((monthDate.getDay() + daysInMonth(monthDate)) / 7));
  }

  function getWeeks(monthDate: Date) {
    const firstOfMonth = startOfMonth(monthDate);
    const firstGridDay = addDays(firstOfMonth, -firstOfMonth.getDay());
    const weeks = [];
    const weekCount = getWeekCount(firstOfMonth);

    for (let weekIndex = 0; weekIndex < weekCount; weekIndex += 1) {
      weeks.push(Array.from({ length: 7 }, (_, dayIndex) => addDays(firstGridDay, weekIndex * 7 + dayIndex)));
    }

    return weeks;
  }

  function getSelectionMonth(selection: DatePickerSelection) {
    if (selection instanceof Date) return selection;
    if (Array.isArray(selection)) return selection[0];
    if (isDateRange(selection)) return selection.from ?? selection.to;
    return undefined;
  }

  function isDateRange(value: DatePickerSelection): value is DateRange {
    return Boolean(value && !(value instanceof Date) && !Array.isArray(value) && ('from' in value || 'to' in value));
  }

  function isMatcherRange(value: unknown): value is DateRange {
    return Boolean(value && typeof value === 'object' && ('from' in value || 'to' in value));
  }

  function matches(day: Date, matcher: DateMatcher | DateMatcher[] | undefined): boolean {
    if (typeof matcher === 'boolean') return matcher;
    if (!matcher) return false;
    if (Array.isArray(matcher)) return matcher.some((entry) => matches(day, entry));
    if (matcher instanceof Date) return isSameDay(day, matcher);
    if (typeof matcher === 'function') return matcher(day);
    if (isMatcherRange(matcher)) {
      const from = matcher.from ? compareDays(day, matcher.from) >= 0 : true;
      const to = matcher.to ? compareDays(day, matcher.to) <= 0 : true;
      return from && to;
    }
    if ('before' in matcher) return compareDays(day, matcher.before) < 0;
    if ('after' in matcher) return compareDays(day, matcher.after) > 0;
    if ('dayOfWeek' in matcher) return matcher.dayOfWeek.includes(day.getDay());
    return false;
  }

  function rangeContainsMatcher(from: Date, to: Date, matcher: DateMatcher | DateMatcher[] | undefined) {
    const start = compareDays(from, to) <= 0 ? from : to;
    const end = compareDays(from, to) <= 0 ? to : from;
    for (let day = startOfDay(start); compareDays(day, end) <= 0; day = addDays(day, 1)) {
      if (matches(day, matcher)) return true;
    }
    return false;
  }

  function startOfDay(date: Date) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  }

  function startOfMonth(date: Date) {
    return new Date(date.getFullYear(), date.getMonth(), 1);
  }

  function addDays(date: Date, days: number) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
  }

  function addMonths(date: Date, months: number) {
    return new Date(date.getFullYear(), date.getMonth() + months, 1);
  }

  function compareMonths(a: Date, b: Date) {
    return startOfMonth(a).getTime() - startOfMonth(b).getTime();
  }

  function clampMonth(date: Date) {
    if (navigationStart && compareMonths(date, navigationStart) < 0) return startOfMonth(navigationStart);
    if (navigationEnd && compareMonths(date, navigationEnd) > 0) return startOfMonth(navigationEnd);
    return date;
  }

  function daysInMonth(date: Date) {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  }

  function compareDays(a: Date, b: Date) {
    return startOfDay(a).getTime() - startOfDay(b).getTime();
  }

  function differenceInDays(start: Date, end: Date) {
    return Math.round((startOfDay(end).getTime() - startOfDay(start).getTime()) / 86_400_000);
  }

  function isSameDay(a: Date, b: Date) {
    return compareDays(a, b) === 0;
  }

  function getAnimationClass(kind: 'caption' | 'weeks', phase: 'enter' | 'exit') {
    if (!navigationDirection) return undefined;
    return `rdp-${kind}_${navigationDirection}_${phase}`;
  }
</script>

{#snippet calendarContent()}
  <div class="rdp-months relative isolate flex flex-col gap-4 sm:flex-row">
    {#each visibleMonths as visibleMonth, index (visibleMonth.toISOString())}
      <div class={cn('rdp-month flex flex-col gap-3', classNames?.month)}>
        <div
          class={cn(
            'rdp-month_caption flex h-(--cell-size) items-center px-0.5 pe-20',
            navLayout === 'around' && 'justify-center px-(--cell-size)',
            getAnimationClass('caption', 'enter'),
            classNames?.month_caption
          )}
        >
          {#if showCaptionDropdowns && index === 0}
            <div class="rdp-dropdowns flex items-center gap-1.5">
              {#if captionLayout === 'dropdown' || captionLayout === 'dropdown-months'}
                <select
                  class={cn('rdp-dropdown h-7 rounded-md bg-kumo-base px-2 text-kumo-default ring ring-kumo-line focus-visible:ring-2 focus-visible:ring-kumo-brand rdp-months_dropdown', classNames?.dropdown, classNames?.months_dropdown)}
                  aria-label="Choose the month"
                  value={String(displayMonth.getMonth())}
                  disabled={disableNavigation}
                  onchange={(event) => setMonth(new Date(displayMonth.getFullYear(), Number(event.currentTarget.value), 1))}
                >
                  {#each getMonthOptions() as option (option.value)}
                    <option value={option.value}>{option.label}</option>
                  {/each}
                </select>
              {/if}
              {#if captionLayout === 'dropdown' || captionLayout === 'dropdown-years'}
                <select
                  class={cn('rdp-dropdown h-7 rounded-md bg-kumo-base px-2 text-kumo-default ring ring-kumo-line focus-visible:ring-2 focus-visible:ring-kumo-brand rdp-years_dropdown', classNames?.dropdown, classNames?.years_dropdown)}
                  aria-label="Choose the year"
                  value={String(displayMonth.getFullYear())}
                  disabled={disableNavigation}
                  onchange={(event) => setMonth(new Date(Number(event.currentTarget.value), displayMonth.getMonth(), 1))}
                >
                  {#each getYearOptions() as year (year)}
                    <option value={String(year)}>{year}</option>
                  {/each}
                </select>
              {/if}
            </div>
          {:else}
            <span class={cn('rdp-caption_label text-base font-medium text-kumo-default', classNames?.caption_label)}>{getMonthLabel(visibleMonth)}</span>
          {/if}
        </div>

        <div class="rdp-month_grid_wrapper overflow-hidden">
          {#if sdkCalendar}
            <CalendarGrid offset={index}>
              {#snippet render({ state })}
                {@render monthGrid(visibleMonth, state.weeks
                  .slice(0, getWeekCount(visibleMonth))
                  .map(week => week.map(cell => fromISODate(cell.date))))}
              {/snippet}
            </CalendarGrid>
          {:else}
            {@render monthGrid(visibleMonth, getWeeks(visibleMonth))}
          {/if}
        </div>
      </div>
    {/each}
  </div>

  {#if !hideNavigation}
  <div class={cn('rdp-nav absolute end-0.5 top-0 z-1 flex items-center gap-1 rtl:[&_svg]:rotate-180', navLayout === 'around' && 'start-0.5 justify-between', classNames?.nav)}>
    <Button variant="ghost" shape="square"
      type="button"
      class={cn('rdp-button_previous', navButtonClassName, classNames?.button_previous)}
      aria-label="Previous month"
      disabled={!canNavigatePrevious}
      onclick={() => setMonth(addMonths(displayMonth, -1))}
    >
      <CaretLeft class="rdp-chevron" size={16} aria-hidden="true" />
    </Button>
    <Button variant="ghost" shape="square"
      type="button"
      class={cn('rdp-button_next', navButtonClassName, classNames?.button_next)}
      aria-label="Next month"
      disabled={!canNavigateNext}
      onclick={() => setMonth(addMonths(displayMonth, 1))}
    >
      <CaretRight class="rdp-chevron" size={16} aria-hidden="true" />
    </Button>
  </div>
  {/if}

  {#if footer}
    <div class={cn('rdp-footer w-0 min-w-full pt-3', classNames?.footer)}>
      {#if typeof footer === 'string'}
        <span class="text-xs text-kumo-subtle">{footer}</span>
      {:else}
        {@render footer()}
      {/if}
    </div>
  {/if}
{/snippet}

{#snippet monthGrid(visibleMonth: Date, weeks: Date[][])}
  <table class={cn('rdp-month_grid border-collapse', classNames?.month_grid)}>
    <thead class="bg-transparent" aria-hidden="true">
      <tr class="rdp-weekdays flex">
        {#each getWeekdayLabels() as weekday (weekday)}
          <th class={cn('rdp-weekday flex h-5 w-(--cell-width) items-center justify-center text-xs font-normal text-kumo-subtle', classNames?.weekday)} scope="col">{weekday}</th>
        {/each}
      </tr>
    </thead>
    <tbody class={cn('rdp-weeks', getAnimationClass('weeks', 'enter'))}>
      {#each weeks as week (week[0].toISOString())}
        <tr class="rdp-week mt-2 flex">
          {#each week as day (day.toISOString())}
            {@const outside = day.getMonth() !== visibleMonth.getMonth()}
            {@const dayDisabled = isDisabled(day)}
            {@const dayHidden = isHidden(day) || (outside && !(showOutsideDays ?? numberOfMonths === 1))}
            <td
              class={cn(
                'rdp-day relative flex h-(--cell-size) w-(--cell-width) justify-center p-0 text-center data-selected:first-of-type:rounded-s-md data-selected:last-of-type:rounded-e-md data-range-start:data-range-end:bg-none',
                outside && 'rdp-outside',
                dayHidden && 'rdp-hidden invisible',
                isSameDay(day, today) && 'rdp-today',
                isSelected(day) && 'rdp-selected',
                dayDisabled && 'rdp-disabled',
                isRangeStart(day) && 'rdp-range_start bg-linear-to-r from-transparent from-50% to-kumo-fill to-50% last-of-type:bg-none rtl:bg-linear-to-l',
                isRangeMiddle(day) && 'rdp-range_middle bg-kumo-fill',
                isRangeEnd(day) && 'rdp-range_end bg-linear-to-l from-transparent from-50% to-kumo-fill to-50% first-of-type:bg-none rtl:bg-linear-to-r',
                !dayDisabled && 'rdp-focusable',
                classNames?.day
              )}
              data-day={day.toISOString()}
              data-selected={isSelected(day) || isRangeMiddle(day) || undefined}
              data-disabled={dayDisabled || undefined}
              data-outside={outside || undefined}
              data-today={isSameDay(day, today) || undefined}
              data-range-start={isRangeStart(day) || undefined}
              data-range-middle={isRangeMiddle(day) || undefined}
              data-range-end={isRangeEnd(day) || undefined}
            >
              {#if !dayHidden}
                <button
                  type="button"
                  class={cn('rdp-day_button', dayButtonClassName, classNames?.day_button)}
                  disabled={dayDisabled}
                  aria-label={day.toLocaleDateString(locale, { dateStyle: 'full' })}
                  aria-pressed={isSelected(day)}
                  onclick={() => handleDayClick(day)}
                >
                  {day.getDate()}
                </button>
              {/if}
            </td>
          {/each}
        </tr>
      {/each}
    </tbody>
  </table>
{/snippet}

{#if sdkCalendar}
  <Calendar
    controller={calendar}
    {mode}
    months={visibleMonths.length}
    bind:value={() => sdkValue, () => {}}
    bind:month={() => sdkMonth, () => {}}
    {locale}
    fixedWeeks
    weekStartsOn={0}
    onValueChange={updateCalendarValue}
    onMonthChange={next => updateMonth(fromISODate(`${next}-01`))}
  >
    {#snippet render({ props })}
      <div {...props} class={rootClass} data-nav-layout={navLayout} {...rest}>
        {@render calendarContent()}
      </div>
    {/snippet}
  </Calendar>
{:else}
  <div class={rootClass} data-nav-layout={navLayout} data-mode={mode} {...rest}>
    {@render calendarContent()}
  </div>
{/if}
