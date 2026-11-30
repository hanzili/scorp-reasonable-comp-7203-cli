import { IRS_2026 } from './engine.mjs';

const VALID_FILING_STATUSES = new Set(['mfj', 'single', 'hoh', 'mfs']);
const VALID_AGE_BANDS = new Set(['under50', 'age50to59', 'age60to63']);
const VALID_LOAN_TYPES = new Set([
  'direct_formal_note',
  'direct_open_account',
  'third_party_guaranteed',
]);

export function normalizeFilingStatus(raw, fallback = 'mfj') {
  if (raw === undefined || raw === null || raw === '') return fallback;
  const key = String(raw).trim().toLowerCase();
  const aliases = {
    married_filing_jointly: 'mfj',
    married: 'mfj',
    joint: 'mfj',
    single: 'single',
    head_of_household: 'hoh',
    hoh: 'hoh',
    married_filing_separately: 'mfs',
    mfs: 'mfs',
    mfj: 'mfj',
  };
  const resolved = aliases[key] || key;
  if (!VALID_FILING_STATUSES.has(resolved)) {
    throw new RangeError(
      `Invalid filingStatus "${raw}". Expected one of: mfj, single, hoh, mfs.`,
    );
  }
  return resolved;
}

export function normalizeAgeBand(raw, fallback = 'under50') {
  if (raw === undefined || raw === null || raw === '') return fallback;
  const key = String(raw).trim().toLowerCase().replace(/[\s_-]+/g, '');
  const aliases = {
    under50: 'under50',
    '<50': 'under50',
    age50to59: 'age50to59',
    '50to59': 'age50to59',
    '50-59': 'age50to59',
    age60to63: 'age60to63',
    '60to63': 'age60to63',
    '60-63': 'age60to63',
  };
  const resolved = aliases[key] || raw;
  if (!VALID_AGE_BANDS.has(resolved)) {
    throw new RangeError(
      `Invalid ownerAgeBand "${raw}". Expected one of: under50, age50to59, age60to63.`,
    );
  }
  return resolved;
}

export function normalizeLoanType(raw, fallback = 'direct_formal_note') {
  if (raw === undefined || raw === null || raw === '') return fallback;
  const key = String(raw).trim().toLowerCase();
  if (VALID_LOAN_TYPES.has(key)) return key;
  throw new RangeError(
    `Invalid loanType "${raw}". Expected one of: direct_formal_note, direct_open_account, third_party_guaranteed.`,
  );
}

/**
 * Reads either an explicit integer-cent key (e.g. `netProfitBeforeSalaryCents`)
 * or a human-friendly dollar key (e.g. `netProfitBeforeSalary`, converted via `Math.round(val * 100)`).
 */
export function resolveCentsField(obj, centsKey, dollarKey, fallbackCents = 0) {
  if (obj && obj[centsKey] !== undefined && obj[centsKey] !== null) {
    const n = Number(obj[centsKey]);
    if (!Number.isFinite(n)) {
      throw new RangeError(`Invalid numeric field "${centsKey}": ${obj[centsKey]}`);
    }
    return Math.round(n);
  }
  if (obj && dollarKey && obj[dollarKey] !== undefined && obj[dollarKey] !== null) {
    const n = Number(obj[dollarKey]);
    if (!Number.isFinite(n)) {
      throw new RangeError(`Invalid numeric field "${dollarKey}": ${obj[dollarKey]}`);
    }
    return Math.round(n * 100);
  }
  return Math.round(fallbackCents);
}

function resolveNumberField(obj, key, fallback = 0) {
  if (obj && obj[key] !== undefined && obj[key] !== null) {
    const n = Number(obj[key]);
    if (!Number.isFinite(n)) {
      throw new RangeError(`Invalid numeric field "${key}": ${obj[key]}`);
    }
    return n;
  }
  return fallback;
}

function resolveBoolField(obj, key, fallback = false) {
  if (obj && obj[key] !== undefined && obj[key] !== null) {
    if (typeof obj[key] === 'boolean') return obj[key];
    const s = String(obj[key]).trim().toLowerCase();
    if (['true', '1', 'yes'].includes(s)) return true;
    if (['false', '0', 'no'].includes(s)) return false;
  }
  return fallback;
}

export function normalizeDutyRow(raw, idx = 0) {
  const hourlyRateCents = resolveCentsField(raw, 'hourlyRateCents', 'hourlyRate', 0);
  const annualHours = resolveNumberField(raw, 'annualHours', 0);
  return {
    id: String(raw?.id || `duty-${idx + 1}`),
    category: String(raw?.category || 'General'),
    roleTitle: String(raw?.roleTitle || raw?.role || `Role #${idx + 1}`),
    blsCode: String(raw?.blsCode || ''),
    proficiency: String(raw?.proficiency || 'Median'),
    annualHours,
    hourlyRateCents,
  };
}

export function normalizeScorpScenarioJson(rawJson) {
  if (!rawJson || typeof rawJson !== 'object' || Array.isArray(rawJson)) {
    throw new TypeError('Scenario JSON must be a JSON object.');
  }
  const src =
    rawJson.inputs && typeof rawJson.inputs === 'object'
      ? rawJson.inputs
      : rawJson.scenario && typeof rawJson.scenario === 'object'
      ? rawJson.scenario
      : rawJson;

  const filingStatus = normalizeFilingStatus(src.filingStatus, 'mfj');
  const defaultStdDed = IRS_2026.STANDARD_DEDUCTION[filingStatus];

  const inputs = {
    entityName: String(
      src.entityName || rawJson.entityName || 'Unnamed S-Corporation',
    ),
    shareholderName: String(
      src.shareholderName || rawJson.shareholderName || 'Shareholder (100%)',
    ),
    taxYear: Math.round(resolveNumberField(src, 'taxYear', rawJson.taxYear ?? 2026)),
    ownershipPct: resolveNumberField(src, 'ownershipPct', 100),
    filingStatus,
    netProfitBeforeSalaryCents: resolveCentsField(
      src,
      'netProfitBeforeSalaryCents',
      'netProfitBeforeSalary',
      0,
    ),
    proposedW2SalaryCents: resolveCentsField(
      src,
      'proposedW2SalaryCents',
      'proposedW2Salary',
      0,
    ),
    plannedDistributionsCents: resolveCentsField(
      src,
      'plannedDistributionsCents',
      'plannedDistributions',
      0,
    ),
    healthInsurance2PctCents: resolveCentsField(
      src,
      'healthInsurance2PctCents',
      'healthInsurance2Pct',
      0,
    ),
    otherTaxableIncomeCents: resolveCentsField(
      src,
      'otherTaxableIncomeCents',
      'otherTaxableIncome',
      0,
    ),
    standardOrItemizedDeductionCents: resolveCentsField(
      src,
      'standardOrItemizedDeductionCents',
      'standardOrItemizedDeduction',
      defaultStdDed,
    ),
    stateTaxRatePct: resolveNumberField(src, 'stateTaxRatePct', 0),
    stateScorpSurchargePct: resolveNumberField(src, 'stateScorpSurchargePct', 0),
    stateScorpMinTaxCents: resolveCentsField(
      src,
      'stateScorpMinTaxCents',
      'stateScorpMinTax',
      0,
    ),
    ubiaCents: resolveCentsField(src, 'ubiaCents', 'ubia', 0),
    isSstb: resolveBoolField(src, 'isSstb', false),
    enableSolo401k: resolveBoolField(src, 'enableSolo401k', true),
    ownerAgeBand: normalizeAgeBand(src.ownerAgeBand, 'under50'),
    sCorpAdminCostCents: resolveCentsField(
      src,
      'sCorpAdminCostCents',
      'sCorpAdminCost',
      240_000,
    ),
  };

  const rawDuties = Array.isArray(rawJson.duties)
    ? rawJson.duties
    : Array.isArray(src.duties)
    ? src.duties
    : [];
  const duties = rawDuties.map((d, i) => normalizeDutyRow(d, i));

  return { inputs, duties };
}

export function normalizeForm7203Json(rawJson) {
  if (!rawJson || typeof rawJson !== 'object' || Array.isArray(rawJson)) {
    throw new TypeError('Form 7203 basis JSON must be a JSON object.');
  }
  const src =
    rawJson.form7203 && typeof rawJson.form7203 === 'object'
      ? rawJson.form7203
      : rawJson;

  const metadata = {
    entityName: String(
      src.entityName ||
        rawJson.inputs?.entityName ||
        rawJson.entityName ||
        'Unnamed S-Corporation',
    ),
    shareholderName: String(
      src.shareholderName ||
        rawJson.inputs?.shareholderName ||
        rawJson.shareholderName ||
        'Shareholder (100%)',
    ),
    taxYear: Math.round(
      resolveNumberField(
        src,
        'taxYear',
        rawJson.inputs?.taxYear ?? rawJson.taxYear ?? 2026,
      ),
    ),
  };

  const rawDebts = Array.isArray(src.debts) ? src.debts : [];
  const debts = rawDebts.map((d, i) => ({
    id: String(d?.id || `debt-${i + 1}`),
    label: String(d?.label || `Loan #${i + 1}`),
    loanType: normalizeLoanType(d?.loanType, 'direct_formal_note'),
    begFaceBalanceCents: resolveCentsField(
      d,
      'begFaceBalanceCents',
      'begFaceBalance',
      0,
    ),
    begDebtBasisCents: resolveCentsField(
      d,
      'begDebtBasisCents',
      'begDebtBasis',
      0,
    ),
    newLoanAdvancesCents: resolveCentsField(
      d,
      'newLoanAdvancesCents',
      'newLoanAdvances',
      0,
    ),
    principalRepaymentsCents: resolveCentsField(
      d,
      'principalRepaymentsCents',
      'principalRepayments',
      0,
    ),
  }));

  const rawLosses = Array.isArray(src.lossCategories) ? src.lossCategories : [];
  const lossCategories = rawLosses.map((c, i) => ({
    id: String(c?.id || `loss-${i + 1}`),
    label: String(c?.label || `Loss Category #${i + 1}`),
    k1Reference: String(c?.k1Reference || ''),
    priorYearSuspendedCents: resolveCentsField(
      c,
      'priorYearSuspendedCents',
      'priorYearSuspended',
      0,
    ),
    currentYearLossCents: resolveCentsField(
      c,
      'currentYearLossCents',
      'currentYearLoss',
      0,
    ),
  }));

  const form7203 = {
    begStockBasisCents: resolveCentsField(
      src,
      'begStockBasisCents',
      'begStockBasis',
      0,
    ),
    capitalContributionsCents: resolveCentsField(
      src,
      'capitalContributionsCents',
      'capitalContributions',
      0,
    ),
    ordinaryBusinessIncomeCents: resolveCentsField(
      src,
      'ordinaryBusinessIncomeCents',
      'ordinaryBusinessIncome',
      0,
    ),
    separatelyStatedIncomeCents: resolveCentsField(
      src,
      'separatelyStatedIncomeCents',
      'separatelyStatedIncome',
      0,
    ),
    taxExemptIncomeCents: resolveCentsField(
      src,
      'taxExemptIncomeCents',
      'taxExemptIncome',
      0,
    ),
    excessDepletionCents: resolveCentsField(
      src,
      'excessDepletionCents',
      'excessDepletion',
      0,
    ),
    nonDividendDistributionsCents: resolveCentsField(
      src,
      'nonDividendDistributionsCents',
      'nonDividendDistributions',
      0,
    ),
    nondeductibleExpensesCents: resolveCentsField(
      src,
      'nondeductibleExpensesCents',
      'nondeductibleExpenses',
      0,
    ),
    electLossesBeforeNondeductible1367g: resolveBoolField(
      src,
      'electLossesBeforeNondeductible1367g',
      false,
    ),
    debts,
    lossCategories,
  };

  return { form7203, metadata };
}
