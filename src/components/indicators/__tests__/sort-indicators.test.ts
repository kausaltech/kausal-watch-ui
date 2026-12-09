import type { IndicatorListIndicator } from '../IndicatorList';
import { sortIndicators } from '../indicatorUtils';

const named = (name: string) =>
  ({
    id: name,
    name,
    organization: { name: 'City' },
    categories: [],
  }) as unknown as IndicatorListIndicator;

const names = (indicators: IndicatorListIndicator[]) => indicators.map((i) => i.name);

describe('sortIndicators', () => {
  const indicators = ['G1.10', 'G2 Heat', 'G1.2', 'G1.9', 'G1.1', 'G1 Total'].map(named);

  it('sorts numbers in names by value', () => {
    const sorted = sortIndicators([{ key: 'name', direction: 'asc' }], null, indicators, false);
    expect(names(sorted)).toEqual(['G1 Total', 'G1.1', 'G1.2', 'G1.9', 'G1.10', 'G2 Heat']);
  });

  it('sorts numbers by value when a name column sort is chosen', () => {
    const sorted = sortIndicators([], null, indicators, false, { key: 'name', direction: 'desc' });
    expect(names(sorted)).toEqual(['G2 Heat', 'G1.10', 'G1.9', 'G1.2', 'G1.1', 'G1 Total']);
  });
});
