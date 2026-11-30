export {
  FED_BRACKETS_2026,
  IRS_2026,
  allocateProRataCents,
  centsToDollars,
  clampCents,
  compute2026FederalIncomeTax,
  computeAuditRisk,
  computeDutyBenchmark,
  computeForm7203,
  computeQbi199A2026,
  computeSCorpScenario,
  computeScheduleCBaseline,
  computeSolo401kScheduleC,
  computeSolo401kScorp,
  formatCents,
  formatDollarsWhole,
  formatPct,
  getSolo401kLimits2026,
  runScorpOptimization,
} from './engine.mjs';

export {
  normalizeAgeBand,
  normalizeDutyRow,
  normalizeFilingStatus,
  normalizeForm7203Json,
  normalizeLoanType,
  normalizeScorpScenarioJson,
  resolveCentsField,
} from './normalize.mjs';

export {
  formatForm7203Csv,
  formatForm7203Markdown,
  formatOptimizeCsv,
  formatOptimizeMarkdown,
} from './formatters.mjs';
