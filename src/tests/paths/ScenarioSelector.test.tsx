import { captureException } from '@sentry/nextjs';

import { activeScenarioVar } from '@common/apollo/paths-cache';

import ScenarioSelector from '@/components/paths/ScenarioSelector';
import { fireEvent, render, screen, waitFor } from '@/tests/test-utils';
import { usePathsMutation, usePreloadedPathsQuery } from '@/utils/paths/hooks/usePathsApollo';

jest.mock('@sentry/nextjs', () => ({ captureException: jest.fn() }));

jest.mock('@/utils/paths/hooks/usePathsApollo', () => ({
  usePathsMutation: jest.fn(),
  usePreloadedPathsQuery: jest.fn(),
}));

jest.mock('@/components/common/SelectDropdown', () => ({
  __esModule: true,
  default: ({ onChange }: { onChange: (option: { id: string }) => void }) => (
    <button onClick={() => onChange({ id: 'custom' })}>Custom</button>
  ),
}));

jest.mock('@/context/paths/paths', () => ({
  __esModule: true,
  default: {},
  usePaths: () => ({ instance: { id: 'zuerich' } }),
}));

const mockActivateScenario = jest.fn();
const mockedUseMutation = jest.mocked(usePathsMutation);
const mockedUseQuery = jest.mocked(usePreloadedPathsQuery);

describe('ScenarioSelector', () => {
  beforeEach(() => {
    activeScenarioVar({ id: 'baseline', name: 'Baseline', isActive: true, isDefault: true });
    mockedUseMutation.mockReturnValue([
      mockActivateScenario,
      { loading: false, called: false, client: {} },
    ] as unknown as ReturnType<typeof usePathsMutation>);
  });

  afterEach(() => {
    jest.resetAllMocks();
    activeScenarioVar(null);
  });

  it.each([
    ['loading', { loading: true, error: undefined }],
    ['a failed refresh', { loading: false, error: new Error('Paths unavailable') }],
  ])('preserves the active scenario while the query is %s', async (_description, result) => {
    mockedUseQuery.mockReturnValue({
      data: undefined,
      networkStatus: 1,
      previousData: undefined,
      variables: {},
      ...result,
    } as unknown as ReturnType<typeof usePreloadedPathsQuery>);

    render(<ScenarioSelector />);

    await waitFor(() => expect(activeScenarioVar()?.id).toBe('baseline'));
  });

  it('reports a rejected change and keeps the last confirmed scenario', async () => {
    const error = new Error('Scenario unavailable');
    mockActivateScenario.mockRejectedValueOnce(error);
    mockedUseQuery.mockReturnValue({
      data: { scenarios: [activeScenarioVar(), { id: 'custom', name: 'Custom', isActive: false }] },
      loading: false,
    } as unknown as ReturnType<typeof usePreloadedPathsQuery>);

    render(<ScenarioSelector />);
    fireEvent.click(screen.getByRole('button', { name: 'Custom' }));
    await waitFor(() =>
      expect(captureException).toHaveBeenCalledWith(error, { extra: { scenarioId: 'custom' } })
    );
    expect(activeScenarioVar()?.id).toBe('baseline');
  });

  it('updates the active scenario from a completed query', async () => {
    mockedUseQuery.mockReturnValue({
      data: {
        scenarios: [{ id: 'custom', name: 'Custom', isActive: true, isDefault: false }],
      },
      error: undefined,
      loading: false,
      networkStatus: 7,
      previousData: undefined,
      variables: {},
    } as unknown as ReturnType<typeof usePreloadedPathsQuery>);

    render(<ScenarioSelector />);

    await waitFor(() => expect(activeScenarioVar()?.id).toBe('custom'));
  });
});
