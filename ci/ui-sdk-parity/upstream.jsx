import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Checkbox } from '@cloudflare/kumo/components/checkbox';
import { Switch } from '@cloudflare/kumo/components/switch';
import { Tabs } from '@cloudflare/kumo/components/tabs';
import '@cloudflare/kumo/styles/standalone';

const items = [
  { value: 'one', label: 'Overview' },
  { value: 'two', label: 'Activity' },
  { value: 'three', label: 'Longer settings' }
];

function Fixture() {
  const [checked, setChecked] = useState(false);
  const [choice, setChoice] = useState(false);
  const [group, setGroup] = useState(['email']);
  return (
    <main style={{ margin: 24, width: 440, fontFamily: 'sans-serif' }}>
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
