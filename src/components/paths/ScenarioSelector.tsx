import { Suspense, useEffect, useMemo } from 'react';

import styled from '@emotion/styled';

import { gql } from '@apollo/client';
import { captureException } from '@sentry/nextjs';
import { useTranslations } from 'next-intl';

import { activeScenarioVar } from '@common/apollo/paths-cache';

import type {
  ActivateScenarioMutation,
  ActivateScenarioMutationVariables,
  GetScenariosQuery,
  GetScenariosQueryVariables,
} from '@/common/__generated__/paths/graphql';
import SelectDropdown, { type SelectDropdownOption } from '@/components/common/SelectDropdown';
import { GET_SCENARIOS } from '@/queries/paths/get-paths-scenarios';
import { usePathsMutation, usePreloadedPathsQuery } from '@/utils/paths/hooks/usePathsApollo';

const ACTIVATE_SCENARIO = gql`
  mutation ActivateScenario($scenarioId: ID!) {
    activateScenario(id: $scenarioId) {
      ok
      activeScenario {
        id
        name
      }
    }
  }
`;

const DropdownWrapper = styled.div<{ $isCustom: boolean }>`
  max-width: 320px;
  label {
    font-size: 0.8rem;
    margin: 0;
  }

  .scenario-select__control {
    font-size: 0.9rem !important;
    min-height: auto !important;
    ${({ $isCustom }) => $isCustom && 'background-color: #d4ebff;'}
    border-width: 0;
  }

  /* Style the value container to match original padding */
  .scenario-select__value-container {
    padding: ${({ theme }) => theme.spaces.s050} !important;
  }

  /* Style the single value text */
  .scenario-select__single-value {
    font-size: 0.9rem !important;
    white-space: nowrap !important;
    overflow: hidden !important;
    text-overflow: ellipsis !important;
    margin: 0 !important;
  }

  /* Ensure the control has proper text alignment */
  .scenario-select__control > div {
    text-align: left;
  }
`;

type ScenarioSelectorProps = { disabled?: boolean };

/** The scenarios may be preloaded on the server, see `preloadSettingsPanel`. */
const ScenarioSelector = (props: ScenarioSelectorProps) => (
  <Suspense fallback={null}>
    <ScenarioSelectorContent {...props} />
  </Suspense>
);

const ScenarioSelectorContent = ({ disabled = false }: ScenarioSelectorProps) => {
  const t = useTranslations();

  const { loading, error, data } = usePreloadedPathsQuery<
    GetScenariosQuery,
    GetScenariosQueryVariables
  >(GET_SCENARIOS, {
    variables: {},
    fetchPolicy: 'network-only',
    notifyOnNetworkStatusChange: true,
  });

  const [activateScenario, { loading: mutationLoading }] = usePathsMutation<
    ActivateScenarioMutation,
    ActivateScenarioMutationVariables
  >(ACTIVATE_SCENARIO, {
    refetchQueries: 'active',
  });

  const scenarios = data?.scenarios;
  const activeScenario = scenarios?.find((scenario) => scenario.isActive);

  useEffect(() => {
    if (!scenarios) return;
    activeScenarioVar(activeScenario ?? null);
  }, [activeScenario, scenarios]);

  // Convert scenarios to SelectDropdownOption format
  const options: SelectDropdownOption[] = useMemo(
    () =>
      scenarios?.map((scenario) => ({
        id: scenario.id,
        label: scenario.name,
      })) ?? [],
    [scenarios]
  );

  // Find the current selected option
  const selectedOption: SelectDropdownOption | null = useMemo(
    () =>
      activeScenario
        ? {
            id: activeScenario.id,
            label:
              !disabled && activeScenario.id === 'custom'
                ? `${activeScenario.name} *`
                : activeScenario.name,
          }
        : null,
    [activeScenario, disabled]
  );

  const handleChange = (option: SelectDropdownOption | null) => {
    if (option && !disabled) {
      activateScenario({ variables: { scenarioId: option.id } }).catch((error: unknown) => {
        captureException(error, { extra: { scenarioId: option.id } });
      });
    }
  };

  return (
    <DropdownWrapper $isCustom={!disabled && activeScenario?.id === 'custom'}>
      <SelectDropdown
        id="scenario-selector"
        label={t('scenario')}
        options={options}
        value={selectedOption}
        onChange={handleChange}
        isMulti={false}
        isClearable={false}
        isDisabled={disabled || loading || mutationLoading}
        isLoading={loading || mutationLoading}
        menuPlacement="top"
        classNamePrefix="scenario-select"
        placeholder={loading || mutationLoading ? '...' : error ? t('error-loading-data') : '-'}
        noOptionsMessage={() => (error ? t('error-loading-data') : t('no-options'))}
      />
    </DropdownWrapper>
  );
};

export default ScenarioSelector;
