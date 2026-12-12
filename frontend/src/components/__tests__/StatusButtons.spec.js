import { mount } from '@vue/test-utils';
import { describe, it, expect } from 'vitest';
import StatusButtons from '../StatusButtons.vue';

function show(status) {
  return mount(StatusButtons, {
    props: { order: { id: 1, orderId: 'ORD-0001', status } },
  });
}

describe('StatusButtons', () => {
  it('leaves the buttons enabled while the order is open', () => {
    const buttons = show('Pending').findAll('button');
    buttons.forEach((button) => expect(button.attributes('disabled')).toBeUndefined());
  });

  it('disables the buttons when completed, but keeps the checkbox usable', () => {
    const wrapper = show('Completed');
    wrapper.findAll('button').forEach((button) => expect(button.attributes('disabled')).toBeDefined());

    const checkbox = wrapper.find('input[type="checkbox"]');
    expect(checkbox.element.checked).toBe(true);
    expect(checkbox.attributes('disabled')).toBeUndefined();
  });

  it('asks for In Progress when the checkbox is unticked', async () => {
    const wrapper = show('Completed');
    await wrapper.find('input[type="checkbox"]').setValue(false);
    expect(wrapper.emitted('change')[0]).toEqual(['In Progress']);
  });
});
