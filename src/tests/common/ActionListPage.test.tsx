import { StrictMode } from 'react';

import { fireEvent, render, screen } from '@testing-library/react';

import { ActionListPage } from '@/app/root/[domain]/[lang]/[plan]/(with-layout-elements)/actions/ActionListPage';
import { ActionListPageView } from '@/common/__generated__/graphql';
import type { FilterValue, Filters } from '@/components/actions/ActionListFilters';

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
