import { type TypedDocumentNode, gql } from '@apollo/client';

import type {
  IndicatorSparklineGraphDataQuery,
  IndicatorSparklineGraphDataQueryVariables,
} from '@/common/__generated__/graphql';

/** What `IndicatorSparkline` reads */
export const GET_INDICATOR_SPARKLINE: TypedDocumentNode<
  IndicatorSparklineGraphDataQuery,
  IndicatorSparklineGraphDataQueryVariables
> = gql`
  query IndicatorSparklineGraphData($id: ID, $plan: ID) {
    indicator(plan: $plan, id: $id) {
      id
      name
      minValue
      maxValue
      nonQuantifiedGoal
      nonQuantifiedGoalDate
      referenceValue {
        id
        date
        value
      }
      unit {
        id
        name
        shortName
      }
      values(includeDimensions: false) {
        id
        date
        value
      }
      goals {
        id
        date
        value
      }
    }
  }
`;
