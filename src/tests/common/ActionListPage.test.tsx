import { StrictMode } from 'react';

import userEvent from '@testing-library/user-event';

import { ActionListPage } from '@/app/root/[domain]/[lang]/[plan]/(with-layout-elements)/actions/ActionListPage';
import { ActionListPageView } from '@/common/__generated__/graphql';
import ActionListFilters, {
  type FilterValue,
  type Filters,
} from '@/components/actions/ActionListFilters';
import { fireEvent, render, screen } from '@/tests/test-utils';

const mockUpdateSearchParams = jest.fn();

jest.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams('phase=one&phase=two&view=list'),
}));

jest.mock('@/common/hooks/update-search-params', () => ({
  useUpdateSearchParams: () => mockUpdateSearchParams,
}));

jest.mock('@/components/dashboard/ActionList', () => ({
  __esModule: true,
  default: ({
    filters,
    onFilterChange,
  }: {
    filters: Filters;
    onFilterChange: (id: string, value: FilterValue) => void;
  }) => <button onClick={() => onFilterChange('view', 'dashboard')}>{filters.view}</button>,
}));

it('syncs the committed tab change once and preserves multi-select filters', () => {
  render(
    <StrictMode>
      <ActionListPage
        actionListPage={{
          __typename: 'ActionListPage',
          title: 'Actions',
          slug: 'actions',
          id: '1',
          lastPublishedAt: null,
          leadContent: null,
          defaultView: ActionListPageView.Cards,
          includeRelatedPlans: false,
          headingHierarchyDepth: 1,
          primaryFilters: null,
          mainFilters: null,
          advancedFilters: null,
        }}
      />
    </StrictMode>
  );

  expect(mockUpdateSearchParams).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'list' }));
  expect(mockUpdateSearchParams).toHaveBeenCalledTimes(1);
  expect(mockUpdateSearchParams).toHaveBeenCalledWith({ phase: ['one', 'two'], view: 'dashboard' });

  fireEvent.click(screen.getByRole('button', { name: 'dashboard' }));
  expect(mockUpdateSearchParams).toHaveBeenCalledTimes(1);
});

it('keeps a single URL value selected when adding and clearing status filters', async () => {
  const user = userEvent.setup();
  const onChange = jest.fn();
  render(
    <ActionListFilters
      activeFilters={{ status: 'started' }}
      actionCount={2}
      onChange={onChange}
      filterSections={[
        {
          id: 'main',
          filters: [
            {
              id: 'status',
              kind: 'select',
              label: 'Status',
              isMulti: true,
              showAllLabel: 'All statuses',
              options: [
                { id: 'started', label: 'Started' },
                { id: 'finished', label: 'Finished' },
              ],
              md: 6,
              lg: 4,
              filterAction: () => true,
            },
          ],
        },
      ]}
    />
  );
  await user.click(screen.getByLabelText('Status'));
  await user.click(screen.getByRole('option', { name: 'Finished' }));
  expect(onChange).toHaveBeenLastCalledWith('status', ['started', 'finished']);
  await user.click(screen.getByRole('button', { name: 'Clear: Status' }));
  expect(onChange).toHaveBeenLastCalledWith('status', []);
});
