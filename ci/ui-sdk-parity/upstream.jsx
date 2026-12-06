import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Collapsible } from '@cloudflare/kumo/components/collapsible';
import { Checkbox } from '@cloudflare/kumo/components/checkbox';
import { Radio } from '@cloudflare/kumo/components/radio';
import { Meter } from '@cloudflare/kumo/components/meter';
import { Switch } from '@cloudflare/kumo/components/switch';
import { Tabs } from '@cloudflare/kumo/components/tabs';
import '@cloudflare/kumo/styles/standalone';

const items = [
  { value: 'one', label: 'Overview' },
  { value: 'two', label: 'Activity' },
  { value: 'three', label: 'Longer settings' }
];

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
    </form>
  );
}

function Fixture() {
  const [checked, setChecked] = useState(false);
  const [reading, setReading] = useState(30);
  const [choice, setChoice] = useState(false);
  const [group, setGroup] = useState(['email']);
  return (
    <main style={{ margin: 24, width: 440, fontFamily: 'sans-serif' }}>
      <section data-case="collapsible">
        <Collapsible.Root>
          <Collapsible.DefaultTrigger>Details</Collapsible.DefaultTrigger>
          <Collapsible.DefaultPanel hiddenUntilFound><a href="#details">More information</a></Collapsible.DefaultPanel>
        </Collapsible.Root>
        <Collapsible.Root disabled>
          <Collapsible.DefaultTrigger disabled>Unavailable details</Collapsible.DefaultTrigger>
          <Collapsible.DefaultPanel hiddenUntilFound>Not available</Collapsible.DefaultPanel>
        </Collapsible.Root>
      </section>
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
