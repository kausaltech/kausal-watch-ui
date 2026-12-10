/** Stream field blocks that show Paths model data */
const PATHS_BLOCK_TYPES = new Set(['PathsOutcomeBlock', 'CategoryTypeLevelListBlock']);

type Block = { readonly __typename: string } | null;

/** Whether a page shows the settings panel, if the theme allows hiding it */
export function pageShowsPathsSettings(page: {
  readonly body?: readonly Block[] | null;
  /** Category pages only */
  readonly category?: { readonly kausalPathsNodeUuid?: string | null } | null;
  readonly layout?: { readonly layoutMainTop?: readonly Block[] | null } | null;
}) {
  // Follows CategoryPageStreamField, which needs the category's node
  const hasNodeSummary =
    !!page.category?.kausalPathsNodeUuid &&
    (page.layout?.layoutMainTop ?? []).some(
      (block) => block?.__typename === 'PathsNodeSummaryBlock'
    );
  return (
    hasNodeSummary ||
    (page.body ?? []).some((block) => !!block && PATHS_BLOCK_TYPES.has(block.__typename))
  );
}
