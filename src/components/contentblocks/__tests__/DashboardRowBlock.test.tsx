import type React from 'react';

import { screen } from '@testing-library/react';

import mockPlan from '@/tests/__mocks__/mock-plan-context.json';
import { render } from '@/tests/test-utils';

import DashboardRowBlock, { type DashboardBlock } from '../DashboardRowBlock';

jest.mock('@/context/plan', () => ({
  usePlan: () => mockPlan,
}));

jest.mock('@/components/indicators/IndicatorVisualizationBlock', () => ({
  __esModule: true,
  default: () => <div data-testid="visualization" />,
}));

jest.mock('@/components/indicators/IndicatorLinkClient', () => ({
  IndicatorLinkClient: ({
    children,
    className,
  }: {
    children: React.ReactNode;
    className?: string;
  }) => (
    <a className={className} href="/indicators/1">
      {children}
    </a>
  ),
}));

function lineChartBlock(helpText: string | null): DashboardBlock {
  return {
    __typename: 'DashboardIndicatorLineChartBlock',
    id: 'block-1',
    blockType: 'DashboardIndicatorLineChartBlock',
    helpText,
    showTotalLine: null,
    indicator: { id: '1', name: 'Electricity production' },
    dimension: null,
    chartSeries: [],
  } as unknown as DashboardBlock;
}

function renderRow(block: DashboardBlock) {
  return render(
    <DashboardRowBlock
      __typename="DashboardRowBlock"
      id="row"
      blockType="DashboardRowBlock"
      field="dashboard_row"
      blocks={[block]}
      isFirst
      isLast
    />
  );
}

describe('DashboardRowBlock help text', () => {
  it('renders bold, italic and links in the help text', () => {
    renderRow(
      lineChartBlock(
        '<p>Produced <b>locally</b> and <i>yearly</i>, see <a href="#sources">sources</a>.</p>'
      )
    );

    expect(screen.getByText('locally').tagName).toBe('B');
    expect(screen.getByText('yearly').tagName).toBe('I');
    expect(screen.getByRole('link', { name: 'sources' })).toHaveAttribute('href', '#sources');
  });

  it('still renders help text that is plain text', () => {
    renderRow(lineChartBlock('How much electricity is produced each year'));

    expect(screen.getByText('How much electricity is produced each year')).toBeInTheDocument();
  });

  it('renders no help text when it is empty', () => {
    const { container } = renderRow(lineChartBlock(null));

    expect(container.querySelector('.text-content')).toBeNull();
  });
});
