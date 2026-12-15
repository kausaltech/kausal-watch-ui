import { gql } from '@apollo/client';

/**
 * The words a plan uses for its concepts (action, task, indicator, organization), in the
 * request language, with every form the language has. See `src/common/terms.ts`.
 *
 * Fetch this only in server-rendered, uncached queries (like the plan context query): a plan's
 * terms can change at any time, and the UI must not keep them past a request.
 */
export const PLAN_TERMS_FRAGMENT = gql`
  fragment PlanTerms on Plan {
    terms {
      concept
      isCustom
      forms {
        name
        value
      }
      attributes {
        name
        value
      }
    }
  }
`;
