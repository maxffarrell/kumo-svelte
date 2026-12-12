<script lang="ts">
  import { Pagination as SDKPagination, createPaginationController } from '@ui-sdk/svelte/pagination';
  import CaretDoubleLeft from 'phosphor-svelte/lib/CaretDoubleLeft';
  import CaretDoubleRight from 'phosphor-svelte/lib/CaretDoubleRight';
  import CaretLeft from 'phosphor-svelte/lib/CaretLeft';
  import CaretRight from 'phosphor-svelte/lib/CaretRight';
  import { InputGroup, InputGroupButton, InputGroupInput } from '#lib/components/input-group/index.js';
  import { Select } from '#lib/components/select/index.js';
  import { cn } from '#lib/utils/cn.js';
  import { clamp, getPaginationContext } from './context';

  type Controls = 'full' | 'simple';
  type PageSelector = 'input' | 'dropdown';

  interface Props {
    controls?: Controls;
    pageSelector?: PageSelector;
    class?: string;
    [key: string]: unknown;
  }

  let { controls = 'full', pageSelector = 'input', class: className, ...rest }: Props = $props();
  const context = getPaginationContext();
  const pagination = createPaginationController();
  const hasKnownTotal = $derived(context.totalCount !== undefined);
  const isUnknownTotal = $derived(!hasKnownTotal && context.hasNextPage !== undefined);
  const showFullControls = $derived(controls === 'full' && !isUnknownTotal);
  const isNextDisabled = $derived(
    hasKnownTotal ? context.page >= context.maxPage : context.hasNextPage !== true
  );
  const pageOptions = $derived(
    Array.from({ length: context.maxPage }, (_, index) => {
      const page = index + 1;
      return { label: String(page), value: page };
    })
  );

  function commitPage(nextPage: number) {
    const clamped = hasKnownTotal
      ? clamp(nextPage, 1, context.maxPage)
      : Math.max(nextPage, 1);
    applyPage(clamped);
  }

  function applyPage(page: number) {
    context.setPage(page);
    context.setEditingPage(String(page));
  }

  function step(direction: 'first' | 'previous' | 'next' | 'last', fallback: number) {
    if (hasKnownTotal && pagination.getPage() === context.page && pagination[direction]()) return;
    commitPage(fallback);
  }

  function commitEditingPage() {
    const draft = context.editingPage.trim();
    if (!/^\d+$/.test(draft)) { context.setEditingPage(String(context.page)); return; }
    commitPage(Number(draft));
  }

</script>

{#snippet controlsGroup()}
  <InputGroup focusMode="individual">
    {#if showFullControls}
      <InputGroupButton
        variant="secondary"
        aria-label={context.labels.firstPage}
        disabled={context.page <= 1}
        onclick={() => step('first', 1)}
      >
        <CaretDoubleLeft class="size-4" />
      </InputGroupButton>
    {/if}
    <InputGroupButton
      variant="secondary"
      aria-label={context.labels.previousPage}
      disabled={context.page <= 1}
      onclick={() => step('previous', context.page - 1)}
    >
      <CaretLeft class="size-4" />
    </InputGroupButton>
    {#if showFullControls}
      {#if pageSelector === 'dropdown'}
        <Select
          aria-label={context.labels.pageNumber}
          class="rounded-none ring-kumo-hairline"
          contentClass="max-h-56"
          value={context.page}
          options={pageOptions}
          onValueChange={(nextPage) => applyPage(Number(nextPage))}
        />
      {:else}
        <InputGroupInput
          style="width: 50px"
          class="text-center"
          aria-label={context.labels.pageNumber}
          value={context.editingPage}
          onValueChange={(nextValue: string) => context.setEditingPage(nextValue)}
          onblur={commitEditingPage}
          onkeydown={(event: KeyboardEvent) => {
            if (event.key === 'Enter') commitEditingPage();
          }}
          autocomplete="off"
          data-1p-ignore
          data-lpignore="true"
          data-form-type="other"
        />
      {/if}
    {/if}
    <InputGroupButton
      variant="secondary"
      aria-label={context.labels.nextPage}
      disabled={isNextDisabled}
      onclick={() => step('next', context.page + 1)}
    >
      <CaretRight class="size-4" />
    </InputGroupButton>
    {#if showFullControls}
      <InputGroupButton
        variant="secondary"
        aria-label={context.labels.lastPage}
        disabled={context.page >= context.maxPage}
        onclick={() => step('last', context.maxPage)}
      >
        <CaretDoubleRight class="size-4" />
      </InputGroupButton>
    {/if}
  </InputGroup>
{/snippet}

<div data-slot="pagination-controls" class={cn('grow flex flex-col items-end', className)} {...rest}>
  {#if hasKnownTotal}
    <SDKPagination
      page={context.page}
      pageCount={context.maxPage}
      controller={pagination}
      aria-label={context.labels.navigation}
      onPageChange={applyPage}
    >
      {@render controlsGroup()}
    </SDKPagination>
  {:else}
    <nav aria-label={context.labels.navigation}>
      {@render controlsGroup()}
    </nav>
  {/if}
</div>
