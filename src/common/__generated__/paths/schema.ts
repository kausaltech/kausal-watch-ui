export type Maybe<T> = T | null;
export type InputMaybe<T> = Maybe<T>;
/** All built-in and custom scalars, mapped to their actual values */
export type Scalars = {
  ID: { input: string; output: string; }
  String: { input: string; output: string; }
  Boolean: { input: boolean; output: boolean; }
  Int: { input: number; output: number; }
  Float: { input: number; output: number; }
  Date: { input: string; output: string; }
  DateTime: { input: string; output: string; }
  JSON: { input: Record<string, unknown> | unknown[]; output: Record<string, unknown> | unknown[]; }
  JSONString: { input: string; output: string; }
  PositiveInt: { input: number; output: number; }
  RichText: { input: string; output: string; }
  UUID: { input: string; output: string; }
  _Any: { input: unknown; output: unknown; }
};

export type ActionConfigInput = {
  decisionLevel?: InputMaybe<DecisionLevel>;
  formula?: InputMaybe<Scalars['String']['input']>;
  group?: InputMaybe<Scalars['UUID']['input']>;
  noEffectValue?: InputMaybe<Scalars['Float']['input']>;
  nodeClass: Scalars['String']['input'];
  parent?: InputMaybe<Scalars['UUID']['input']>;
};

/** One effect of the new action: the node it acts on, and the source of its numbers. */
export type ActionEffectInput = {
  /** Label of the action's output port (and new metric); defaults to the target's name. */
  label?: InputMaybe<Scalars['String']['input']>;
  /** Omitted: a new dataset with all categories. */
  source?: InputMaybe<EffectSourceInput>;
  /** The node the action acts on. It must have a single output port. */
  targetNodeId: Scalars['UUID']['input'];
};

/** Where an effect lands. `outputPort`: on what a node gives its consumers, through a hook, in the years after the last historical year. `additiveInputOf`: into the additive input of a node of this instance, through an edge, in every year. */
export type ActionEffectTargetInput = {
  additiveInputOf?: InputMaybe<Scalars['UUID']['input']>;
  outputPort?: InputMaybe<OutputPortRefInput>;
};

/** The action acts on another node's output port: its own output port is added to it. */
export type ActionHookInput = {
  /** The action's output port; may be omitted when the action has a single output. */
  fromPortId?: InputMaybe<Scalars['UUID']['input']>;
  /** ABSOLUTE: the action gives an amount in the target's unit. RELATIVE: it gives a share without a unit, -0.3 for -30 %, of the target's value before any action. Ignored when removing a hook. */
  mode?: ActionHookMode;
  /** The node the action acts on. */
  targetNodeId: Scalars['UUID']['input'];
  /** May be omitted when the node has a single output. */
  targetPortId?: InputMaybe<Scalars['UUID']['input']>;
};

export enum ActionHookMode {
  Absolute = 'ABSOLUTE',
  Relative = 'RELATIVE'
}

/** An enumeration. */
export enum ActionSortOrder {
  /** Cumulative impact */
  CumImpact = 'CUM_IMPACT',
  /** Impact */
  Impact = 'IMPACT',
  /** Standard */
  Standard = 'STANDARD'
}

export enum AggregationBasis {
  PublishedSum = 'PUBLISHED_SUM'
}

export enum AggregationExclusionReason {
  NotFinal = 'NOT_FINAL',
  NoInstance = 'NO_INSTANCE',
  NoSubmission = 'NO_SUBMISSION'
}

export type AssignDimensionInput = {
  category: Scalars['String']['input'];
  dimension: Scalars['String']['input'];
};

export type AssistantContextEventInput = {
  beforeMessageId?: InputMaybe<Scalars['String']['input']>;
  content: Scalars['JSON']['input'];
  eventType: Scalars['String']['input'];
  externalId: Scalars['String']['input'];
};

export enum AssistantInvocationTrigger {
  Regenerate = 'REGENERATE',
  ToolResult = 'TOOL_RESULT',
  UserSubmit = 'USER_SUBMIT'
}

export type AssistantMessageInput = {
  content: Scalars['JSON']['input'];
  externalId: Scalars['String']['input'];
  format?: Scalars['String']['input'];
  parentId?: InputMaybe<Scalars['String']['input']>;
  role: AssistantMessageRole;
  schemaVersion?: Scalars['Int']['input'];
  status?: AssistantMessageStatus;
};

export enum AssistantMessageRole {
  Assistant = 'ASSISTANT',
  User = 'USER'
}

export enum AssistantMessageStatus {
  Complete = 'COMPLETE',
  Error = 'ERROR',
  Incomplete = 'INCOMPLETE'
}

export type BeginAssistantInvocationInput = {
  contextEvents?: Array<AssistantContextEventInput>;
  exchangeId?: InputMaybe<Scalars['UUID']['input']>;
  messages?: Array<AssistantMessageInput>;
  modelId: Scalars['String']['input'];
  provider: Scalars['String']['input'];
  requestKey: Scalars['String']['input'];
  threadId: Scalars['UUID']['input'];
  trigger: AssistantInvocationTrigger;
  userMessageId: Scalars['String']['input'];
};

/** Bind a dataset metric to an existing input port on a node. */
export type BindDatasetInput = {
  /** UUID or identifier of the dataset to bind. */
  datasetId: Scalars['ID']['input'];
  /** Dataset metric this binding carries. May be omitted only when the dataset exposes exactly one metric. */
  metricId?: InputMaybe<Scalars['ID']['input']>;
  /** Input port to bind to. The port must already exist. */
  portId: Scalars['ID']['input'];
  /** Atomically displace whatever occupies the port — an edge or a dataset binding — instead of rejecting the bind. Validation runs first, so a rejected bind leaves the old binding untouched. Not valid for `multi` ports; delete a specific binding there. */
  replace?: Scalars['Boolean']['input'];
  /** Transformations to apply. When omitted, a working default list is generated; an explicit empty list means none, which a metric-named binding rejects. */
  transformations?: InputMaybe<Array<DatasetTransformationInput>>;
};

export enum ChangeTargetKind {
  ActionGroup = 'ACTION_GROUP',
  DatasetPort = 'DATASET_PORT',
  DataPoint = 'DATA_POINT',
  Dimension = 'DIMENSION',
  DimensionCategory = 'DIMENSION_CATEGORY',
  Edge = 'EDGE',
  Instance = 'INSTANCE',
  Node = 'NODE',
  Unknown = 'UNKNOWN'
}

export type CompleteAssistantInvocationInput = {
  assistantMessage: AssistantMessageInput;
  cacheReadTokens?: InputMaybe<Scalars['Int']['input']>;
  cacheWriteTokens?: InputMaybe<Scalars['Int']['input']>;
  completionToken: Scalars['String']['input'];
  finishReason?: Scalars['String']['input'];
  inputNoCacheTokens?: InputMaybe<Scalars['Int']['input']>;
  inputTokens?: InputMaybe<Scalars['Int']['input']>;
  invocationId: Scalars['UUID']['input'];
  outputReasoningTokens?: InputMaybe<Scalars['Int']['input']>;
  outputTextTokens?: InputMaybe<Scalars['Int']['input']>;
  outputTokens?: InputMaybe<Scalars['Int']['input']>;
  providerCallId?: Scalars['String']['input'];
  rawUsage?: InputMaybe<Scalars['JSON']['input']>;
  stepCount?: InputMaybe<Scalars['Int']['input']>;
  totalTokens?: InputMaybe<Scalars['Int']['input']>;
};

/** One effect of the new action: where it lands, and where its numbers come from. */
export type CreateActionEffectInput = {
  /** Label of the action's output port (and new metric); defaults to the target's name. */
  label?: InputMaybe<Scalars['String']['input']>;
  /** ABSOLUTE: a signed amount in the target's unit. RELATIVE: a share without a unit, -0.3 for -30 %, of the target's value before any action; only on an `outputPort` target. */
  mode?: ActionHookMode;
  /** Omitted: a new dataset with all categories. */
  source?: InputMaybe<EffectSourceInput>;
  target: ActionEffectTargetInput;
  /** Cells to write into the new dataset, beside the zero it gets in the start year: a target value for one year, or a whole series. The years between are interpolated and the last value is held. Only with a new dataset. */
  values?: InputMaybe<Array<EffectValueInput>>;
};

export type CreateActionGroupInput = {
  color?: InputMaybe<Scalars['String']['input']>;
  /** Optional UUID for the new action group. */
  id?: InputMaybe<Scalars['UUID']['input']>;
  identifier: Scalars['String']['input'];
  name: Scalars['String']['input'];
  nextSibling?: InputMaybe<Scalars['UUID']['input']>;
  previousSibling?: InputMaybe<Scalars['UUID']['input']>;
};

export type CreateActionInput = {
  description?: InputMaybe<Scalars['String']['input']>;
  effects: Array<CreateActionEffectInput>;
  /** UUID of the action group. */
  group?: InputMaybe<Scalars['UUID']['input']>;
  /** Derived from the name when omitted. */
  identifier?: InputMaybe<Scalars['ID']['input']>;
  name: Scalars['String']['input'];
  /** Year of the zeros in the new dataset; defaults to the instance's last historical year. */
  startYear?: InputMaybe<Scalars['Int']['input']>;
};

export type CreateActionOnNodesInput = {
  effects: Array<ActionEffectInput>;
  /** UUID of the action group. */
  group?: InputMaybe<Scalars['UUID']['input']>;
  /** Derived from the name when omitted. */
  identifier?: InputMaybe<Scalars['ID']['input']>;
  name: Scalars['String']['input'];
  /** Year of the zeros in the new dataset; defaults to the instance's last historical year. */
  startYear?: InputMaybe<Scalars['Int']['input']>;
};

export type CreateDataPointCommentInput = {
  isReview?: Scalars['Boolean']['input'];
  isSticky?: Scalars['Boolean']['input'];
  reviewState?: InputMaybe<DataPointCommentReviewState>;
  text: Scalars['String']['input'];
};

export type CreateDataPointInput = {
  date: Scalars['Date']['input'];
  dimensionCategoryIds?: InputMaybe<Array<Scalars['UUID']['input']>>;
  /** How the value was obtained. */
  evidenceKind?: InputMaybe<DataEvidenceKind>;
  metricId: Scalars['UUID']['input'];
  /** Grade from one of the dataset's quality schemes. */
  qualityLevelId?: InputMaybe<Scalars['UUID']['input']>;
  value?: InputMaybe<Scalars['Float']['input']>;
};

export type CreateDataSourceInput = {
  authority?: InputMaybe<Scalars['String']['input']>;
  description?: InputMaybe<Scalars['String']['input']>;
  edition?: InputMaybe<Scalars['String']['input']>;
  name: Scalars['String']['input'];
  url?: InputMaybe<Scalars['String']['input']>;
};

export type CreateDatasetInput = {
  /** UUIDs of instance dimensions the data points are categorized by, in column order. */
  dimensions?: Array<Scalars['UUID']['input']>;
  /** Optional UUID for the new dataset. */
  id?: InputMaybe<Scalars['UUID']['input']>;
  /** Optional identifier, unique within the instance. */
  identifier?: InputMaybe<Scalars['String']['input']>;
  /** Metrics for a new schema. Omit when using schemaId. */
  metrics?: Array<CreateDatasetMetricInput>;
  name: Scalars['String']['input'];
  schemaId?: InputMaybe<Scalars['UUID']['input']>;
};

export type CreateDatasetMetricInput = {
  /** Optional UUID for the new metric. */
  id?: InputMaybe<Scalars['UUID']['input']>;
  label: Scalars['String']['input'];
  /** Quantity-kind identifier of what the metric measures. Null means any quantity. */
  quantity?: InputMaybe<Scalars['ID']['input']>;
  unit?: Scalars['String']['input'];
};

export type CreateDatasetSourceReferenceInput = {
  dataPointId?: InputMaybe<Scalars['UUID']['input']>;
  dataSourceId: Scalars['UUID']['input'];
  toDataset?: Scalars['Boolean']['input'];
};

export type CreateDimensionCategoryInput = {
  dimensionId: Scalars['UUID']['input'];
  id?: InputMaybe<Scalars['UUID']['input']>;
  identifier?: InputMaybe<Scalars['String']['input']>;
  label: Scalars['String']['input'];
  nextSibling?: InputMaybe<Scalars['ID']['input']>;
  previousSibling?: InputMaybe<Scalars['ID']['input']>;
};

export type CreateDimensionInput = {
  categories?: Array<DimensionCategoryItemInput>;
  /** Optional UUID for the new dimension. */
  id?: InputMaybe<Scalars['UUID']['input']>;
  identifier: Scalars['String']['input'];
  name: Scalars['String']['input'];
};

export type CreateEdgeInput = {
  fromRef: NodePortRefInput;
  instanceId: Scalars['ID']['input'];
  portRef: NodePortRefInput;
  /** Atomically displace whatever occupies the target port — an edge or a dataset binding — instead of rejecting the edge. Validation runs first, so a rejected edge leaves the old binding untouched. Requires an explicit `portRef.portId` (an auto-selected port is never occupied) and is not valid for `multi` ports. */
  replace?: Scalars['Boolean']['input'];
  transformations?: InputMaybe<Array<EdgeTransformationInput>>;
};

export type CreateInstanceInput = {
  frameworkId: Scalars['String']['input'];
  identifier: Scalars['String']['input'];
  name: Scalars['String']['input'];
  organizationName: Scalars['String']['input'];
};

export type CreateNodeInput = {
  allowNulls?: Scalars['Boolean']['input'];
  color?: InputMaybe<Scalars['String']['input']>;
  config: NodeConfigInput;
  description?: InputMaybe<Scalars['String']['input']>;
  i18n?: InputMaybe<Scalars['JSON']['input']>;
  identifier: Scalars['ID']['input'];
  inputDimensions?: InputMaybe<Array<Scalars['String']['input']>>;
  inputPorts?: InputMaybe<Array<InputPortInput>>;
  isOutcome?: Scalars['Boolean']['input'];
  isVisible?: Scalars['Boolean']['input'];
  kind?: NodeKind;
  minimumYear?: InputMaybe<Scalars['Int']['input']>;
  name?: Scalars['String']['input'];
  nodeGroup?: InputMaybe<Scalars['ID']['input']>;
  order?: InputMaybe<Scalars['Int']['input']>;
  outputMetrics?: InputMaybe<Array<OutputMetricInput>>;
  outputPorts?: InputMaybe<Array<OutputPortInput>>;
  params?: InputMaybe<Scalars['JSON']['input']>;
  shortDescription?: InputMaybe<Scalars['String']['input']>;
  shortName?: InputMaybe<Scalars['String']['input']>;
  tags?: InputMaybe<Array<Scalars['String']['input']>>;
};

/** A scenario is created from a name. It gets no identifier, unless it takes a role, and is known by its UUID. Its parameter values are set with `setInstanceParameter`. */
export type CreateScenarioInput = {
  /** Whether an action the scenario does not name is enabled. Defaults to the value of the scenario copied from, or else to false. */
  allActionsEnabled?: InputMaybe<Scalars['Boolean']['input']>;
  /** A scenario whose parameter values the new one starts with. They are copied once: the new scenario does not follow later changes to it. */
  copyFrom?: InputMaybe<Scalars['UUID']['input']>;
  description?: InputMaybe<Scalars['String']['input']>;
  /** Optional UUID for the new scenario. */
  id?: InputMaybe<Scalars['UUID']['input']>;
  isSelectable?: Scalars['Boolean']['input'];
  /** The role the scenario takes: BASELINE or PROGRESS_TRACKING, when the instance has none yet. */
  kind?: InputMaybe<ScenarioKind>;
  name: Scalars['String']['input'];
};

export enum DataEvidenceKind {
  Estimated = 'ESTIMATED',
  ExplicitZero = 'EXPLICIT_ZERO',
  Observed = 'OBSERVED',
  ProviderDefault = 'PROVIDER_DEFAULT'
}

export enum DataPointCommentReviewState {
  Resolved = 'RESOLVED',
  Unresolved = 'UNRESOLVED'
}

/** A group's role on a dataset. Viewers may read it, editors may also change its data. ADMIN, which also allows deleting the dataset, can be read but not granted: deleting datasets is left to instance admins. */
export enum DatasetGrantRole {
  Admin = 'ADMIN',
  Editor = 'EDITOR',
  Viewer = 'VIEWER'
}

/** A metric of an existing instance dataset. It must hold changes, not levels. */
export type DatasetSourceInput = {
  datasetId: Scalars['UUID']['input'];
  /** May be omitted when the dataset has a single metric. */
  metricId?: InputMaybe<Scalars['UUID']['input']>;
};

export enum DatasetSourceReferenceTarget {
  All = 'ALL',
  Dataset = 'DATASET',
  DataPoint = 'DATA_POINT'
}

/** Exactly one transformation of a dataset binding. Order in the containing list is execution order. */
export type DatasetTransformationInput = {
  assignDimension?: InputMaybe<AssignDimensionInput>;
  dropNulls?: InputMaybe<Scalars['Boolean']['input']>;
  ensureUnit?: InputMaybe<EnsureUnitInput>;
  filterColumn?: InputMaybe<FilterColumnInput>;
  filterDimension?: InputMaybe<FilterDimensionInput>;
  filterTemporal?: InputMaybe<FilterTemporalInput>;
  indexTemporal?: InputMaybe<Scalars['Boolean']['input']>;
  remapLegacyYears?: InputMaybe<Scalars['Boolean']['input']>;
  renameColumn?: InputMaybe<RenameColumnInput>;
  renameItem?: InputMaybe<RenameItemInput>;
  selectMetric?: InputMaybe<Scalars['Boolean']['input']>;
  setForecastFrom?: InputMaybe<SetForecastFromInput>;
  tagOperation?: InputMaybe<TagOperationInput>;
};

/** Which governance level is applicable for an action */
export enum DecisionLevel {
  Eu = 'EU',
  Municipality = 'MUNICIPALITY',
  Nation = 'NATION'
}

/** Desired (benificial) direction for the values of the output of a node */
export enum DesiredOutcome {
  Decreasing = 'decreasing',
  Increasing = 'increasing'
}

export type DimensionCategoryItemInput = {
  id?: InputMaybe<Scalars['UUID']['input']>;
  identifier?: InputMaybe<Scalars['String']['input']>;
  label: Scalars['String']['input'];
};

export enum DimensionKind {
  Common = 'COMMON',
  Node = 'NODE',
  Scenario = 'SCENARIO'
}

export type DimensionSumRuleInput = {
  dimension: Scalars['String']['input'];
  enforcement: ValidationRuleEnforcement;
  target?: Scalars['Float']['input'];
  tolerance?: Scalars['Float']['input'];
};

/** Exactly one transformation of an edge binding. Order in the containing list is execution order. Only the dimension-reshaping transformations are accepted until edges execute the shared transform pipeline. */
export type EdgeTransformationInput = {
  assignDimension?: InputMaybe<AssignDimensionInput>;
  filterDimension?: InputMaybe<FilterDimensionInput>;
};

/** How much of the model editor the user may use: FULL is the whole editor; DATASETS, for a dataset contributor, is the datasets granted to them and the read-only context their editor needs. */
export enum EditorAccess {
  Datasets = 'DATASETS',
  Full = 'FULL'
}

/** The categories of one dimension that an effect touches. */
export type EffectCategoriesInput = {
  categoryIds: Array<Scalars['UUID']['input']>;
  dimensionId: Scalars['UUID']['input'];
};

/** One category of one dimension. */
export type EffectCategoryInput = {
  categoryId: Scalars['UUID']['input'];
  dimensionId: Scalars['UUID']['input'];
};

/** Where an effect's numbers come from. They are added to the target, so they must be changes, not levels. */
export type EffectSourceInput = {
  dataset?: InputMaybe<DatasetSourceInput>;
  newDataset?: InputMaybe<NewDatasetSourceInput>;
  node?: InputMaybe<OutputPortRefInput>;
};

/** One cell of a new effect's data. */
export type EffectValueInput = {
  /** One category for each dimension of the effect; empty when it has none. */
  categories?: Array<EffectCategoryInput>;
  value: Scalars['Float']['input'];
  year: Scalars['Int']['input'];
};

export type EnsureUnitInput = {
  unit: Scalars['String']['input'];
};

export type FailAssistantInvocationInput = {
  aborted?: Scalars['Boolean']['input'];
  completionToken: Scalars['String']['input'];
  errorCode: Scalars['String']['input'];
  invocationId: Scalars['UUID']['input'];
};

export type FilterColumnInput = {
  column: Scalars['String']['input'];
  dropCol?: Scalars['Boolean']['input'];
  exclude?: Scalars['Boolean']['input'];
  flatten?: Scalars['Boolean']['input'];
  ref?: InputMaybe<Scalars['String']['input']>;
  value?: InputMaybe<Scalars['String']['input']>;
  values?: Array<Scalars['String']['input']>;
};

export type FilterDimensionInput = {
  allowEmpty?: Scalars['Boolean']['input'];
  categories?: Array<Scalars['String']['input']>;
  dimension: Scalars['String']['input'];
  exclude?: Scalars['Boolean']['input'];
  flatten?: Scalars['Boolean']['input'];
  groups?: Array<Scalars['String']['input']>;
};

export type FilterTemporalInput = {
  maxYear?: InputMaybe<Scalars['Int']['input']>;
  minYear?: InputMaybe<Scalars['Int']['input']>;
};

export type FormulaConfigInput = {
  formula: Scalars['String']['input'];
};

export type FrameworkConfigInput = {
  baselineYear: Scalars['Int']['input'];
  frameworkId: Scalars['ID']['input'];
  /** Identifier for the model instance. Needs to be unique. */
  instanceIdentifier: Scalars['ID']['input'];
  /** Name for the framework configuration instance. Typically the name of the organization. */
  name: Scalars['String']['input'];
  /** Name of the organization. If not set, it will be determined through the user's credentials, if possible. */
  organizationName?: InputMaybe<Scalars['String']['input']>;
  /** Target year for model. */
  targetYear?: InputMaybe<Scalars['Int']['input']>;
  /** UUID for the new framework config. If not set, will be generated automatically. */
  uuid?: InputMaybe<Scalars['UUID']['input']>;
};

/** An enumeration. */
export enum FrameworksMeasureTemplateDefaultValueScalingChoices {
  /** Population */
  Population = 'POPULATION'
}

/** An enumeration. */
export enum FrameworksMeasureTemplatePriorityChoices {
  /** High */
  High = 'HIGH',
  /** Low */
  Low = 'LOW',
  /** Medium */
  Medium = 'MEDIUM'
}

/** One year of a goal. */
export type GoalValueInput = {
  /** An amount in the node's unit; or, with a reference year, the change relative to that year's value: -0.65 is a reduction of 65 %. */
  value: Scalars['Float']['input'];
  year: Scalars['Int']['input'];
};

export enum IndicatorComposition {
  None = 'NONE',
  Sum = 'SUM',
  WeightedMean = 'WEIGHTED_MEAN'
}

export enum IndicatorStatus {
  Computed = 'COMPUTED',
  NotComputable = 'NOT_COMPUTABLE'
}

export type InputPortBindingInput = {
  datasetId?: InputMaybe<Scalars['UUID']['input']>;
  metricId?: InputMaybe<Scalars['UUID']['input']>;
  sourceNodeId?: InputMaybe<Scalars['UUID']['input']>;
  sourcePortId?: InputMaybe<Scalars['UUID']['input']>;
  transformations?: InputMaybe<Array<DatasetTransformationInput>>;
};

export type InputPortInput = {
  id?: InputMaybe<Scalars['UUID']['input']>;
  identifier?: InputMaybe<Scalars['String']['input']>;
  /** Null keeps the existing value when `id` names an existing port; defaults to true for new ports. */
  isEditable?: InputMaybe<Scalars['Boolean']['input']>;
  /** Written into the active request locale; translations in other languages are preserved when `id` names an existing port. */
  label?: InputMaybe<Scalars['String']['input']>;
  multi?: Scalars['Boolean']['input'];
  quantity?: InputMaybe<Scalars['String']['input']>;
  requiredDimensions?: InputMaybe<Array<Scalars['String']['input']>>;
  /** Semantic role from the node class's input port declarations. Null keeps the existing role when `id` names an existing port. */
  role?: InputMaybe<Scalars['String']['input']>;
  unit?: InputMaybe<Scalars['String']['input']>;
};

export type InstanceContext = {
  hostname?: InputMaybe<Scalars['String']['input']>;
  identifier?: InputMaybe<Scalars['ID']['input']>;
  locale?: InputMaybe<Scalars['String']['input']>;
  preview?: InputMaybe<PreviewMode>;
  /** Run the model in fault-tolerant mode: quarantine node failures and report them as node status (via the node editor) instead of aborting the whole computation. For draft model editing; defaults to false. See docs/architecture/fault-tolerance.md. */
  tolerateNodeFailures?: Scalars['Boolean']['input'];
  version?: InputMaybe<Scalars['UUID']['input']>;
};

/** An instance's goal for an outcome node. */
export type InstanceGoalInput = {
  label?: InputMaybe<Scalars['String']['input']>;
  /** If given, the values are changes relative to the node's value in this year, which has to be an inventory year of the instance. Omitted: the values are amounts. */
  referenceYear?: InputMaybe<Scalars['Int']['input']>;
  /** One or more years after the last inventory year. */
  values: Array<GoalValueInput>;
};

export enum InstanceMemberRole {
  Admin = 'ADMIN',
  Editor = 'EDITOR',
  Reviewer = 'REVIEWER',
  SuperAdmin = 'SUPER_ADMIN',
  Viewer = 'VIEWER'
}

export enum LowHigh {
  High = 'HIGH',
  Low = 'LOW'
}

export type MeasureDataPointInput = {
  /** Value for the data point (set to null to remove) */
  value?: InputMaybe<Scalars['Float']['input']>;
  /** Year of the data point. If not given, defaults to the baseline year for the framework instance. */
  year?: InputMaybe<Scalars['Int']['input']>;
};

export type MeasureInput = {
  dataPoints?: InputMaybe<Array<MeasureDataPointInput>>;
  /** Internal notes for the measure instance */
  internalNotes?: InputMaybe<Scalars['String']['input']>;
  /** ID (or UUID) of the measure template within a framework */
  measureTemplateId: Scalars['ID']['input'];
};

export enum ModelAction {
  Add = 'ADD',
  Change = 'CHANGE',
  Delete = 'DELETE',
  View = 'VIEW'
}

export type NzcCityEssentialData = {
  /** Population of the city */
  population: Scalars['Int']['input'];
  /** Share of renewables in energy production (low or high) */
  renewableMix: LowHigh;
  /** Average yearly temperature (low or high) */
  temperature: LowHigh;
};

/** A new dataset owned by the action, with a zero in the start year for every kept category. */
export type NewDatasetSourceInput = {
  /** Narrowing of the target's categories, per dimension; a dimension not named keeps all of them. */
  categories?: InputMaybe<Array<EffectCategoriesInput>>;
};

export type NoGapsRuleInput = {
  enforcement?: ValidationRuleEnforcement;
};

export type NodeConfigInput = {
  action?: InputMaybe<ActionConfigInput>;
  formula?: InputMaybe<FormulaConfigInput>;
  pipeline?: InputMaybe<PipelineConfigInput>;
  simple?: InputMaybe<SimpleConfigInput>;
};

export enum NodeErrorPhase {
  Computation = 'COMPUTATION',
  Initialization = 'INITIALIZATION'
}

export enum NodeKind {
  Action = 'ACTION',
  Formula = 'FORMULA',
  Pipeline = 'PIPELINE',
  Simple = 'SIMPLE'
}

export enum NodeLayoutSource {
  Auto = 'AUTO',
  User = 'USER'
}

export type NodePortRefInput = {
  nodeUuid: Scalars['UUID']['input'];
  /** Omit to let the server choose. On the source side that is the node's only output port; on the target side a free matching port is reused, or a new one is instantiated from the node class's port declarations. */
  portId?: InputMaybe<Scalars['UUID']['input']>;
};

export enum NodeStatus {
  Degraded = 'DEGRADED',
  Failed = 'FAILED',
  Incomplete = 'INCOMPLETE',
  Ok = 'OK'
}

export enum OperationMessageKind {
  Error = 'ERROR',
  Info = 'INFO',
  Permission = 'PERMISSION',
  Validation = 'VALIDATION',
  Warning = 'WARNING'
}

export enum OrganizationAccessRole {
  Admin = 'ADMIN',
  Editor = 'EDITOR',
  Viewer = 'VIEWER'
}

export type OutputMetricInput = {
  columnId?: InputMaybe<Scalars['String']['input']>;
  id: Scalars['String']['input'];
  label?: InputMaybe<Scalars['String']['input']>;
  portId?: InputMaybe<Scalars['UUID']['input']>;
  quantity?: InputMaybe<Scalars['String']['input']>;
  unit: Scalars['String']['input'];
};

export type OutputPortInput = {
  columnId?: InputMaybe<Scalars['String']['input']>;
  /** Asserted exact dimensions; null infers them from the inputs, an empty list asserts a scalar. */
  dimensions?: InputMaybe<Array<Scalars['String']['input']>>;
  id?: InputMaybe<Scalars['UUID']['input']>;
  identifier?: InputMaybe<Scalars['String']['input']>;
  /** Null keeps the existing value when `id` names an existing port; defaults to true for new ports. */
  isEditable?: InputMaybe<Scalars['Boolean']['input']>;
  /** Written into the active request locale; translations in other languages are preserved when `id` names an existing port. */
  label?: InputMaybe<Scalars['String']['input']>;
  quantity?: InputMaybe<Scalars['String']['input']>;
  /** Semantic role from the node class's output port declarations. Null keeps the existing role when `id` names an existing port. */
  role?: InputMaybe<Scalars['String']['input']>;
  unit: Scalars['String']['input'];
};

/** An output port of a node. */
export type OutputPortRefInput = {
  nodeId: Scalars['UUID']['input'];
  /** May be omitted when the node has a single output. */
  portId?: InputMaybe<Scalars['UUID']['input']>;
};

export enum ParameterOwner {
  Framework = 'FRAMEWORK',
  Instance = 'INSTANCE'
}

/** A value for one parameter, in the field that matches its type. */
export type ParameterValueInput = {
  boolValue?: InputMaybe<Scalars['Boolean']['input']>;
  id: Scalars['ID']['input'];
  numberValue?: InputMaybe<Scalars['Float']['input']>;
  stringValue?: InputMaybe<Scalars['String']['input']>;
};

export type PipelineConfigInput = {
  description?: InputMaybe<Scalars['String']['input']>;
  operations: Scalars['JSON']['input'];
  outputRef?: InputMaybe<Scalars['String']['input']>;
};

/** Whether each selected cell is checked, or their sum per year. */
export enum PlausibilityAggregation {
  Cell = 'CELL',
  Sum = 'SUM'
}

export enum PlausibilityDenominator {
  None = 'NONE',
  Population = 'POPULATION'
}

/** Whether the bounds apply to the value, or to its ratio to an earlier year. */
export enum PlausibilityReference {
  Absolute = 'ABSOLUTE',
  PreviousYear = 'PREVIOUS_YEAR'
}

/** Which slice of an instance to resolve. `PUBLISHED` (default) serves the latest published revision; `DRAFT` serves the editor's in-progress state and requires edit permission on the instance. */
export enum PreviewMode {
  Draft = 'DRAFT',
  Published = 'PUBLISHED'
}

export enum PrimaryLayoutClass {
  Action = 'ACTION',
  ContextSource = 'CONTEXT_SOURCE',
  Core = 'CORE',
  GhostableContextSource = 'GHOSTABLE_CONTEXT_SOURCE',
  Outcome = 'OUTCOME'
}

/** How a problem or advisory finding is presented. */
export enum ProblemSeverity {
  Error = 'ERROR',
  Warning = 'WARNING'
}

export type RegisterUserInput = {
  email: Scalars['String']['input'];
  firstName?: InputMaybe<Scalars['String']['input']>;
  frameworkId?: InputMaybe<Scalars['ID']['input']>;
  invitationToken?: InputMaybe<Scalars['String']['input']>;
  lastName?: InputMaybe<Scalars['String']['input']>;
  password: Scalars['String']['input'];
};

export type RenameColumnInput = {
  column: Scalars['String']['input'];
  newName?: InputMaybe<Scalars['String']['input']>;
};

export type RenameItemInput = {
  allowMissing?: Scalars['Boolean']['input'];
  column: Scalars['String']['input'];
  newItem: Scalars['String']['input'];
  oldItem: Scalars['String']['input'];
};

export type RequiresMetricRuleInput = {
  enforcement: ValidationRuleEnforcement;
  metric: Scalars['String']['input'];
};

export enum ScenarioKind {
  Baseline = 'BASELINE',
  Custom = 'CUSTOM',
  Default = 'DEFAULT',
  ProgressTracking = 'PROGRESS_TRACKING'
}

/** Enum for search operator. */
export enum SearchOperatorEnum {
  And = 'AND',
  Or = 'OR'
}

export type SetForecastFromInput = {
  year: Scalars['Int']['input'];
};

/** Who may change a shape that a framework template declares. */
export enum ShapeOwner {
  Framework = 'FRAMEWORK',
  Instance = 'INSTANCE'
}

export type SimpleConfigInput = {
  nodeClass: Scalars['String']['input'];
};

export enum SubmissionKind {
  Inventory = 'INVENTORY'
}

export enum SubmissionStatus {
  Draft = 'DRAFT',
  Final = 'FINAL',
  InReview = 'IN_REVIEW',
  Superseded = 'SUPERSEDED'
}

export type TagOperationInput = {
  tag: Scalars['String']['input'];
};

export type UpdateActionGroupInput = {
  color?: InputMaybe<Scalars['String']['input']>;
  identifier?: InputMaybe<Scalars['String']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  nextSibling?: InputMaybe<Scalars['UUID']['input']>;
  previousSibling?: InputMaybe<Scalars['UUID']['input']>;
};

export type UpdateDataPointCommentInput = {
  isReview?: InputMaybe<Scalars['Boolean']['input']>;
  isSticky?: InputMaybe<Scalars['Boolean']['input']>;
  reviewState?: InputMaybe<DataPointCommentReviewState>;
  text?: InputMaybe<Scalars['String']['input']>;
};

/** Changes to a data point's value and evidence. Its coordinates (date, metric, dimension categories) are its identity and cannot be changed; to move a value, delete the data point and create a new one. */
export type UpdateDataPointInput = {
  /** How the value was obtained; null clears it. A confirmed zero (EXPLICIT_ZERO) requires the value to be zero, and must be cleared or changed in the same write that changes the value. */
  evidenceKind?: InputMaybe<DataEvidenceKind>;
  /** Grade from one of the dataset's quality schemes; null clears it. */
  qualityLevelId?: InputMaybe<Scalars['UUID']['input']>;
  value?: InputMaybe<Scalars['Float']['input']>;
};

export type UpdateDataPointItemInput = {
  dataPointId: Scalars['ID']['input'];
  input: UpdateDataPointInput;
};

export type UpdateDataSourceInput = {
  authority?: InputMaybe<Scalars['String']['input']>;
  description?: InputMaybe<Scalars['String']['input']>;
  edition?: InputMaybe<Scalars['String']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  url?: InputMaybe<Scalars['String']['input']>;
};

/** Change what a dataset binding carries or does. */
export type UpdateDatasetBindingInput = {
  metricId?: InputMaybe<Scalars['ID']['input']>;
  tags?: InputMaybe<Array<Scalars['String']['input']>>;
  /** Replaces the whole list; order is execution order. */
  transformations?: InputMaybe<Array<DatasetTransformationInput>>;
};

export type UpdateDatasetInput = {
  datasetId: Scalars['UUID']['input'];
  identifier?: InputMaybe<Scalars['String']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
};

export type UpdateDatasetMetricInput = {
  label?: InputMaybe<Scalars['String']['input']>;
  /** Quantity-kind identifier of what the metric measures. Set to null to clear. */
  quantity?: InputMaybe<Scalars['ID']['input']>;
  unit?: InputMaybe<Scalars['String']['input']>;
};

export type UpdateDimensionCategoryInput = {
  categoryId: Scalars['UUID']['input'];
  identifier?: InputMaybe<Scalars['String']['input']>;
  label?: InputMaybe<Scalars['String']['input']>;
  nextSibling?: InputMaybe<Scalars['ID']['input']>;
  previousSibling?: InputMaybe<Scalars['ID']['input']>;
};

export type UpdateDimensionInput = {
  dimensionId: Scalars['UUID']['input'];
  name?: InputMaybe<Scalars['String']['input']>;
};

/** Change what an edge binding does. */
export type UpdateEdgeBindingInput = {
  tags?: InputMaybe<Array<Scalars['String']['input']>>;
  /** Replaces the whole list; order is execution order. */
  transformations?: InputMaybe<Array<EdgeTransformationInput>>;
};

/** Partial update of one input port. Unset fields are left untouched. */
export type UpdateInputPortInput = {
  identifier?: InputMaybe<Scalars['String']['input']>;
  isEditable?: InputMaybe<Scalars['Boolean']['input']>;
  /** Written into the active request locale; translations in other languages are preserved. */
  label?: InputMaybe<Scalars['String']['input']>;
  multi?: InputMaybe<Scalars['Boolean']['input']>;
  quantity?: InputMaybe<Scalars['String']['input']>;
  requiredDimensions?: InputMaybe<Array<Scalars['String']['input']>>;
  role?: InputMaybe<Scalars['String']['input']>;
  unit?: InputMaybe<Scalars['String']['input']>;
};

export type UpdateNodeInput = {
  allowNulls?: InputMaybe<Scalars['Boolean']['input']>;
  color?: InputMaybe<Scalars['String']['input']>;
  config?: InputMaybe<NodeConfigInput>;
  description?: InputMaybe<Scalars['String']['input']>;
  i18n?: InputMaybe<Scalars['JSON']['input']>;
  inputDimensions?: InputMaybe<Array<Scalars['String']['input']>>;
  inputPorts?: InputMaybe<Array<InputPortInput>>;
  isOutcome?: InputMaybe<Scalars['Boolean']['input']>;
  isVisible?: InputMaybe<Scalars['Boolean']['input']>;
  kind?: InputMaybe<NodeKind>;
  minimumYear?: InputMaybe<Scalars['Int']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  nodeGroup?: InputMaybe<Scalars['ID']['input']>;
  order?: InputMaybe<Scalars['Int']['input']>;
  outputMetrics?: InputMaybe<Array<OutputMetricInput>>;
  outputPorts?: InputMaybe<Array<OutputPortInput>>;
  params?: InputMaybe<Scalars['JSON']['input']>;
  shortDescription?: InputMaybe<Scalars['String']['input']>;
  shortName?: InputMaybe<Scalars['String']['input']>;
  tags?: InputMaybe<Array<Scalars['String']['input']>>;
};

export type UpdateNodeLayoutInput = {
  nodeId: Scalars['ID']['input'];
  source?: NodeLayoutSource;
  x: Scalars['Float']['input'];
  y: Scalars['Float']['input'];
};

/** Partial update of one output port. Unset fields are left untouched. */
export type UpdateOutputPortInput = {
  columnId?: InputMaybe<Scalars['String']['input']>;
  /** Asserted exact dimensions; null infers them from the inputs, an empty list asserts a scalar. */
  dimensions?: InputMaybe<Array<Scalars['String']['input']>>;
  identifier?: InputMaybe<Scalars['String']['input']>;
  isEditable?: InputMaybe<Scalars['Boolean']['input']>;
  /** Written into the active request locale; translations in other languages are preserved. */
  label?: InputMaybe<Scalars['String']['input']>;
  quantity?: InputMaybe<Scalars['String']['input']>;
  role?: InputMaybe<Scalars['String']['input']>;
  unit?: InputMaybe<Scalars['String']['input']>;
};

export type UpdateScenarioInput = {
  allActionsEnabled?: InputMaybe<Scalars['Boolean']['input']>;
  description?: InputMaybe<Scalars['String']['input']>;
  isSelectable?: InputMaybe<Scalars['Boolean']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
};

/** Which operation a validation problem blocks. BLOCK_EDIT rejects edits that introduce it; BLOCK_PUBLISH allows edits but blocks publication; BLOCK_SUBMISSION allows edits and publication but blocks finalising a submission. Each tier also blocks the ones after it. */
export enum ValidationRuleEnforcement {
  BlockEdit = 'BLOCK_EDIT',
  BlockPublish = 'BLOCK_PUBLISH',
  BlockSubmission = 'BLOCK_SUBMISSION'
}

export type ValidationRuleInput = {
  /** The rule; set exactly one variant field. */
  rule: ValidationRuleSpecInput;
  /** Identity of an existing rule to keep; omit for a new rule. */
  uuid?: InputMaybe<Scalars['UUID']['input']>;
};

/** One validation rule; exactly one variant field must be set. */
export type ValidationRuleSpecInput = {
  dimensionSum?: InputMaybe<DimensionSumRuleInput>;
  noGaps?: InputMaybe<NoGapsRuleInput>;
  requiresMetric?: InputMaybe<RequiresMetricRuleInput>;
  valueRange?: InputMaybe<ValueRangeRuleInput>;
};

export type ValueRangeRuleInput = {
  allowZero?: Scalars['Boolean']['input'];
  enforcement: ValidationRuleEnforcement;
  exclusiveMax?: Scalars['Boolean']['input'];
  exclusiveMin?: Scalars['Boolean']['input'];
  max?: InputMaybe<Scalars['Float']['input']>;
  min?: InputMaybe<Scalars['Float']['input']>;
};

export enum VisualizationKind {
  Group = 'group',
  Node = 'node'
}
