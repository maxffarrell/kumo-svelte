<script lang="ts">
  import '#lib/styles.css';
  import { onMount } from "svelte";
  let ready = $state(false);
  onMount(() => { ready = true; });
  import { Switch } from '#lib/components/switch/index.js';
  import { Tabs } from '#lib/components/tabs/index.js';

  const items = [
    { value: 'one', label: 'Overview' },
    { value: 'two', label: 'Activity' },
    { value: 'three', label: 'Longer settings' }
  ];
  let checked = $state(false);
</script>

<main data-ready={ready} style="margin: 24px; width: 440px; font-family: sans-serif">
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
