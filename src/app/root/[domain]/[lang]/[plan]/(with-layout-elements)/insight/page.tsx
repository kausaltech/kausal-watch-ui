import { type Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { getRequestOrigin } from '@common/utils/request.server';

import { PlanTermConcept, createTermTranslator } from '@/common/terms';
import { getPlan } from '@/queries/get-plan';
import { tryRequest } from '@/utils/api.utils';

import InsightPage from './InsightPage';

type Props = {
  params: Promise<{ domain: string; lang: string; plan: string }>;
};

export async function generateMetadata(props: Props): Promise<Metadata> {
  const params = await props.params;
  const t = await getTranslations({ locale: params.lang });
  // The same request as the plan layout's, so it is served from the request cache
  const { data } = await tryRequest(getPlan(params.domain, params.plan, await getRequestOrigin()));
  const tIndicator = createTermTranslator(t, data?.plan ?? {}, {
    concept: PlanTermConcept.Indicator,
  });

  return {
    title: tIndicator('indicators'),
  };
}

export default function Page() {
  return <InsightPage testId="insight-page" />;
}
