import { pageShowsPathsSettings } from '@/utils/paths/paths-content';

const nodeSummaryLayout = { layoutMainTop: [{ __typename: 'PathsNodeSummaryBlock' }] };

describe('pageShowsPathsSettings', () => {
  it.each(['PathsOutcomeBlock', 'CategoryTypeLevelListBlock'])(
    'shows the panel on a page with a %s in its body',
    (__typename) => {
      expect(
        pageShowsPathsSettings({ body: [{ __typename: 'RichTextBlock' }, { __typename }] })
      ).toBe(true);
    }
  );

  it('hides the panel on a page without Paths blocks', () => {
    expect(pageShowsPathsSettings({ body: [{ __typename: 'RichTextBlock' }, null] })).toBe(false);
    expect(pageShowsPathsSettings({ body: null })).toBe(false);
  });

  it('shows the panel on a category page with a node summary', () => {
    expect(
      pageShowsPathsSettings({
        category: { kausalPathsNodeUuid: 'buildings' },
        layout: nodeSummaryLayout,
      })
    ).toBe(true);
  });

  it('hides the panel on a category page whose category has no Paths node', () => {
    expect(
      pageShowsPathsSettings({
        category: { kausalPathsNodeUuid: null },
        layout: nodeSummaryLayout,
      })
    ).toBe(false);
  });

  it('hides the panel on a category page without a node summary in its layout', () => {
    expect(
      pageShowsPathsSettings({
        category: { kausalPathsNodeUuid: 'buildings' },
        layout: { layoutMainTop: [{ __typename: 'CategoryPageProgressBlock' }] },
      })
    ).toBe(false);
    expect(
      pageShowsPathsSettings({ category: { kausalPathsNodeUuid: 'buildings' }, layout: null })
    ).toBe(false);
  });

  it('shows the panel on a category page with a Paths block in its body', () => {
    expect(
      pageShowsPathsSettings({
        category: { kausalPathsNodeUuid: null },
        body: [{ __typename: 'PathsOutcomeBlock' }],
      })
    ).toBe(true);
  });
});
