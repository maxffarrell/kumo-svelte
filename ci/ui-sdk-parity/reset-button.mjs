import assert from 'node:assert/strict';
import { expect } from '@playwright/test';

export async function clickReset(form, {
  cancel, controls, value, data, attribute = 'aria-checked', buttonName = 'Reset controls',
}) {
  const button = form.getByRole('button', { name: buttonName, exact: true });
  const elements = await Promise.all(controls.map(([locator]) => locator.elementHandle()));
  await form.evaluate((el, { cancel, elements, attribute }) => {
    // This unsubmitted native input proves whether the browser's reset default ran.
    const sentinel = document.createElement('input');
    sentinel.type = 'text';
    sentinel.hidden = true;
    sentinel.defaultValue = 'default';
    sentinel.value = 'changed';
    el.append(sentinel);
    delete el.dataset.resetSamples;
    el.addEventListener('reset', event => {
      if (cancel) event.preventDefault();
      const sample = () => ({
        trusted: event.isTrusted,
        canceled: event.defaultPrevented,
        sentinel: sentinel.value,
        value: el.querySelector(':scope > output').textContent.trim(),
        states: elements.map(control => control.getAttribute(attribute)),
        focused: document.activeElement === el.querySelector('button[type=reset]'),
        data: [...new FormData(el)],
      });
      // A microtask inside this trusted event can run before the default action.
      // Capture the first queued task after dispatch, then the following frame.
      setTimeout(() => {
        const afterDispatch = sample();
        requestAnimationFrame(() => {
          el.dataset.resetSamples = JSON.stringify([afterDispatch, sample()]);
          sentinel.remove();
        });
      }, 0);
    }, { once: true });
  }, { cancel, elements, attribute });
  await button.click();
  await expect(form).toHaveAttribute('data-reset-samples', /.+/);
  const samples = JSON.parse(await form.getAttribute('data-reset-samples'));
  const expected = {
    trusted: true, canceled: cancel, sentinel: cancel ? 'changed' : 'default',
    value, states: controls.map(([, state]) => state), focused: true, data,
  };
  assert.deepEqual(samples, [expected, expected]);
  await expect(button).toBeFocused();
}
