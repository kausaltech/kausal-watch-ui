import { type JSX, createContext, useContext } from 'react';

import { useTheme } from '@emotion/react';
import type { Theme } from '@emotion/react';
import styled from '@emotion/styled';

import { useTranslations } from 'next-intl';
import Highlighter from 'react-highlight-words';
import Select, {
  type AriaLiveMessages,
  type ClearIndicatorProps,
  type DropdownIndicatorProps,
  type GroupBase,
  type MultiValueProps,
  type NoticeProps,
  type OnChangeValue,
  type OptionProps,
  type Props as ReactSelectProps,
  type Theme as SelectTheme,
  type StylesConfig,
  type ValueContainerProps,
  components,
} from 'react-select';

import { useHydrated } from '@/common/hooks/use-hydrated';
import { Label as BSLabel, FormGroup } from '@/components/common/FormControls';
import Icon from '@/components/common/Icon';
import PopoverTip from '@/components/common/PopoverTip';

/** Accessible name of the clear button, from the select's label */
const ClearLabelContext = createContext<string | undefined>(undefined);

const Label = styled(BSLabel)`
  font-weight: ${(props) => props.theme.formLabelFontWeight};
  line-height: ${(props) => props.theme.lineHeightSm};
`;

const TooltipWrapper = styled.span`
  white-space: nowrap; // Prevents the tooltip from wrapping
`;

const DropdownItem = styled.div`
  display: flex;
  margin-left: 0.5rem;

  .search-found {
    padding: 0;
    background-color: transparent;
    font-weight: ${(props) => props.theme.fontWeightBold};
  }
`;

const SelectedMark = styled(Icon.Check)`
  flex-shrink: 0;
  align-self: center;
  margin: 0 0.75rem 0 auto;
`;

const DropdownIndent = styled.div`
  border-left: 2px solid ${({ theme }) => theme.graphColors.grey030};
  margin: 0 0.75rem 0 0;
`;

const DropdownLabel = styled.div<{ $primary: boolean }>`
  margin: 0.75rem 0;
  font-size: ${({ $primary, theme }) => ($primary ? theme.fontSizeMd : theme.fontSizeBase)};
  line-height: ${(props) => props.theme.lineHeightSm};
`;

function getSelectStyles<Multi extends boolean>(
  theme: Theme,
  multi: Multi,
  size: string = ''
): StylesConfig<SelectDropdownOption, Multi> {
  const suffix = size ? `-${size}` : '';
  const inputHeight =
    `calc((${theme.inputLineHeight}*${theme.fontSizeBase}) +` +
    ` (${theme.inputPaddingY}*2) + (${theme.inputBorderWidth}*2))`;

  const styles: StylesConfig<SelectDropdownOption, Multi> = {
    control: (provided, { isDisabled, isFocused }) => ({
      ...provided,
      backgroundColor: `var(--bs-select${isDisabled ? '-disabled' : ''}-bg)`,
      borderColor: isDisabled
        ? theme.graphColors.grey050
        : isFocused
          ? theme.inputBtnFocusColor
          : theme.themeColors.dark,
      borderWidth: theme.inputBorderWidth,
      borderRadius: theme.inputBorderRadius,
      lineHeight: theme.inputLineHeight,
      fontSize: `var(--bs-select-font-size${suffix})`,
      fontWeight: 'var(--bs-select-font-weight)',
      minHeight: inputHeight,
      ':hover': {
        borderColor: theme.themeColors.dark,
      },
      boxShadow: isFocused ? '0 0 0 0.25rem #4e80a6' : 'inherit',
    }),
    singleValue: ({ marginLeft, marginRight, ...provided }, { isDisabled }) => ({
      ...provided,
      maxWidth: `${multi ? '80%' : '100%'}`,
      color: `var(--bs-select${isDisabled ? '-disabled' : ''}-color)`,
    }),
    valueContainer: (provided) => ({
      ...provided,
      padding:
        `calc(var(--bs-select-padding-y${suffix})) ` + `calc(var(--bs-select-padding-x${suffix}))`,
    }),
    dropdownIndicator: () => ({
      height: '100%',
      width: 'var(--bs-select-indicator-padding)',
      backgroundImage: 'var(--bs-select-indicator)',
      backgroundRepeat: 'no-repeat',
      backgroundPosition: `right var(--bs-select-padding-x) center`,
      backgroundSize: 'var(--bs-select-bg-size)',
    }),
    input: ({ margin, paddingTop, paddingBottom, ...provided }) => ({
      ...provided,
    }),
    option: (provided, state) => {
      const { isSelected, isFocused } = state;
      const ret = {
        ...provided,
        color: isSelected
          ? theme.themeColors.white
          : isFocused
            ? theme.themeColors.black
            : theme.themeColors.black,
        backgroundColor: isSelected
          ? theme.graphColors.grey080
          : isFocused
            ? theme.graphColors.grey010
            : theme.inputBg,
        margin: 0,
        padding: 0,
        // Mark keyboard focus with an outline too, not only a light background
        outline: isFocused
          ? `2px solid ${isSelected ? theme.themeColors.white : theme.themeColors.dark}`
          : undefined,
        outlineOffset: '-2px',
        // Forced colors drop backgrounds: mark the selected option with system colours
        '@media (forced-colors: active)': isSelected
          ? ({
              forcedColorAdjust: 'none',
              backgroundColor: 'Highlight',
              color: 'HighlightText',
            } as const)
          : {},
      };
      return ret;
    },
    menu: (provided) => ({
      ...provided,
      marginTop: 0,
      marginBottom: 0,
      borderRadius: theme.inputBorderRadius,
    }),
    multiValue: (provided) => ({
      ...provided,
      margin: `calc(var(--bs-select-padding-y${suffix})/2) calc(var(--bs-select-padding-x${suffix})/2)`,
    }),
    clearIndicator: ({ padding, ...provided }) => ({
      ...provided,
      alignItems: 'center',
      justifyContent: 'center',
      height: '100%',
      width: 'var(--bs-select-indicator-padding)',
    }),
    multiValueLabel: ({ padding, paddingLeft, fontSize, ...provided }) => ({
      ...provided,
      padding: `0 var(--bs-select-padding-y${suffix})`,
      whiteSpace: 'normal',
    }),
    placeholder: (provided) => ({
      ...provided,
      color: theme.graphColors.grey070,
    }),
    noOptionsMessage: (provided) => ({
      ...provided,
      color: theme.graphColors.grey070,
    }),
  };
  return styles;
}

function IndicatorSeparator() {
  return null;
}

function DropdownIndicator<Multi extends boolean>(
  props: DropdownIndicatorProps<SelectDropdownOption, Multi>
) {
  return (
    <components.DropdownIndicator {...props}>
      <span></span>
    </components.DropdownIndicator>
  );
}

/**
 * react-select's clear indicator only reacts to the mouse. This one is also a
 * button that keyboard users can reach and press.
 */
function ClearIndicator<Multi extends boolean>(
  props: ClearIndicatorProps<SelectDropdownOption, Multi>
) {
  const { clearValue, selectProps, innerProps } = props;
  const clearLabel = useContext(ClearLabelContext);
  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    // Keep react-select's own key handling (Space opens the menu) out of it
    e.preventDefault();
    e.stopPropagation();
    clearValue();
    // The button goes away with the value, so move focus back to the input
    if (selectProps.inputId) document.getElementById(selectProps.inputId)?.focus();
  };
  return (
    <components.ClearIndicator
      {...props}
      innerProps={{
        ...innerProps,
        'aria-hidden': undefined,
        role: 'button',
        tabIndex: 0,
        'aria-label': clearLabel,
        onKeyDown: handleKeyDown,
      }}
    />
  );
}

function getSelectTheme(theme: SelectTheme) {
  const ret: SelectTheme = {
    ...theme,
    colors: {
      ...theme.colors,
      primary: 'var(--bs-light)',
      danger: 'var(--bs-danger)',
    },
  };
  return ret;
}

const CountContainer = styled.span`
  opacity: 0.5;
  font-style: italic;
  margin: 0 0.4em;
`;

const Counter = ({ count }: { count: number }) => <CountContainer> + {count}</CountContainer>;

const ValueContainer = <Multi extends boolean>(
  props: ValueContainerProps<SelectDropdownOption, Multi>
) => {
  const { children, ...rest } = props;
  const [firstChild, ...remainingChildren] = children as React.ReactNode[];
  const realChildren =
    Array.isArray(firstChild) && firstChild.length > 1
      ? [
          firstChild[0],
          <Counter key="remaining-option-count" count={firstChild.length - 1} />,
          ...remainingChildren,
        ]
      : children;
  return <components.ValueContainer {...rest}>{realChildren}</components.ValueContainer>;
};

const MultiValue = <Multi extends boolean>(props: MultiValueProps<SelectDropdownOption, Multi>) => {
  const { data, ...rest } = props;
  const newData = {
    id: '__combined__',
    label: props.getValue()[0].label,
    indent: Math.min(...props.getValue().map((v) => v.indent ?? 0)),
  };
  return <components.SingleValue data={newData} {...rest}></components.SingleValue>;
};

const Option = <Multi extends boolean>(props: OptionProps<SelectDropdownOption, Multi>) => {
  const { data, children, options } = props;
  const indent = data.indent ?? 0;
  const isHierarchical: boolean = options.some((o) => 'indent' in o && (o.indent ?? 0) > 0);
  const indents: JSX.Element[] = [];
  for (let i = 0; i < indent; i++) {
    indents.push(<DropdownIndent key={`indent-${i}`} />);
  }
  return (
    <components.Option {...props}>
      <DropdownItem>
        {indents}
        <DropdownLabel $primary={isHierarchical && indent == 0}>{children}</DropdownLabel>
        {/* Selected is shown with more than colour */}
        {props.isSelected && <SelectedMark color="currentColor" />}
      </DropdownItem>
    </components.Option>
  );
};

// A listbox may only contain options, so the message is a disabled one
const NoOptionsMessage = <Multi extends boolean>(
  props: NoticeProps<SelectDropdownOption, Multi>
) => (
  <components.NoOptionsMessage
    {...props}
    innerProps={{ ...props.innerProps, role: 'option', 'aria-disabled': true }}
  />
);

const getCustomComponents = (isMulti: boolean) =>
  Object.assign(
    { ClearIndicator, DropdownIndicator, IndicatorSeparator, NoOptionsMessage, Option },
    isMulti ? { ValueContainer, MultiValue } : {}
  );

export interface SelectDropdownOption {
  id: string;
  label: string;
  indent?: number;
}

type SelectDropdownProps<Multi extends boolean> = Omit<
  ReactSelectProps<SelectDropdownOption, Multi>,
  'isMulti' | 'value' | 'onChange'
> & {
  id: string;
  label?: string;
  size?: string;
  helpText?: string;
  invert?: boolean;
  isMulti: Multi;
  value: OnChangeValue<SelectDropdownOption, Multi>;
  onChange: (option: OnChangeValue<SelectDropdownOption, Multi>) => void;
};

type SelectAriaLiveMessages<Multi extends boolean> = AriaLiveMessages<
  SelectDropdownOption,
  Multi,
  GroupBase<SelectDropdownOption>
>;

/** "2 of 5" position of `item`, as react-select announces it; null when unknown. */
function getPosition(items: readonly unknown[] | undefined, item: unknown) {
  return items?.length ? { index: items.indexOf(item) + 1, total: items.length } : null;
}

/**
 * react-select hard-codes its menu notices and screen-reader announcements in
 * English. These follow its defaults, but come from our message files.
 */
function useSelectMessages<Multi extends boolean>(label: string | undefined) {
  const t = useTranslations();

  const ariaLiveMessages: SelectAriaLiveMessages<Multi> = {
    guidance: (props) => {
      switch (props.context) {
        case 'menu':
          return t('select-guidance-menu', { tabSelects: String(props.tabSelectsValue) });
        case 'input':
          return props.isInitialFocus
            ? t('select-guidance-input', {
                label: props['aria-label'] ?? label ?? t('select-field'),
                searchable: String(props.isSearchable),
                multi: String(props.isMulti),
              })
            : '';
        case 'value':
          return t('select-guidance-value');
        default:
          return '';
      }
    },
    onChange: ({ action, label = '', labels, isDisabled }) => {
      switch (action) {
        case 'deselect-option':
        case 'pop-value':
        case 'remove-value':
          return t('select-option-deselected', { label });
        case 'clear':
          return t('select-options-cleared');
        case 'initial-input-focus':
          return t('select-options-selected', { count: labels.length, labels: labels.join(', ') });
        case 'select-option':
          return isDisabled
            ? t('select-option-disabled', { label })
            : t('select-option-selected', { label });
        default:
          return '';
      }
    },
    onFocus: (props) => {
      const { context, focused, label = '', isDisabled, isSelected, isAppleDevice } = props;
      if (context === 'value') {
        const position = getPosition(props.selectValue, focused);
        return position ? t('select-value-focused', { label, ...position }) : '';
      }
      // Like react-select, only announce menu options on Apple devices; other
      // screen readers read the focused option out themselves.
      const position = getPosition(props.options, focused);
      if (!isAppleDevice || !position) return '';
      return t('select-option-focused', {
        label,
        selected: String(isSelected),
        disabled: String(isDisabled),
        ...position,
      });
    },
    onFilter: ({ inputValue, resultsMessage }) =>
      inputValue
        ? t('select-results-for-term', { results: resultsMessage, query: inputValue })
        : `${resultsMessage}.`,
  };

  return {
    ariaLiveMessages,
    noOptionsMessage: () => t('select-no-options'),
    loadingMessage: () => t('select-loading'),
    screenReaderStatus: ({ count }: { count: number }) => t('select-results-available', { count }),
  };
}

// Keep the theme hooks alongside react-select's prefix and any caller-supplied classes.
function getSelectClassNames<Multi extends boolean>(
  classNames: ReactSelectProps<SelectDropdownOption, Multi>['classNames']
): ReactSelectProps<SelectDropdownOption, Multi>['classNames'] {
  return {
    ...classNames,
    control: (state) =>
      ['kausal-select__control', classNames?.control?.(state)].filter(Boolean).join(' '),
    menu: (state) => ['kausal-select__menu', classNames?.menu?.(state)].filter(Boolean).join(' '),
    option: (state) =>
      ['kausal-select__option', classNames?.option?.(state)].filter(Boolean).join(' '),
  };
}

function SelectDropdown<Multi extends boolean>(props: SelectDropdownProps<Multi>) {
  const { size, id, label, value, onChange, helpText, invert, isMulti, classNames, ...rest } =
    props;
  const theme = useTheme();
  const t = useTranslations();
  const selectMessages = useSelectMessages<Multi>(label);
  const styles = getSelectStyles(theme, isMulti, size);
  const hydrated = useHydrated();

  /* Do not wrap the tooltip icon on a new line alone */
  /* Join it with the last word of the label instead */
  /* TODO: Make this a part of the label/PopoverTip component */
  const labelLastWord = label?.split(' ').pop();
  const labelText = helpText ? label?.slice(0, label.length - (labelLastWord?.length ?? 0)) : label;
  const tooltipElement = helpText ? (
    <TooltipWrapper>
      {labelLastWord}
      <PopoverTip content={helpText} identifier={id} invert={invert} />
    </TooltipWrapper>
  ) : null;

  return (
    <FormGroup>
      {label && (
        <Label for={id}>
          {labelText}
          {tooltipElement}
        </Label>
      )}

      {/* Select doesn't support SSR */}
      {hydrated && (
        <ClearLabelContext.Provider
          value={label ? `${t('filter-clear')}: ${label}` : t('filter-clear')}
        >
          <Select<SelectDropdownOption, Multi>
            inputId={id}
            isMulti={isMulti}
            components={getCustomComponents(isMulti)}
            theme={getSelectTheme}
            value={value}
            styles={styles}
            classNames={getSelectClassNames(classNames)}
            getOptionLabel={(option) => option.label}
            getOptionValue={(option) => option.id}
            {...selectMessages}
            formatOptionLabel={(option, meta) => {
              const { inputValue } = meta;
              const { label } = option;

              return (
                <Highlighter
                  highlightClassName="search-found"
                  searchWords={[inputValue]}
                  textToHighlight={label}
                />
              );
            }}
            onChange={(selection) => onChange(selection)}
            {...rest}
          />
        </ClearLabelContext.Provider>
      )}
    </FormGroup>
  );
}
export default SelectDropdown;
