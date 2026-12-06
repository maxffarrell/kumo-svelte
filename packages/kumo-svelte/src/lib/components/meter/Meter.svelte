<script lang="ts" module>
  /** Meter variant definitions (currently empty, reserved for future additions). */
  export const KUMO_METER_VARIANTS = {} as const;

  export const KUMO_METER_DEFAULT_VARIANTS = {} as const;

  export interface KumoMeterVariantsProps {}

  export function meterVariants(_props: KumoMeterVariantsProps = {}) {
    return 'flex w-full flex-col gap-2';
  }
</script>

<script lang="ts">
  import { Meter as SDKMeter, MeterIndicator, MeterLabel, MeterTrack, MeterValue } from '@ui-sdk/svelte/meter';
  import { cn } from '#lib/utils/cn.js';

  interface Props extends KumoMeterVariantsProps {
    class?: string;
    value?: number;
    min?: number;
    max?: number;
    customValue?: string;
    label: string;
    showValue?: boolean;
    trackClassName?: string;
    indicatorClassName?: string;
    [key: string]: unknown;
  }

  let {
    class: className,
    value = 0,
    min = 0,
    max = 100,
    customValue,
    label,
    showValue = true,
    trackClassName,
    indicatorClassName,
    ...rest
  }: Props = $props();

</script>

<SDKMeter
  class={cn('flex w-full flex-col gap-2', className)}
  {value}
  {min}
  {max}
  getValueLabel={(_, { formatted }) => customValue ?? formatted}
  {...rest}
>
  <div class="flex items-center justify-between gap-4">
    <MeterLabel class="text-xs text-kumo-subtle">{label}</MeterLabel>
    {#if customValue}
      <MeterValue class="text-sm font-medium text-kumo-default tabular-nums">{customValue}</MeterValue>
    {:else if showValue}
      <MeterValue class="text-sm font-medium text-kumo-default tabular-nums" />
    {/if}
  </div>
  <MeterTrack class={cn('relative h-2 w-full overflow-hidden rounded-full bg-kumo-fill', trackClassName)}>
    <MeterIndicator
      class={cn(
        'absolute inset-y-0 left-0 rounded-full bg-linear-to-r from-kumo-brand via-kumo-brand to-kumo-brand transition-[width] duration-300 ease-out',
        indicatorClassName
      )}
    />
  </MeterTrack>
</SDKMeter>
