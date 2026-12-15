import { ThemeProvider } from '@emotion/react';

import {
  activeGoalVar,
  activeScenarioVar,
  showSettingsPanelVar,
  yearRangeVar,
} from '@common/apollo/paths-cache';

import type { GetInstanceContextQuery } from '@/common/__generated__/paths/graphql';
import SettingsPanelFull from '@/components/paths/toolbar/SettingsPanelFull';
import PathsProvider from '@/components/providers/PathsProvider';
import { act, fireEvent, render, screen } from '@/tests/test-utils';
import { useYearRange } from '@/utils/paths/hooks/usePathsSettings';

jest.mock('@/components/paths/ScenarioSelector', () => () => null);
jest.mock('@/components/paths/toolbar/GoalOutcomeBar', () => () => null);

function model(id: string, targetYear = 2040): GetInstanceContextQuery {
  return {
    __typename: 'Query',
    instance: {
      __typename: 'InstanceType',
      id,
      defaultLanguage: 'en',
      supportedLanguages: ['en'],
      minimumHistoricalYear: 2000,
      referenceYear: 2000,
      targetYear,
      modelEndYear: 2050,
      features: {
        __typename: 'InstanceFeaturesType',
        baselineVisibleInGraphs: false,
        hideNodeDetails: false,
        maximumFractionDigits: null,
        showSignificantDigits: null,
      },
      goals: [],
    },
    availableNormalizations: [],
    scenarios: [],
  };
}

function CurrentRange() {
  const [start, end] = useYearRange();
  return (
    <output>
      {start}-{end}
    </output>
  );
}

function panel(instance: GetInstanceContextQuery, allowHidingSettingsPanel = true) {
  return (
    <ThemeProvider
      theme={(theme) => ({
        ...theme,
        settings: {
          ...theme.settings,
          paths: {
            ...theme.settings.paths,
            allowHidingSettingsPanel,
            disableScenarioEditing: false,
          },
        },
      })}
    >
      <PathsProvider instance={instance}>
        <CurrentRange />
        <SettingsPanelFull />
      </PathsProvider>
    </ThemeProvider>
  );
}

describe('Paths settings', () => {
  afterEach(() => {
    showSettingsPanelVar(false);
    activeGoalVar(null);
    activeScenarioVar(null);
    yearRangeVar(null!);
  });

  it('resets expansion on hide or model change, retaining the range on the same model', () => {
    const { rerender } = render(panel(model('first')));
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument();

    act(() => {
      showSettingsPanelVar(true);
    });
    fireEvent.click(screen.getByRole('button', { name: 'Expand settings' }));
    expect(screen.getByRole('button', { name: 'Hide settings' })).toBeInTheDocument();

    act(() => {
      yearRangeVar([2005, 2035]);
    });
    expect(screen.getByRole('slider', { name: 'Reference year' })).toHaveAttribute(
      'aria-valuenow',
      '2005'
    );
    act(() => {
      showSettingsPanelVar(false);
    });
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument();

    rerender(panel(model('first'), false));
    expect(screen.getByRole('button', { name: '2005–2035' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Expand settings' }));
    rerender(panel(model('second', 2030), false));
    expect(screen.getByRole('button', { name: '2000–2030' })).toBeInTheDocument();
  });

  it('edits a controlled range without writing back on mount or locking the start thumb while editing', () => {
    render(panel(model('editable'), false));
    const initial = yearRangeVar();
    fireEvent.click(screen.getByRole('button', { name: 'Expand settings' }));
    expect(yearRangeVar()).toBe(initial);
    expect(screen.getAllByRole('slider')).toHaveLength(1);

    fireEvent.click(screen.getByRole('button', { pressed: true }));
    const start = screen.getByRole('slider', { name: 'Reference year' });
    fireEvent.keyDown(start, { key: 'ArrowRight' });
    expect(yearRangeVar()).toEqual([2001, 2040]);
    fireEvent.click(screen.getByRole('button', { pressed: false }));
    expect(yearRangeVar()).toEqual([2000, 2040]);
    fireEvent.keyDown(screen.getByRole('slider', { name: 'Target year' }), { key: 'ArrowLeft' });
    expect(yearRangeVar()).toEqual([2000, 2039]);
    fireEvent.click(screen.getByRole('button', { name: 'Hide settings' }));
    expect(screen.getByRole('button', { name: '2000–2039' })).toBeInTheDocument();
  });

  it('unlocks a reference year without changing dates and keeps the range ordered on reset', () => {
    const instance = model('earlier-history');
    instance.instance.referenceYear = 2010;
    render(panel(instance, false));
    act(() => {
      yearRangeVar([2010, 2040]);
    });
    fireEvent.click(screen.getByRole('button', { name: 'Expand settings' }));
    fireEvent.click(screen.getByRole('button', { pressed: true }));
    expect(yearRangeVar()).toEqual([2010, 2040]);
    act(() => {
      yearRangeVar([2000, 2005]);
    });
    fireEvent.click(screen.getByRole('button', { pressed: false }));
    expect(yearRangeVar()).toEqual([2010, 2010]);
    fireEvent.keyDown(screen.getByRole('slider'), { key: 'ArrowLeft' });
    expect(yearRangeVar()).toEqual([2010, 2010]);
  });

  it('temporarily uses the model span for fixed years without erasing the selection', () => {
    render(panel(model('fixed'), false));
    act(() => {
      yearRangeVar([2010, 2030]);
      activeGoalVar({
        id: 'fixed-years',
        label: null,
        default: false,
        disabled: false,
        dimensions: [],
        separateYears: [2000, 2015],
      });
    });
    expect(screen.getByRole('status')).toHaveTextContent('2000-2050');
    expect(screen.getByRole('button', { name: '-' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Expand settings' }));
    expect(screen.getByText('2000, 2015')).toBeInTheDocument();
    expect(screen.queryByRole('slider')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Hide settings' }));
    act(() => {
      activeGoalVar(null);
    });
    expect(screen.getByRole('button', { name: '2010–2030' })).toHaveAttribute(
      'aria-expanded',
      'false'
    );
  });
});
