import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Select } from './Select';

const OPTIONS = [
  { value: 'beginner', label: 'Beginner' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' },
];

function renderSelect(value = 'beginner') {
  const onChange = vi.fn();
  render(<Select value={value} options={OPTIONS} onChange={onChange} ariaLabel="Difficulty" />);
  return { onChange, trigger: screen.getByRole('combobox') };
}

describe('Select', () => {
  it('shows the selected option and keeps the list closed initially', () => {
    const { trigger } = renderSelect();

    expect(trigger).toHaveTextContent('Beginner');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('opens on click and reports the chosen value', async () => {
    const user = userEvent.setup();
    const { onChange, trigger } = renderSelect();

    await user.click(trigger);
    expect(screen.getByRole('listbox')).toBeInTheDocument();

    await user.click(screen.getByRole('option', { name: /Advanced/ }));
    expect(onChange).toHaveBeenCalledWith('advanced');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('navigates with the arrow keys and commits with Enter', async () => {
    const user = userEvent.setup();
    const { onChange, trigger } = renderSelect();

    trigger.focus();
    await user.keyboard('{ArrowDown}'); // opens, active = selected (Beginner)
    await user.keyboard('{ArrowDown}'); // Intermediate
    await user.keyboard('{Enter}');

    expect(onChange).toHaveBeenCalledWith('intermediate');
  });

  it('closes on Escape without selecting', async () => {
    const user = userEvent.setup();
    const { onChange, trigger } = renderSelect();

    trigger.focus();
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('listbox')).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('marks the current value as selected for assistive tech', async () => {
    const user = userEvent.setup();
    const { trigger } = renderSelect('advanced');

    await user.click(trigger);
    expect(screen.getByRole('option', { name: /Advanced/ })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('option', { name: /Beginner/ })).toHaveAttribute('aria-selected', 'false');
  });

  it('jumps to an option when typing its first letters', async () => {
    const user = userEvent.setup();
    const { onChange, trigger } = renderSelect();

    trigger.focus();
    // Closed typeahead selects directly, matching native select behaviour.
    await user.keyboard('adv');
    expect(onChange).toHaveBeenCalledWith('advanced');
  });
});
