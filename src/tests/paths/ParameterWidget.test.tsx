import { captureException } from '@sentry/nextjs';

import ParameterWidget, { type Parameter } from '@/components/paths/ParameterWidget';
import { fireEvent, render, screen, waitFor } from '@/tests/test-utils';

jest.mock('@sentry/nextjs', () => ({ captureException: jest.fn() }));

const mockSetParameter = jest.fn().mockResolvedValue(undefined);
jest.mock('@/utils/paths/hooks/usePathsApollo', () => ({
  usePathsMutation: () => [mockSetParameter, { loading: false }],
}));

function slider(numberValue: number) {
  const parameter: Parameter = {
    __typename: 'NumberParameterType',
    id: 'speed',
    minValue: 0,
    maxValue: 100,
    step: 1,
    numberValue,
    numberDefaultValue: 0,
    isCustomized: true,
    isCustomizable: true,
    label: null,
    description: null,
    unit: null,
    node: null,
    nodeRelativeId: null,
  };
  return <ParameterWidget parameter={parameter} />;
}

it('keeps a slider draft until the model changes without losing keyboard focus', () => {
  const { rerender } = render(slider(10));
  const thumb = screen.getByRole('slider');
  thumb.focus();
  fireEvent.keyDown(thumb, { key: 'ArrowRight' });
  expect(thumb).toHaveAttribute('aria-valuenow', '11');
  expect(mockSetParameter).not.toHaveBeenCalled();
  fireEvent.keyUp(thumb, { key: 'ArrowRight' });
  expect(mockSetParameter).toHaveBeenCalledWith({
    variables: { parameterId: 'speed', numberValue: 11 },
  });
  rerender(slider(10));
  expect(thumb).toHaveAttribute('aria-valuenow', '11');
  rerender(slider(12));
  expect(thumb).toHaveAttribute('aria-valuenow', '12');
  expect(thumb).toHaveFocus();
  rerender(slider(10));
  expect(thumb).toHaveAttribute('aria-valuenow', '10');
});

it('restores the saved value when a slider change fails', async () => {
  const error = new Error('Parameter unavailable');
  mockSetParameter.mockRejectedValueOnce(error);
  render(slider(10));
  const thumb = screen.getByRole('slider');
  fireEvent.keyDown(thumb, { key: 'ArrowRight' });
  expect(thumb).toHaveAttribute('aria-valuenow', '11');
  fireEvent.keyUp(thumb, { key: 'ArrowRight' });
  await waitFor(() => expect(thumb).toHaveAttribute('aria-valuenow', '10'));
  expect(captureException).toHaveBeenCalledWith(error, { extra: { parameterId: 'speed' } });
});
