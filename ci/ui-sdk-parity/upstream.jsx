import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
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
  return (
    <main style={{ margin: 24, width: 440, fontFamily: 'sans-serif' }}>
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
