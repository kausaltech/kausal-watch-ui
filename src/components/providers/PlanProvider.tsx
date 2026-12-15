'use client';

import { type ReactNode } from 'react';

import { type PlanContextFragment } from '@/common/__generated__/graphql';
import { CategoryIconProvider } from '@/components/actions/CategoryIcon';
import PlanContext from '@/context/plan';

type Props = {
  plan: PlanContextFragment;
  children: ReactNode;
};

export default function PlanProvider({ plan, children }: Props) {
  return (
    <PlanContext.Provider value={plan}>
      <CategoryIconProvider>{children}</CategoryIconProvider>
    </PlanContext.Provider>
  );
}
