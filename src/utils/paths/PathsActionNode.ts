import type { GetNodeContentQuery } from '@/common/__generated__/paths/graphql';

type ActionNode = Extract<GetNodeContentQuery['node'], { __typename: 'ActionNode' }>;

export default class PathsActionNode {
  private data: ActionNode;

  constructor(data: ActionNode) {
    this.data = data;
  }

  getImpactMetric(): ActionNode['impactMetric'] {
    return this.data.impactMetric;
  }

  isEnabled(): boolean {
    return this.data.isEnabled;
  }

  getUnit(): string | undefined {
    return (
      this.data.metricDim?.unit?.htmlShort ||
      this.data.metricDim?.unit?.short ||
      this.data.unit?.htmlShort
    );
  }

  getYearlyImpact(year: number): number | null {
    return this.getImpactMetric()?.forecastValues.find((v) => v.year === year)?.value ?? null;
  }
}
