import { useTermTranslations } from '@/common/hooks/use-term-translations';
import { PlanTermConcept } from '@/common/terms';
import Button from '@/components/common/Button';

import { IndicatorCounter, ModalNavigation } from './IndicatorModal.styles';

interface IndicatorModalNavigationProps {
  prevIndicatorId?: string;
  nextIndicatorId?: string;
  currentIndicatorNumber: number;
  indicatorCount: number;
  loading: boolean;
  onPrevious: () => void;
  onNext: () => void;
}

export function IndicatorModalNavigation({
  prevIndicatorId,
  nextIndicatorId,
  currentIndicatorNumber,
  indicatorCount,
  loading,
  onPrevious,
  onNext,
}: IndicatorModalNavigationProps) {
  const tIndicator = useTermTranslations(PlanTermConcept.Indicator);
  return (
    <ModalNavigation>
      <Button
        variant="outlined"
        onClick={onPrevious}
        disabled={!prevIndicatorId || loading}
        style={{ visibility: prevIndicatorId ? 'visible' : 'hidden' }}
      >
        {tIndicator('previous-indicator')}
      </Button>
      <IndicatorCounter>
        {currentIndicatorNumber}/{indicatorCount}
      </IndicatorCounter>
      <Button
        variant="outlined"
        onClick={onNext}
        disabled={!nextIndicatorId || loading}
        style={{ visibility: nextIndicatorId ? 'visible' : 'hidden' }}
      >
        {tIndicator('next-indicator')}
      </Button>
    </ModalNavigation>
  );
}
