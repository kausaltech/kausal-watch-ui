import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextIntlClientProvider } from 'next-intl';

import a11yMessages from '../../../locales/en/a11y.json';
import actionsMessages from '../../../locales/en/actions.json';
import commonMessages from '../../../locales/en/common.json';
import pathsMessages from '../../../locales/en/paths.json';
import SelectDropdown from '../../components/common/SelectDropdown';
import { render } from '../test-utils';

// Distinct from react-select's built-in English, so a pass proves the text
// comes from our message files.
const messages = {
  ...a11yMessages,
  ...actionsMessages,
  ...pathsMessages,
  ...commonMessages,
  'select-no-options': 'Aucune option',
  'select-results-available':
    '{count, plural, one {# résultat disponible} other {# résultats disponibles}}',
  'select-results-for-term': '{results} pour le terme de recherche {query}.',
};

const options = [
  { id: 'energy', label: 'Energy' },
  { id: 'transport', label: 'Transport' },
];

function renderDropdown(
  value: (typeof options)[number] | null = null,
  onChange: (value: unknown) => void = () => undefined
) {
  render(
    <NextIntlClientProvider locale="fr" messages={messages}>
      <SelectDropdown
        id="sector"
        label="Sector"
        isMulti={false}
        isClearable
        options={options}
        value={value}
        onChange={onChange}
      />
    </NextIntlClientProvider>
  );
}

describe('SelectDropdown', () => {
  it('keeps theme classes alongside the prefix and caller classes', async () => {
    const user = userEvent.setup();
    render(
      <NextIntlClientProvider locale="fr" messages={messages}>
        <SelectDropdown
          id="sector"
          label="Sector"
          isMulti={false}
          options={options}
          value={null}
          onChange={jest.fn()}
          classNamePrefix="sector"
          classNames={{
            control: ({ isFocused }) => (isFocused ? 'has-focus' : ''),
            menu: () => 'custom-menu',
            option: ({ data }) => data.id,
          }}
        />
      </NextIntlClientProvider>
    );

    const input = screen.getByLabelText('Sector');
    await user.click(input);
    expect(input.closest('.kausal-select__control')).toHaveClass('sector__control', 'has-focus');
    expect(screen.getByRole('listbox').closest('.kausal-select__menu')).toHaveClass(
      'sector__menu',
      'custom-menu'
    );
    expect(screen.getByRole('option', { name: 'Energy' })).toHaveClass(
      'kausal-select__option',
      'sector__option',
      'energy'
    );
  });

  it('shows the localized notice when no option matches', async () => {
    const user = userEvent.setup();
    renderDropdown();
    await user.type(screen.getByLabelText('Sector'), 'zzz');
    expect(await screen.findByText('Aucune option')).toBeInTheDocument();
  });

  it('announces filter results in the current locale', async () => {
    const user = userEvent.setup();
    renderDropdown();
    await user.type(screen.getByLabelText('Sector'), 'tr');
    expect(
      await screen.findByText('1 résultat disponible pour le terme de recherche tr.')
    ).toBeInTheDocument();
  });

  it('returns all selected options and clears a multi-select to an empty list', async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    render(
      <SelectDropdown
        id="sector"
        label="Sector"
        isMulti
        isClearable
        options={options}
        value={[options[0]]}
        onChange={onChange}
      />
    );

    await user.click(screen.getByLabelText('Sector'));
    await user.click(screen.getByRole('option', { name: 'Transport' }));
    expect(onChange).toHaveBeenLastCalledWith(options);
    await user.click(screen.getByRole('button', { name: 'Clear: Sector' }));
    expect(onChange).toHaveBeenLastCalledWith([]);
  });

  it('clears the value with the keyboard', async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    renderDropdown(options[0], onChange);
    await user.tab();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Clear: Sector' })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(onChange).toHaveBeenCalledWith(null);
    expect(screen.getByLabelText('Sector')).toHaveFocus();
  });
});
