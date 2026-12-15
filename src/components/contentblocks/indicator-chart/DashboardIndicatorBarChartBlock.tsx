import type { Ref } from 'react';

import { useTheme } from '@emotion/react';

import { BarChart, ScatterChart } from 'echarts/charts';
import { GridComponent, LegendComponent, TooltipComponent } from 'echarts/components';
import * as echarts from 'echarts/core';
import { useLocale, useTranslations } from 'next-intl';

import { Chart, type ChartHandle, type ECOption } from '@common/components/Chart';
import { getEChartsLocaleStrings } from '@common/components/register-echarts-locales';

import type { BarChartVisualizationFragment } from '@/common/__generated__/graphql';
import useNumberFormatter from '@/common/numbers';
import { goalSymbol } from '@/components/graphs/chart-symbols';
import type { AriaDetail } from '@/components/graphs/indicator-graph-aria';
import { buildTimeTooltipFormatter } from '@/components/graphs/indicator-graph.utils';
import { useChartBackground } from '@/components/graphs/use-chart-background';
import { getDefaultColors } from './indicator-chart-colors';
import {
  type GraphsTheme,
  blockYRange,
  buildBlockAriaDescription,
  buildCategoryAriaDescription,
  buildCategoryValues,
  buildDimSeries,
  buildGoalSeries,
  buildTotalSeries,
  buildUndatedTotal,
  buildYAxisConfig,
  collectAllDates,
  getUnitLabel,
  hasDatedValues,
  toChartTimeResolution,
} from './indicator-charts-utility';

echarts.use([BarChart, ScatterChart, GridComponent, TooltipComponent, LegendComponent]);

type Props = Omit<
  Extract<BarChartVisualizationFragment, { __typename: 'DashboardIndicatorBarChartBlock' }>,
  '__typename'
> & {
  /** Detail of the generated aria description; 'summary' when a data table accompanies the chart */
  ariaDetail?: AriaDetail;
  /** For exporting the chart, e.g. as a PNG */
  chartRef?: Ref<ChartHandle>;
  /** Rendered as a dashboard card, where the theme may hide goals */
  onDashboard?: boolean;
};

const DashboardIndicatorBarChartBlock = ({
  chartSeries,
  indicator,
  dimension,
  barType,
  ariaDetail,
  chartRef,
  onDashboard = false,
}: Props) => {
  const theme = useTheme();
  const t = useTranslations();
  const locale = useLocale();
  const formatValue = useNumberFormatter({
    maximumSignificantDigits: indicator?.valueRounding ?? undefined,
  });
  const formatAxisValue = useNumberFormatter({
    maximumSignificantDigits: indicator?.ticksRounding ?? 100,
  });
  const graphsTheme: GraphsTheme = theme.settings?.graphs ?? {};
  // Same rule as IndicatorGraph: honor the tenant-configured chart
  // background, white when unset
  const chartBackground = useChartBackground(graphsTheme.customBackground);
  const unit = getUnitLabel(indicator);
  const palette = graphsTheme.categoryColors ?? getDefaultColors(theme);
  const timeResolution = indicator?.timeResolution ?? 'YEAR';

  const totalLabel = t('total');
  const goalLabel = t('goal');

  if (!chartSeries?.length) {
    return <div>{t('data-not-available')}</div>;
  }

  const totalColor = graphsTheme.totalLineColor ?? palette[0];
  const ariaCommon = {
    title: indicator?.name,
    unit,
    valueRounding: indicator?.valueRounding,
    formatValue,
    t,
    localePack: getEChartsLocaleStrings(locale),
    detail: ariaDetail,
  };

  // Category-only indicators carry undated values (the schema permits null
  // dates): one bar per category on a category axis, like the generic graph
  // draws them, instead of a time axis with nothing on it.
  const categoryOnly = !hasDatedValues(chartSeries);
  let xCategories: string[];
  let series: ECOption['series'];
  let showLegend: boolean;
  // Legend order; undefined keeps the series order
  let legendNames: string[] | undefined;
  let ariaDescription: string;

  if (categoryOnly) {
    const undatedTotal = buildUndatedTotal(chartSeries);
    const bars = dimension
      ? buildCategoryValues(chartSeries, palette)
      : undatedTotal != null
        ? [{ name: totalLabel, color: totalColor, value: undatedTotal }]
        : [];
    if (bars.length === 0) {
      return <div>{t('data-not-available')}</div>;
    }
    xCategories = bars.map((bar) => bar.name);
    series = [
      {
        name: dimension?.name ?? totalLabel,
        type: 'bar' as const,
        data: bars.map((bar) => ({ value: bar.value, itemStyle: { color: bar.color } })),
        emphasis: { focus: 'series' as const },
      },
    ];
    // The categories are on the axis; a legend would only repeat them
    showLegend = false;
    ariaDescription = buildCategoryAriaDescription({
      ...ariaCommon,
      slices: bars,
      chartKind: 'bar',
    });
  } else {
    const dimSeries = dimension
      ? buildDimSeries(chartSeries, palette, timeResolution)
      : [buildTotalSeries(chartSeries, totalColor, totalLabel, timeResolution)];

    // Quantified goals are drawn as markers like the line block and the
    // generic graph do, so switching the default kind to bar keeps the
    // targets. Category-only charts have no time axis to place them on.
    const hideGoals = onDashboard && (graphsTheme.dashboard?.hideBarChartGoals ?? false);
    const goalSeries = hideGoals
      ? []
      : buildGoalSeries(
          indicator,
          unit,
          graphsTheme.goalLineColors ?? [],
          goalLabel,
          timeResolution,
          formatValue,
          goalSymbol(graphsTheme.goalSymbol),
          graphsTheme.drawGoalLine,
          theme.graphColors.grey070
        );
    // Goals lie beyond the last observation; the axis must reach them
    const goalDates = goalSeries.flatMap((series) => series.data.map(([key]) => key));

    xCategories = collectAllDates(
      dimSeries.map((d) => d.raw),
      timeResolution,
      goalDates,
      { fillGaps: !graphsTheme.hideEmptyYears }
    ).xCategories;

    // An explicit block barType wins over the indicator's own
    // dataCategoriesAreStackable default; without one, the indicator decides.
    const stackBars = barType
      ? barType === 'stacked'
      : (indicator?.dataCategoriesAreStackable ?? false);

    const barSeries = dimSeries.map(({ name, raw, color }) => {
      const valuesByKey: Record<string, number> = Object.fromEntries(raw);
      return {
        name,
        type: 'bar' as const,
        stack: stackBars ? 'total' : undefined,
        data: xCategories.map((key) => valuesByKey[key] ?? null),
        emphasis: { focus: 'series' as const },
        // Separator between stacked segments (WCAG 1.4.11)
        itemStyle: stackBars ? { color, borderColor: chartBackground, borderWidth: 1 } : { color },
      };
    });
    series = [...barSeries, ...goalSeries];
    showLegend = true;
    // Top of the stack first
    legendNames = stackBars
      ? [...barSeries.map((s) => s.name).reverse(), ...goalSeries.map((s) => s.name)]
      : undefined;
    // ECharts sets this as the canvas' aria-label; same wording as the
    // generic IndicatorGraph so screen-reader users hear one style of chart
    ariaDescription = buildBlockAriaDescription({
      ...ariaCommon,
      series: dimSeries,
      goals: goalSeries,
      timeResolution,
      chartKind: 'bar',
    });
  }

  const option: ECOption = {
    aria: {
      enabled: true,
      label: { description: ariaDescription },
    },
    backgroundColor: chartBackground,
    // Same legend style as the pie chart block
    legend: {
      show: showLegend,
      data: legendNames,
      orient: 'horizontal',
      bottom: 0,
      right: 0,
      // Keep swatches left of their labels (auto flips them for a
      // right-anchored legend)
      align: 'left',
      type: 'plain',
      // Also the gap between wrapped legend rows — ECharts has no separate
      // row-gap setting
      itemGap: 10,
      itemWidth: 18,
      itemHeight: 12,
      textStyle: {
        color: theme.textColor.primary,
      },
    },
    tooltip: {
      trigger: 'axis',
      appendTo: 'body',
      axisPointer: { type: 'shadow' },
      // Same formatter as the generic IndicatorGraph: one row per series
      // with a value at the hovered date, hidden when there is none
      formatter: buildTimeTooltipFormatter({
        timeResolution: toChartTimeResolution(timeResolution),
        trendName: null,
        yRange: blockYRange(unit, indicator?.valueRounding),
        formatValue,
      }),
    },
    grid: {
      left: 20,
      right: 20,
      top: 40,
      // Reserve the bottom ~quarter for the wrapping legend (up to ~4
      // rows), like the pie chart block does
      bottom: 100,
      outerBoundsMode: 'same',
      outerBoundsContain: 'axisLabel',
    },
    xAxis: {
      type: 'category',
      data: xCategories,
      axisLabel: { color: theme.textColor.primary },
    },
    yAxis: buildYAxisConfig(unit, formatAxisValue, indicator ?? undefined, theme.textColor.primary),
    series,
  };

  return (
    <div>
      <h5>{dimension?.name}</h5>
      <Chart ref={chartRef} data={option} isLoading={false} height="400px" />
    </div>
  );
};

export default DashboardIndicatorBarChartBlock;
