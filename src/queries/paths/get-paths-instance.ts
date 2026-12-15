import { type TypedDocumentNode, gql } from '@apollo/client';

import type {
  GetInstanceContextQuery,
  GetInstanceContextQueryVariables,
} from '@/common/__generated__/paths/graphql';
import { getPathsClient } from '@/utils/paths/paths-rsc-client';

export const scenarioFragment = gql`
  fragment ScenarioFragment on ScenarioType {
    id
    isActive
    isDefault
    name
    kind
    actualHistoricalYears
  }
`;

const GET_INSTANCE_CONTEXT: TypedDocumentNode<
  GetInstanceContextQuery,
  GetInstanceContextQueryVariables
> = gql`
  query GetInstanceContext {
    instance {
      id
      defaultLanguage
      supportedLanguages
      targetYear
      modelEndYear
      referenceYear
      minimumHistoricalYear
      features {
        baselineVisibleInGraphs
        hideNodeDetails
        maximumFractionDigits
        showSignificantDigits
      }
      goals {
        id
        label
        default
        disabled
        dimensions {
          dimension
          categories
          groups
        }
      }
    }
    scenarios {
      ...ScenarioFragment
    }
    availableNormalizations {
      id
      label
      isActive
    }
  }
  ${scenarioFragment}
`;

export default GET_INSTANCE_CONTEXT;

export const getPathsInstance = async (pathsInstance: string) =>
  await (
    await getPathsClient(pathsInstance)
  ).query({
    query: GET_INSTANCE_CONTEXT,
    fetchPolicy: 'no-cache',
    variables: {},
  });
