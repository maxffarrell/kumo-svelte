import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import Checkbox from '../src/lib/components/checkbox/Checkbox.svelte';
import Switch from '../src/lib/components/switch/Switch.svelte';
import Tabs from '../src/lib/components/tabs/Tabs.svelte';
import { computeFileDiff, formatUnifiedPatch, parseUnifiedPatch } from '../src/blocks/artifacts/artifacts-diff';
import { findPaths } from '../src/blocks/artifacts/artifacts-utils';
import { parseDelimited } from '../src/blocks/artifacts/previews';

describe('Kumo 2.21 form controls', () => {
  for (const [role, Control] of [['checkbox', Checkbox], ['switch', Switch]] as const) {
    it(`validates and submits a ${role} in an external form`, async () => {
      const form = document.createElement('form');
      form.id = 'settings';
      document.body.append(form);
      try {
        render(Control, { name: 'alerts', form: 'settings', required: true, uncheckedValue: 'off', value: 'yes' });
        expect(form.checkValidity()).toBe(false);
        expect(new FormData(form).getAll('alerts')).toEqual(['off']);
        await userEvent.click(screen.getByRole(role));
        expect(form.checkValidity()).toBe(true);
        expect(new FormData(form).getAll('alerts')).toEqual(['yes']);
      } finally {
        form.remove();
      }
    });
    it(`keeps a read-only ${role} checked`, async () => {
      render(Control, { defaultChecked: true, readOnly: true, name: 'alerts' });
      const button = screen.getByRole(role);
      await userEvent.click(button);
      expect(button.getAttribute('aria-checked')).toBe('true');
    });
  }

  it('names the tab list and disables individual tabs', () => {
    render(Tabs, { 'aria-label': 'Sections', tabs: [{ label: 'Code', value: 'code' }, { label: 'Issues', value: 'issues', disabled: true }] });
    expect(screen.getByRole('tablist', { name: 'Sections' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Issues' }).hasAttribute('disabled')).toBe(true);
  });
});

describe('Artifacts', () => {
  it('round-trips changes through the diff engine', () => {
    const diff = computeFileDiff('hello\nold\n', 'hello\nnew\n');
    expect(parseUnifiedPatch(formatUnifiedPatch(diff))[0]).toMatchObject({ additions: 1, deletions: 1 });
  });
  it('handles quoted commas and fuzzy paths', () => {
    expect(parseDelimited('"a,b","a""b"', ',')).toEqual([['a,b', 'a"b']]);
    expect(findPaths(['src/index.ts', 'LICENSE'], 'idx')).toEqual(['src/index.ts']);
  });
});
