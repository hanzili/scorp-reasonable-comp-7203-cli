// ============================================================================
// 2026 IRS STATUTORY CONSTANTS (INTEGER CENTS)
// Exact parity with SCorpCompSheet (https://scorp.hanzilla.co)
// ============================================================================

export const IRS_2026 = {
  TAX_YEAR: 2026,
  SS_WAGE_BASE_CENTS: 18_450_000, // $184,500
  SS_RATE_EMPLOYEE: 0.062,
  SS_RATE_EMPLOYER: 0.062,
  SS_RATE_TOTAL: 0.124,
  MED_RATE_EMPLOYEE: 0.0145,
  MED_RATE_EMPLOYER: 0.0145,
  MED_RATE_TOTAL: 0.029,
  ADDL_MED_RATE: 0.009,
  SE_NET_EARNINGS_FACTOR: 0.9235,
  SOLO_401K_EE_LIMIT_CENTS: 2_450_000, // $24,500
  SOLO_401K_CATCHUP_50_CENTS: 800_000, // $8,000
  SOLO_401K_SUPER_CATCHUP_60_63_CENTS: 1_125_000, // $11,250 (SECURE 2.0)
  SOLO_401K_415C_BASE_CAP_CENTS: 7_200_000, // $72,000
  ADDL_MED_THRESHOLDS: {
    single: 20_000_000, // $200,000
    hoh: 20_000_000, // $200,000
    mfj: 25_000_000, // $250,000
    mfs: 12_500_000, // $125,000
  },
  QBI_THRESHOLDS: {
    single: { thresholdCents: 20_175_000, phaseInRangeCents: 5_000_000 }, // $201,750 / $50,000
    hoh: { thresholdCents: 20_175_000, phaseInRangeCents: 5_000_000 },
    mfs: { thresholdCents: 20_175_000, phaseInRangeCents: 5_000_000 },
    mfj: { thresholdCents: 40_350_000, phaseInRangeCents: 10_000_000 }, // $403,500 / $100,000
  },
  STANDARD_DEDUCTION: {
    single: 1_610_000, // $16,100
    mfs: 1_610_000,
    hoh: 2_415_000, // $24,150
    mfj: 3_220_000, // $32,200
  },
};

export const FED_BRACKETS_2026 = {
  mfj: [
    { upToCents: 2_480_000, rate: 0.1 },
    { upToCents: 10_080_000, rate: 0.12 },
    { upToCents: 21_140_000, rate: 0.22 },
    { upToCents: 40_355_000, rate: 0.24 },
    { upToCents: 51_245_000, rate: 0.32 },
    { upToCents: 76_870_000, rate: 0.35 },
    { upToCents: Number.MAX_SAFE_INTEGER, rate: 0.37 },
  ],
  single: [
    { upToCents: 1_240_000, rate: 0.1 },
    { upToCents: 5_040_000, rate: 0.12 },
    { upToCents: 10_570_000, rate: 0.22 },
    { upToCents: 20_177_500, rate: 0.24 },
    { upToCents: 25_622_500, rate: 0.32 },
    { upToCents: 64_060_000, rate: 0.35 },
    { upToCents: Number.MAX_SAFE_INTEGER, rate: 0.37 },
  ],
  hoh: [
    { upToCents: 1_770_000, rate: 0.1 },
    { upToCents: 6_745_000, rate: 0.12 },
    { upToCents: 10_570_000, rate: 0.22 },
    { upToCents: 20_175_000, rate: 0.24 },
    { upToCents: 25_620_000, rate: 0.32 },
    { upToCents: 64_060_000, rate: 0.35 },
    { upToCents: Number.MAX_SAFE_INTEGER, rate: 0.37 },
  ],
  mfs: [
    { upToCents: 1_240_000, rate: 0.1 },
    { upToCents: 5_040_000, rate: 0.12 },
    { upToCents: 10_570_000, rate: 0.22 },
    { upToCents: 20_177_500, rate: 0.24 },
    { upToCents: 25_622_500, rate: 0.32 },
    { upToCents: 38_435_000, rate: 0.35 },
    { upToCents: Number.MAX_SAFE_INTEGER, rate: 0.37 },
  ],
};

// ============================================================================
// FORMATTING & INTEGER-CENT HELPERS
// ============================================================================

export function formatCents(cents, signed = false) {
  const safe = Number.isFinite(cents) ? Math.round(cents) : 0;
  const neg = safe < 0;
  const abs = Math.abs(safe) / 100;
  const formatted = abs.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (neg) return `-$${formatted}`;
  if (signed && safe > 0) return `+$${formatted}`;
  return `$${formatted}`;
}

export function formatDollarsWhole(cents, signed = false) {
  const safe = Number.isFinite(cents) ? Math.round(cents / 100) : 0;
  const neg = safe < 0;
  const formatted = Math.abs(safe).toLocaleString('en-US', {
    maximumFractionDigits: 0,
  });
  if (neg) return `-$${formatted}`;
  if (signed && safe > 0) return `+$${formatted}`;
  return `$${formatted}`;
}

export function formatPct(val, digits = 1) {
  if (!Number.isFinite(val)) return '0.0%';
  return `${val.toFixed(digits)}%`;
}

export function clampCents(n, min = 0) {
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.round(n));
}

export function centsToDollars(cents) {
  const safe = Number.isFinite(cents) ? Math.round(cents) : 0;
  return Number((safe / 100).toFixed(2));
}

/**
 * Largest-Remainder integer-cent allocation.
 * Guarantees sum(allocated) === totalCents with $0.00 penny drift.
 */
export function allocateProRataCents(totalCents, weights) {
  const n = weights.length;
  if (n === 0 || totalCents <= 0) return new Array(n).fill(0);
  const cleanWeights = weights.map((w) => Math.max(0, w));
  const sumW = cleanWeights.reduce((acc, w) => acc + w, 0);
  if (sumW <= 0) return new Array(n).fill(0);

  const exact = cleanWeights.map((w) => (totalCents * w) / sumW);
  const floors = exact.map((x) => Math.floor(x));
  let remainder = Math.round(totalCents) - floors.reduce((a, b) => a + b, 0);

  const indexed = exact
    .map((x, idx) => ({ idx, frac: x - floors[idx], weight: cleanWeights[idx] }))
    .sort((a, b) => b.frac - a.frac || b.weight - a.weight || a.idx - b.idx);

  for (let i = 0; i < indexed.length && remainder > 0; i += 1) {
    if (indexed[i].weight > 0) {
      floors[indexed[i].idx] += 1;
      remainder -= 1;
    }
  }
  return floors;
}

// ============================================================================
// 2026 FEDERAL INCOME TAX, SOLO 401(K) & §199A QBI CALCULATORS
// ============================================================================

export function compute2026FederalIncomeTax(taxableIncomeCents, filingStatus) {
  const income = Math.max(0, Math.round(taxableIncomeCents));
  const brackets = FED_BRACKETS_2026[filingStatus];
  if (!brackets) {
    throw new RangeError(`Unsupported filing status "${filingStatus}".`);
  }
  if (income === 0) {
    return { taxCents: 0, marginalRatePct: brackets[0].rate * 100 };
  }

  let prevCap = 0;
  let taxFloat = 0;
  let marginalRate = brackets[0].rate;

  for (const b of brackets) {
    if (income > prevCap) {
      const slice = Math.min(income, b.upToCents) - prevCap;
      taxFloat += slice * b.rate;
      marginalRate = b.rate;
      prevCap = b.upToCents;
    } else {
      break;
    }
  }

  return {
    taxCents: Math.round(taxFloat),
    marginalRatePct: Math.round(marginalRate * 100),
  };
}

export function getSolo401kLimits2026(ageBand) {
  const catchUpCents =
    ageBand === 'age60to63'
      ? IRS_2026.SOLO_401K_SUPER_CATCHUP_60_63_CENTS
      : ageBand === 'age50to59'
      ? IRS_2026.SOLO_401K_CATCHUP_50_CENTS
      : 0;
  return {
    eeBaseLimitCents: IRS_2026.SOLO_401K_EE_LIMIT_CENTS,
    catchUpCents,
    total415cCapCents: IRS_2026.SOLO_401K_415C_BASE_CAP_CENTS + catchUpCents,
  };
}

export function computeSolo401kScorp(w2CashSalaryCents, enabled, ageBand) {
  const limits = getSolo401kLimits2026(ageBand);
  const maxDeferral = limits.eeBaseLimitCents + limits.catchUpCents;
  if (!enabled || w2CashSalaryCents <= 0) {
    return {
      enabled,
      employeeDeferralLimitCents: limits.eeBaseLimitCents,
      catchUpLimitCents: limits.catchUpCents,
      total415cCapCents: limits.total415cCapCents,
      employeeDeferralCents: 0,
      employerContributionCents: 0,
      totalContributionCents: 0,
    };
  }

  const salary = Math.max(0, Math.round(w2CashSalaryCents));
  const employeeDeferralCents = Math.min(maxDeferral, salary);
  // Catch-up contributions do NOT reduce the §415(c) $72,000 base room
  const baseDeferralUsed = Math.min(limits.eeBaseLimitCents, employeeDeferralCents);
  const maxEmployerRoom = Math.max(
    0,
    IRS_2026.SOLO_401K_415C_BASE_CAP_CENTS - baseDeferralUsed,
  );
  // S-Corp employer profit-sharing = 25% of W-2 wages
  const employerContributionCents = Math.min(
    Math.round(salary * 0.25),
    maxEmployerRoom,
  );

  return {
    enabled: true,
    employeeDeferralLimitCents: limits.eeBaseLimitCents,
    catchUpLimitCents: limits.catchUpCents,
    total415cCapCents: limits.total415cCapCents,
    employeeDeferralCents,
    employerContributionCents,
    totalContributionCents: employeeDeferralCents + employerContributionCents,
  };
}

export function computeSolo401kScheduleC(netAdjustedSeEarningsCents, enabled, ageBand) {
  const limits = getSolo401kLimits2026(ageBand);
  const maxDeferral = limits.eeBaseLimitCents + limits.catchUpCents;
  if (!enabled || netAdjustedSeEarningsCents <= 0) {
    return {
      enabled,
      employeeDeferralLimitCents: limits.eeBaseLimitCents,
      catchUpLimitCents: limits.catchUpCents,
      total415cCapCents: limits.total415cCapCents,
      employeeDeferralCents: 0,
      employerContributionCents: 0,
      totalContributionCents: 0,
    };
  }

  const net = Math.max(0, Math.round(netAdjustedSeEarningsCents));
  const employeeDeferralCents = Math.min(maxDeferral, net);
  const baseDeferralUsed = Math.min(limits.eeBaseLimitCents, employeeDeferralCents);
  const maxEmployerRoom = Math.max(
    0,
    IRS_2026.SOLO_401K_415C_BASE_CAP_CENTS - baseDeferralUsed,
  );
  // Schedule C employer profit-sharing = 20% of (Net Profit - 1/2 SE Tax)
  const rawEmployer = Math.round(net * 0.2);
  // Total contribution cannot exceed net adjusted SE income
  const employerContributionCents = Math.min(
    rawEmployer,
    maxEmployerRoom,
    Math.max(0, net - employeeDeferralCents),
  );

  return {
    enabled: true,
    employeeDeferralLimitCents: limits.eeBaseLimitCents,
    catchUpLimitCents: limits.catchUpCents,
    total415cCapCents: limits.total415cCapCents,
    employeeDeferralCents,
    employerContributionCents,
    totalContributionCents: employeeDeferralCents + employerContributionCents,
  };
}

/**
 * 2026 IRC §199A Qualified Business Income (QBI) Deduction
 * Implements exact 2026 thresholds ($201,750 Single / $403,500 MFJ),
 * $50K / $100K phase-in range, SSTB phase-out, and W-2 / UBIA wage limit:
 *   min(20% × QBI, max(50% × W-2, 25% × W-2 + 2.5% × UBIA))
 */
export function computeQbi199A2026(params) {
  const qbiCents = Math.max(0, Math.round(params.qbiCents));
  const w2Wages = Math.max(0, Math.round(params.w2WagesForQbiCents));
  const ubia = Math.max(0, Math.round(params.ubiaCents));
  const taxableBeforeQbi = Math.max(0, Math.round(params.taxableIncomeBeforeQbiCents));
  const { thresholdCents, phaseInRangeCents } =
    IRS_2026.QBI_THRESHOLDS[params.filingStatus];
  const upperBoundCents = thresholdCents + phaseInRangeCents;

  const tentativeFullCents = Math.round(qbiCents * 0.2);
  const wageLimit50PctCents = Math.round(w2Wages * 0.5);
  const wageLimit25PlusUbiaCents = Math.round(w2Wages * 0.25 + ubia * 0.025);
  const effectiveWageLimitCents = Math.max(
    wageLimit50PctCents,
    wageLimit25PlusUbiaCents,
  );

  let status = 'below_threshold';
  let rawDeductionCents = tentativeFullCents;

  if (taxableBeforeQbi <= thresholdCents) {
    status = 'below_threshold';
    rawDeductionCents = tentativeFullCents;
  } else if (taxableBeforeQbi >= upperBoundCents) {
    status = 'above_threshold';
    if (params.isSstb) {
      rawDeductionCents = 0;
    } else {
      rawDeductionCents = Math.min(tentativeFullCents, effectiveWageLimitCents);
    }
  } else {
    status = 'phase_in';
    const phaseRatio = (taxableBeforeQbi - thresholdCents) / phaseInRangeCents;
    if (params.isSstb) {
      const applicablePct = 1 - phaseRatio;
      const reducedTentative = tentativeFullCents * applicablePct;
      const reducedWageLimit = effectiveWageLimitCents * applicablePct;
      const excess = Math.max(0, reducedTentative - reducedWageLimit);
      rawDeductionCents = Math.round(reducedTentative - excess * phaseRatio);
    } else {
      const excess = Math.max(0, tentativeFullCents - effectiveWageLimitCents);
      rawDeductionCents = Math.round(tentativeFullCents - excess * phaseRatio);
    }
  }

  // Overall IRC §199A(a)(2) limit: cannot exceed 20% of taxable income before QBI
  const overallTaxableCapCents = Math.round(taxableBeforeQbi * 0.2);
  const qbiDeductionCents = Math.max(
    0,
    Math.min(rawDeductionCents, overallTaxableCapCents),
  );
  const uncappedIfNoWageLimit = Math.min(tentativeFullCents, overallTaxableCapCents);
  const wageLimitedByCents = Math.max(0, uncappedIfNoWageLimit - qbiDeductionCents);

  return {
    qbiCents,
    w2WagesForQbiCents: w2Wages,
    ubiaCents: ubia,
    taxableIncomeBeforeQbiCents: taxableBeforeQbi,
    thresholdCents,
    phaseInRangeCents,
    status,
    isSstb: Boolean(params.isSstb),
    tentativeQbiDeductionCents: tentativeFullCents,
    wageLimit50PctCents,
    wageLimit25PlusUbiaCents,
    effectiveWageLimitCents,
    qbiDeductionCents,
    wageLimitedByCents,
  };
}

// ============================================================================
// SCHEDULE C (SINGLE-MEMBER LLC) vs. S-CORPORATION TAX ENGINE (2026)
// ============================================================================

export function computeScheduleCBaseline(inputs) {
  const netProfit = Math.max(0, Math.round(inputs.netProfitBeforeSalaryCents));
  const seNetEarnings = Math.round(netProfit * IRS_2026.SE_NET_EARNINGS_FACTOR);

  const ssTax = Math.round(
    Math.min(seNetEarnings, IRS_2026.SS_WAGE_BASE_CENTS) * IRS_2026.SS_RATE_TOTAL,
  );
  const medTax = Math.round(seNetEarnings * IRS_2026.MED_RATE_TOTAL);
  const addlMedThreshold = IRS_2026.ADDL_MED_THRESHOLDS[inputs.filingStatus];
  const addlMedTax = Math.round(
    Math.max(0, seNetEarnings - addlMedThreshold) * IRS_2026.ADDL_MED_RATE,
  );
  const totalSeTax = ssTax + medTax + addlMedTax;
  // 50% SE tax deduction applies to OASDI + regular Medicare (excludes 0.9% Addl Medicare)
  const halfSeDeduction = Math.round((ssTax + medTax) * 0.5);

  const netAdjustedSe = Math.max(0, netProfit - halfSeDeduction);
  const solo401k = computeSolo401kScheduleC(
    netAdjustedSe,
    inputs.enableSolo401k,
    inputs.ownerAgeBand,
  );
  const healthDeduction = Math.min(
    Math.max(0, Math.round(inputs.healthInsurance2PctCents)),
    Math.max(0, netAdjustedSe - solo401k.totalContributionCents),
  );

  // Per IRS Form 8995 instructions, QBI is reduced by 1/2 SE tax, SE health, and SE retirement
  const qbiCents = Math.max(
    0,
    netProfit - halfSeDeduction - healthDeduction - solo401k.totalContributionCents,
  );

  const agi =
    netProfit +
    Math.round(inputs.otherTaxableIncomeCents) -
    halfSeDeduction -
    healthDeduction -
    solo401k.totalContributionCents;
  const taxableBeforeQbi = Math.max(
    0,
    agi - Math.max(0, Math.round(inputs.standardOrItemizedDeductionCents)),
  );

  // Sole proprietor / SMLLC has $0 W-2 wages paid to the owner
  const qbi = computeQbi199A2026({
    qbiCents,
    w2WagesForQbiCents: 0,
    ubiaCents: inputs.ubiaCents,
    taxableIncomeBeforeQbiCents: taxableBeforeQbi,
    filingStatus: inputs.filingStatus,
    isSstb: inputs.isSstb,
  });

  const taxableIncome = Math.max(0, taxableBeforeQbi - qbi.qbiDeductionCents);
  const { taxCents: fedTax, marginalRatePct } = compute2026FederalIncomeTax(
    taxableIncome,
    inputs.filingStatus,
  );
  const stateTax = Math.round(
    taxableBeforeQbi * (Math.max(0, inputs.stateTaxRatePct) / 100),
  );
  const totalTax = totalSeTax + fedTax + stateTax;
  const netCash =
    netProfit +
    Math.round(inputs.otherTaxableIncomeCents) -
    totalTax -
    healthDeduction -
    solo401k.totalContributionCents;

  return {
    netProfitCents: netProfit,
    seNetEarningsCents: seNetEarnings,
    socialSecurityTaxCents: ssTax,
    medicareTaxCents: medTax,
    additionalMedicareTaxCents: addlMedTax,
    totalSeTaxCents: totalSeTax,
    halfSeDeductionCents: halfSeDeduction,
    solo401k,
    healthInsuranceDeductionCents: healthDeduction,
    taxableIncomeBeforeQbiCents: taxableBeforeQbi,
    qbi,
    taxableIncomeCents: taxableIncome,
    federalIncomeTaxCents: fedTax,
    marginalFedRatePct: marginalRatePct,
    stateTaxCents: stateTax,
    totalTaxCents: totalTax,
    netCashAfterTaxAndRetirementCents: netCash,
  };
}

export function computeSCorpScenario(inputs, w2CashSalaryCents, scheduleCBaseline) {
  const schedC = scheduleCBaseline || computeScheduleCBaseline(inputs);
  const netProfit = Math.max(0, Math.round(inputs.netProfitBeforeSalaryCents));
  const salary = Math.max(0, Math.round(w2CashSalaryCents));
  const health2Pct = Math.max(0, Math.round(inputs.healthInsurance2PctCents));
  const adminCost = Math.max(0, Math.round(inputs.sCorpAdminCostCents));

  // FICA taxes on W-2 cash salary (2% shareholder health insurance is EXEMPT from FICA!)
  const ssWages = Math.min(salary, IRS_2026.SS_WAGE_BASE_CENTS);
  const employerSs = Math.round(ssWages * IRS_2026.SS_RATE_EMPLOYER);
  const employeeSs = Math.round(ssWages * IRS_2026.SS_RATE_EMPLOYEE);
  const employerMed = Math.round(salary * IRS_2026.MED_RATE_EMPLOYER);
  const employeeMed = Math.round(salary * IRS_2026.MED_RATE_EMPLOYEE);
  const addlMedThreshold = IRS_2026.ADDL_MED_THRESHOLDS[inputs.filingStatus];
  const additionalMedicare = Math.round(
    Math.max(0, salary - addlMedThreshold) * IRS_2026.ADDL_MED_RATE,
  );

  const employerFica = employerSs + employerMed;
  const employeeFica = employeeSs + employeeMed + additionalMedicare;
  const totalFica = employerFica + employeeFica;

  // Solo 401(k): Employee deferral + 25% of W-2 cash salary employer profit-sharing
  const solo401k = computeSolo401kScorp(
    salary,
    inputs.enableSolo401k,
    inputs.ownerAgeBand,
  );

  // S-Corp Form 1120-S Ordinary Business Income (K-1 Box 1)
  const preEntityTaxK1 =
    netProfit -
    salary -
    employerFica -
    health2Pct -
    solo401k.employerContributionCents -
    adminCost;

  // State S-Corp entity-level surcharge (e.g., CA 1.5% with $800 min)
  const rawStateEntityTax =
    inputs.stateScorpSurchargePct > 0
      ? Math.round(
          Math.max(0, preEntityTaxK1) * (inputs.stateScorpSurchargePct / 100),
        )
      : 0;
  const stateScorpEntityTax = Math.max(
    Math.max(0, Math.round(inputs.stateScorpMinTaxCents)),
    rawStateEntityTax,
  );

  const k1OrdinaryIncome = preEntityTaxK1 - stateScorpEntityTax;

  // 2% Shareholder Health Insurance W-2 Box Tie-Out (IRS Notice 2008-1):
  // Included in W-2 Box 1 (Federal Taxable), EXCLUDED from Box 3 (SS) & Box 5 (Medicare)
  const w2Box1Wages = Math.max(
    0,
    salary + health2Pct - solo401k.employeeDeferralCents,
  );
  const w2Box3SsWages = ssWages;
  const w2Box5MedWages = salary;
  // Form 1040 Schedule 1 Line 17 above-the-line deduction (capped by Box 1 + deferral earned income)
  const schedule1HealthDeduction = Math.min(health2Pct, salary + health2Pct);

  // Individual AGI: W-2 Box 1 + K-1 Box 1 + Other Income - Schedule 1 Health Deduction
  const agi =
    w2Box1Wages +
    k1OrdinaryIncome +
    Math.round(inputs.otherTaxableIncomeCents) -
    schedule1HealthDeduction;

  const taxableBeforeQbi = Math.max(
    0,
    agi - Math.max(0, Math.round(inputs.standardOrItemizedDeductionCents)),
  );

  // §199A QBI: K-1 Ordinary Income is QBI; W-2 Wages for QBI (Rev. Proc. 2019-11) = Box 1 + 401(k) Deferral
  const qbiW2Wages = salary + health2Pct;
  const qbi = computeQbi199A2026({
    qbiCents: Math.max(0, k1OrdinaryIncome),
    w2WagesForQbiCents: qbiW2Wages,
    ubiaCents: inputs.ubiaCents,
    taxableIncomeBeforeQbiCents: taxableBeforeQbi,
    filingStatus: inputs.filingStatus,
    isSstb: inputs.isSstb,
  });

  const taxableIncome = Math.max(0, taxableBeforeQbi - qbi.qbiDeductionCents);
  const { taxCents: fedTax, marginalRatePct } = compute2026FederalIncomeTax(
    taxableIncome,
    inputs.filingStatus,
  );
  const stateTax = Math.round(
    taxableBeforeQbi * (Math.max(0, inputs.stateTaxRatePct) / 100),
  );

  const totalTaxBeforeAdmin =
    totalFica + fedTax + stateTax + stateScorpEntityTax;
  const totalTaxAndAdmin = totalTaxBeforeAdmin + adminCost;

  const ficaSavingsVsLlc = schedC.totalSeTaxCents - totalFica;
  const qbiDeltaVsLlc = qbi.qbiDeductionCents - schedC.qbi.qbiDeductionCents;
  const netSavingsVsLlc = schedC.totalTaxCents - totalTaxAndAdmin;
  const grossSavingsBeforeAdmin = schedC.totalTaxCents - totalTaxBeforeAdmin;

  const netCash =
    netProfit +
    Math.round(inputs.otherTaxableIncomeCents) -
    totalTaxAndAdmin -
    health2Pct -
    solo401k.totalContributionCents;

  return {
    w2CashSalaryCents: salary,
    employerSsTaxCents: employerSs,
    employeeSsTaxCents: employeeSs,
    employerMedTaxCents: employerMed,
    employeeMedTaxCents: employeeMed,
    additionalMedicareTaxCents: additionalMedicare,
    employerFicaCents: employerFica,
    employeeFicaCents: employeeFica,
    totalFicaCents: totalFica,
    solo401k,
    healthInsurance2PctCents: health2Pct,
    w2Box1WagesCents: w2Box1Wages,
    w2Box3SsWagesCents: w2Box3SsWages,
    w2Box5MedWagesCents: w2Box5MedWages,
    schedule1HealthDeductionCents: schedule1HealthDeduction,
    k1OrdinaryIncomeCents: k1OrdinaryIncome,
    taxableIncomeBeforeQbiCents: taxableBeforeQbi,
    qbi,
    taxableIncomeCents: taxableIncome,
    federalIncomeTaxCents: fedTax,
    marginalFedRatePct: marginalRatePct,
    stateTaxCents: stateTax,
    stateScorpEntityTaxCents: stateScorpEntityTax,
    sCorpAdminCostCents: adminCost,
    totalTaxAndAdminCents: totalTaxAndAdmin,
    totalTaxBeforeAdminCents: totalTaxBeforeAdmin,
    ficaSavingsVsLlcCents: ficaSavingsVsLlc,
    qbiDeltaVsLlcCents: qbiDeltaVsLlc,
    netSavingsVsLlcCents: netSavingsVsLlc,
    grossSavingsBeforeAdminCents: grossSavingsBeforeAdmin,
    netCashAfterTaxAndRetirementCents: netCash,
  };
}

// ============================================================================
// COST-APPROACH REASONABLE COMPENSATION DUTY ALLOCATOR & IRS AUDIT RISK METER
// ============================================================================

export function computeDutyBenchmark(duties = []) {
  const totalAnnualHours = duties.reduce(
    (acc, d) => acc + Math.max(0, d.annualHours),
    0,
  );
  const rows = duties.map((d) => {
    const hrs = Math.max(0, d.annualHours);
    const rate = Math.max(0, Math.round(d.hourlyRateCents));
    const annualValueCents = Math.round(hrs * rate);
    return {
      ...d,
      annualHours: hrs,
      hourlyRateCents: rate,
      weeklyHours: Number((hrs / 52).toFixed(2)),
      pctOfTime: totalAnnualHours > 0 ? (hrs / totalAnnualHours) * 100 : 0,
      annualValueCents,
    };
  });

  const benchmarkSalaryCents = rows.reduce(
    (acc, r) => acc + r.annualValueCents,
    0,
  );
  const weightedAvgHourlyRateCents =
    totalAnnualHours > 0
      ? Math.round(benchmarkSalaryCents / totalAnnualHours)
      : 0;

  return {
    rows,
    totalAnnualHours,
    totalWeeklyHours: Number((totalAnnualHours / 52).toFixed(2)),
    weightedAvgHourlyRateCents,
    benchmarkSalaryCents,
    lowRangeCents: Math.round(benchmarkSalaryCents * 0.9),
    highRangeCents: Math.round(benchmarkSalaryCents * 1.1),
  };
}

export function computeAuditRisk(inputs, benchmark) {
  const profit = Math.max(1, inputs.netProfitBeforeSalaryCents);
  const w2 = Math.max(0, inputs.proposedW2SalaryCents);
  const dist = Math.max(0, inputs.plannedDistributionsCents);
  const bench = Math.max(1, benchmark.benchmarkSalaryCents);

  const w2ToProfitRatioPct = (w2 / profit) * 100;
  const w2ToBenchmarkRatioPct = (w2 / bench) * 100;
  const distributionToW2Ratio = w2 > 0 ? dist / w2 : dist > 0 ? 99 : 0;

  const factors = [];
  let riskScore = 10; // Baseline S-Corp examination floor

  // 1. Zero W-2 with positive distributions (IRS Rev. Rul. 74-44 / Radtke automatic trigger)
  if (w2 === 0 && dist > 0) {
    riskScore += 75;
    factors.push({
      code: 'ZERO_W2_WITH_DIST',
      severity: 'severe',
      label: '$0 W-2 Salary With Active Shareholder Distributions',
      detail:
        'IRS Revenue Ruling 74-44 allows recharacterizing distributions as wages plus 100% payroll tax penalties when an active officer takes $0 W-2 salary.',
    });
  } else if (w2ToProfitRatioPct < 25 && inputs.netProfitBeforeSalaryCents >= 6_000_000) {
    riskScore += 35;
    factors.push({
      code: 'LOW_W2_TO_PROFIT',
      severity: 'high',
      label: `W-2 Salary Is Only ${w2ToProfitRatioPct.toFixed(1)}% of Pre-Salary Net Profit`,
      detail:
        'Setting W-2 compensation below 25% of net operating profit on a profitable S-Corp raises IRS DIF exam scores unless substantiated by passive capital or non-owner staff revenue.',
    });
  } else {
    factors.push({
      code: 'HEALTHY_W2_TO_PROFIT',
      severity: 'pass',
      label: `W-2 Ratio (${w2ToProfitRatioPct.toFixed(1)}% of Profit) Above 25% Screening Floor`,
      detail:
        'Proposed officer wages represent a defensible share of pre-salary earnings relative to typical IRS screening flags.',
    });
  }

  // 2. Cost-Approach Benchmark Alignment
  if (benchmark.totalAnnualHours <= 0) {
    riskScore += 25;
    factors.push({
      code: 'NO_DUTY_STUDY',
      severity: 'high',
      label: 'No Cost-Approach Job Duty Allocation Documented',
      detail:
        'IRS Reasonable Compensation Job Aid favors contemporaneous task-and-hour benchmarking over arbitrary 60/40 rules of thumb.',
    });
  } else if (w2ToBenchmarkRatioPct < 75) {
    riskScore += 35;
    factors.push({
      code: 'BELOW_COST_BENCHMARK_SEVERE',
      severity: 'severe',
      label: `Proposed W-2 (${w2ToBenchmarkRatioPct.toFixed(0)}% of Duty Benchmark) Significantly Underpaid`,
      detail: `Your Cost-Approach duty study yields ${formatCents(benchmark.benchmarkSalaryCents)}/yr. Paying more than 25% below replacement cost exposes the S-Corp to Watson-style IRS reclassification.`,
    });
  } else if (w2ToBenchmarkRatioPct < 90) {
    riskScore += 18;
    factors.push({
      code: 'BELOW_COST_BENCHMARK_CAUTION',
      severity: 'caution',
      label: `Proposed W-2 (${w2ToBenchmarkRatioPct.toFixed(0)}% of Duty Benchmark) Below 90% Safe Corridor`,
      detail: `Consider raising W-2 wages into the ${formatDollarsWhole(benchmark.lowRangeCents)}–${formatDollarsWhole(benchmark.highRangeCents)} Cost-Approach corridor.`,
    });
  } else {
    factors.push({
      code: 'BENCHMARK_ALIGNED',
      severity: 'pass',
      label: `Aligned With Cost-Approach Benchmark (${w2ToBenchmarkRatioPct.toFixed(0)}% of Study)`,
      detail: `Proposed W-2 meets or exceeds the ${formatCents(benchmark.lowRangeCents)}–${formatCents(benchmark.highRangeCents)} documented replacement-cost range.`,
    });
  }

  // 3. Distribution-to-W-2 Ratio
  if (w2 > 0 && distributionToW2Ratio > 3.0) {
    riskScore += 20;
    factors.push({
      code: 'HIGH_DIST_TO_W2',
      severity: 'caution',
      label: `Distributions Are ${distributionToW2Ratio.toFixed(1)}× Officer W-2 Wages`,
      detail:
        'High distribution multiples (>3.0× W-2) attract scrutiny unless supported by substantial equipment, inventory, IP, or multi-employee leverage.',
    });
  } else if (w2 > 0) {
    factors.push({
      code: 'BALANCED_DIST_RATIO',
      severity: 'pass',
      label: `Distribution-to-W-2 Multiple (${distributionToW2Ratio.toFixed(2)}×) Within Normal Range`,
      detail:
        'Planned non-dividend distributions are proportionate to officer W-2 compensation.',
    });
  }

  // 4. 2% Health Insurance Reporting Check
  if (inputs.healthInsurance2PctCents > 0) {
    factors.push({
      code: 'HEALTH_2PCT_W2_BOX1',
      severity: 'pass',
      label: '2% Shareholder Health Insurance Mapped to W-2 Box 1 Only',
      detail: `${formatCents(inputs.healthInsurance2PctCents)} added to W-2 Box 1 (exempt from FICA Boxes 3 & 5) to protect the Schedule 1 deduction under IRS Notice 2008-1.`,
    });
  }

  const clampedScore = Math.min(100, Math.max(0, Math.round(riskScore)));
  const tier =
    clampedScore >= 70
      ? 'Severe'
      : clampedScore >= 45
      ? 'High'
      : clampedScore >= 25
      ? 'Moderate'
      : 'Low';

  return {
    score: clampedScore,
    tier,
    w2ToProfitRatioPct,
    w2ToBenchmarkRatioPct,
    distributionToW2Ratio,
    factors,
  };
}

// ============================================================================
// FULL W-2 SALARY SWEEP ($1,000 INCREMENTS) & MASTER OPTIMIZATION ENGINE
// ============================================================================

export function runScorpOptimization(inputs, duties = []) {
  const scheduleC = computeScheduleCBaseline(inputs);
  const dutyBenchmark = computeDutyBenchmark(duties);
  const proposed = computeSCorpScenario(
    inputs,
    inputs.proposedW2SalaryCents,
    scheduleC,
  );
  const auditRisk = computeAuditRisk(inputs, dutyBenchmark);

  // Determine sweep bounds in exact $1,000 (100,000 cents) increments
  const stepCents = 100_000; // $1,000
  const maxFeasibleProfit = Math.max(
    0,
    inputs.netProfitBeforeSalaryCents -
      inputs.healthInsurance2PctCents -
      inputs.sCorpAdminCostCents,
  );
  // Keep W-2 sweep sensible up to 92% of feasible profit and max $300K
  const maxSweepCents = Math.min(
    30_000_000,
    Math.floor((maxFeasibleProfit * 0.92) / stepCents) * stepCents,
  );
  const minSweepCents = maxSweepCents >= 2_000_000 ? 2_000_000 : 0;

  const sweep = [];
  for (let w2 = minSweepCents; w2 <= maxSweepCents; w2 += stepCents) {
    const res = computeSCorpScenario(inputs, w2, scheduleC);
    sweep.push({
      w2SalaryCents: w2,
      totalFicaCents: res.totalFicaCents,
      qbiDeductionCents: res.qbi.qbiDeductionCents,
      solo401kTotalCents: res.solo401k.totalContributionCents,
      totalTaxAndAdminCents: res.totalTaxAndAdminCents,
      netSavingsVsLlcCents: res.netSavingsVsLlcCents,
      meetsBenchmark: w2 >= dutyBenchmark.lowRangeCents,
    });
  }

  if (sweep.length === 0) {
    const res = computeSCorpScenario(inputs, 0, scheduleC);
    sweep.push({
      w2SalaryCents: 0,
      totalFicaCents: res.totalFicaCents,
      qbiDeductionCents: res.qbi.qbiDeductionCents,
      solo401kTotalCents: res.solo401k.totalContributionCents,
      totalTaxAndAdminCents: res.totalTaxAndAdminCents,
      netSavingsVsLlcCents: res.netSavingsVsLlcCents,
      meetsBenchmark: true,
    });
  }

  let unconstrainedOptimal = sweep[0];
  for (const pt of sweep) {
    if (pt.netSavingsVsLlcCents > unconstrainedOptimal.netSavingsVsLlcCents) {
      unconstrainedOptimal = pt;
    }
  }

  // Audit-Defensible Optimal: highest savings at or above Cost-Approach Benchmark floor
  const benchmarkFloor = dutyBenchmark.benchmarkSalaryCents;
  const defensibleCandidates = sweep.filter(
    (pt) => pt.w2SalaryCents >= benchmarkFloor,
  );
  let defensibleOptimal =
    defensibleCandidates.length > 0
      ? defensibleCandidates[0]
      : sweep[sweep.length - 1];
  for (const pt of defensibleCandidates) {
    if (pt.netSavingsVsLlcCents > defensibleOptimal.netSavingsVsLlcCents) {
      defensibleOptimal = pt;
    }
  }

  // Estimate S-Corp break-even net profit (where netSavingsVsLlc turns positive at 40% salary ratio)
  let breakEvenProfitEstimateCents = 8_500_000;
  for (let p = 4_000_000; p <= 25_000_000; p += 500_000) {
    const probeInputs = {
      ...inputs,
      netProfitBeforeSalaryCents: p,
      proposedW2SalaryCents: Math.round(p * 0.4),
    };
    const probeRes = computeSCorpScenario(
      probeInputs,
      probeInputs.proposedW2SalaryCents,
    );
    if (probeRes.netSavingsVsLlcCents > 0) {
      breakEvenProfitEstimateCents = p;
      break;
    }
  }

  return {
    scheduleC,
    proposed,
    dutyBenchmark,
    auditRisk,
    sweep,
    unconstrainedOptimal,
    defensibleOptimal,
    breakEvenProfitEstimateCents,
  };
}

// ============================================================================
// IRS FORM 7203 — SHAREHOLDER STOCK & DEBT BASIS ROLLFORWARD ($0.00 TIE-OUT)
// ============================================================================

export function computeForm7203(inputs) {
  const begStockBasis = clampCents(inputs.begStockBasisCents);
  const contributions = clampCents(inputs.capitalContributionsCents);
  const ordIncome = clampCents(inputs.ordinaryBusinessIncomeCents);
  const sepIncome = clampCents(inputs.separatelyStatedIncomeCents);
  const taxExempt = clampCents(inputs.taxExemptIncomeCents);
  const excessDepletion = clampCents(inputs.excessDepletionCents);
  const distributions = clampCents(inputs.nonDividendDistributionsCents);
  const nondeductible = clampCents(inputs.nondeductibleExpensesCents);
  const debts = Array.isArray(inputs.debts) ? inputs.debts : [];
  const lossCategories = Array.isArray(inputs.lossCategories)
    ? inputs.lossCategories
    : [];

  const totalGrossIncome = ordIncome + sepIncome + taxExempt + excessDepletion;

  // Current-year losses & prior-year suspended carryforwards
  const totalCurrentYearLosses = lossCategories.reduce(
    (acc, c) => acc + clampCents(c.currentYearLossCents),
    0,
  );
  const totalAvailableLosses = lossCategories.reduce(
    (acc, c) =>
      acc +
      clampCents(c.priorYearSuspendedCents) +
      clampCents(c.currentYearLossCents),
    0,
  );

  // Separate direct shareholder loans vs. excluded third-party guaranteed bank loans
  const directDebts = debts.filter(
    (d) => d.loanType !== 'third_party_guaranteed',
  );
  const excludedGuaranteedLoansCents = debts
    .filter((d) => d.loanType === 'third_party_guaranteed')
    .reduce(
      (acc, d) =>
        acc +
        clampCents(d.begFaceBalanceCents) +
        clampCents(d.newLoanAdvancesCents) -
        Math.min(
          clampCents(d.principalRepaymentsCents),
          clampCents(d.begFaceBalanceCents) + clampCents(d.newLoanAdvancesCents),
        ),
      0,
    );

  // IRC §1367(b)(2)(B) & Treas. Reg. §1.1367-2(c):
  // Debt basis is restored FIRST from "Net Increase" = Current-Year Income - Current-Year Decreases
  // (distributions + nondeductible expenses + current-year losses; NOT prior-year suspended losses).
  const netIncreaseForDebtRestoration = Math.max(
    0,
    totalGrossIncome - distributions - nondeductible - totalCurrentYearLosses,
  );

  const priorReductionWeights = directDebts.map((d) =>
    Math.max(0, clampCents(d.begFaceBalanceCents) - clampCents(d.begDebtBasisCents)),
  );
  const totalPriorYearDebtReduction = priorReductionWeights.reduce(
    (a, b) => a + b,
    0,
  );
  const totalDebtBasisRestored = Math.min(
    totalPriorYearDebtReduction,
    netIncreaseForDebtRestoration,
  );
  const restorationByDirectDebt = allocateProRataCents(
    totalDebtBasisRestored,
    priorReductionWeights,
  );

  // Part I — Stock Basis Rollforward
  // Income diverted to restore debt basis does NOT also increase stock basis
  const incomeDivertedToDebtRestoration = totalDebtBasisRestored;
  const line3NetIncomeToStockBasis =
    totalGrossIncome - incomeDivertedToDebtRestoration;
  const line4StockBasisBeforeDist =
    begStockBasis + contributions + line3NetIncomeToStockBasis;

  // Step 2: Non-Dividend Distributions (IRC §1368(b)(2) Capital Gain if > Stock Basis)
  const line6DistributionsApplied = Math.min(
    distributions,
    line4StockBasisBeforeDist,
  );
  const excessDistributionCapitalGain = Math.max(
    0,
    distributions - line4StockBasisBeforeDist,
  );
  const line7StockBasisAfterDist =
    line4StockBasisBeforeDist - line6DistributionsApplied;

  // Compute Debt Basis AFTER restoration & principal repayments (BEFORE current losses)
  // Per Treas. Reg. §1.1367-2(c)/(d), restoration occurs before computing repayment gain/return of basis.
  const directDebtIntermediates = directDebts.map((d, idx) => {
    const begFace = clampCents(d.begFaceBalanceCents);
    const begBasis = Math.min(begFace, clampCents(d.begDebtBasisCents));
    const newAdvances = clampCents(d.newLoanAdvancesCents);
    const priorRed = Math.max(0, begFace - begBasis);
    const restoration = restorationByDirectDebt[idx] || 0;

    const faceBeforeRepay = begFace + newAdvances;
    const basisAfterRestoration = begBasis + newAdvances + restoration;
    const repayment = Math.min(
      clampCents(d.principalRepaymentsCents),
      faceBeforeRepay,
    );

    let nontaxableRepayBasis = 0;
    let taxableRepayGain = 0;
    if (repayment > 0 && faceBeforeRepay > 0) {
      if (basisAfterRestoration >= faceBeforeRepay) {
        nontaxableRepayBasis = repayment;
        taxableRepayGain = 0;
      } else {
        nontaxableRepayBasis = Math.min(
          repayment,
          Math.round((repayment * basisAfterRestoration) / faceBeforeRepay),
        );
        taxableRepayGain = repayment - nontaxableRepayBasis;
      }
    }

    const endFace = faceBeforeRepay - repayment;
    const basisBeforeLossesAndNonded = Math.max(
      0,
      basisAfterRestoration - nontaxableRepayBasis,
    );

    return {
      debt: d,
      begFace,
      begBasis,
      newAdvances,
      repayment,
      priorRed,
      restoration,
      basisAfterRestoration,
      nontaxableRepayBasis,
      taxableRepayGain,
      endFace,
      basisBeforeLossesAndNonded,
    };
  });

  const totalDebtBasisBeforeLossesAndNonded = directDebtIntermediates.reduce(
    (acc, item) => acc + item.basisBeforeLossesAndNonded,
    0,
  );

  // Step 3 & Step 4: Ordering of Nondeductible Expenses vs. Losses/Deductions
  // Standard §1367(a)(2) order: Nondeductible Expenses BEFORE Losses.
  // Optional Treas. Reg. §1.1367-1(g) election: Deductible Losses BEFORE Nondeductible Expenses.
  let line8NondeductibleApplied = 0;
  let nondeductibleAppliedToDebt = 0;
  let nondeductibleSuspended = 0;
  let line9StockBasisBeforeLosses = line7StockBasisAfterDist;
  let line11LossesAllowedFromStock = 0;
  let totalLossesAllowedFromDebt = 0;
  let line15EndingStockBasis = 0;

  if (!inputs.electLossesBeforeNondeductible1367g) {
    // Standard IRS Ordering: Nondeductible -> Losses
    line8NondeductibleApplied = Math.min(nondeductible, line7StockBasisAfterDist);
    const excessNondedAfterStock = nondeductible - line8NondeductibleApplied;
    nondeductibleAppliedToDebt = Math.min(
      excessNondedAfterStock,
      totalDebtBasisBeforeLossesAndNonded,
    );
    nondeductibleSuspended =
      excessNondedAfterStock - nondeductibleAppliedToDebt;

    line9StockBasisBeforeLosses =
      line7StockBasisAfterDist - line8NondeductibleApplied;
    line11LossesAllowedFromStock = Math.min(
      totalAvailableLosses,
      line9StockBasisBeforeLosses,
    );
    line15EndingStockBasis =
      line9StockBasisBeforeLosses - line11LossesAllowedFromStock;

    const remainingLossesForDebt =
      totalAvailableLosses - line11LossesAllowedFromStock;
    const debtBasisAvailableForLoss =
      totalDebtBasisBeforeLossesAndNonded - nondeductibleAppliedToDebt;
    totalLossesAllowedFromDebt = Math.min(
      remainingLossesForDebt,
      debtBasisAvailableForLoss,
    );
  } else {
    // Treas. Reg. §1.1367-1(g) Election: Deductible Losses FIRST -> Nondeductible Expenses SECOND
    line9StockBasisBeforeLosses = line7StockBasisAfterDist;
    line11LossesAllowedFromStock = Math.min(
      totalAvailableLosses,
      line9StockBasisBeforeLosses,
    );
    const stockAfterLosses =
      line9StockBasisBeforeLosses - line11LossesAllowedFromStock;

    const remainingLossesForDebt =
      totalAvailableLosses - line11LossesAllowedFromStock;
    totalLossesAllowedFromDebt = Math.min(
      remainingLossesForDebt,
      totalDebtBasisBeforeLossesAndNonded,
    );
    const debtAfterLosses =
      totalDebtBasisBeforeLossesAndNonded - totalLossesAllowedFromDebt;

    line8NondeductibleApplied = Math.min(nondeductible, stockAfterLosses);
    const excessNondedAfterStock = nondeductible - line8NondeductibleApplied;
    nondeductibleAppliedToDebt = Math.min(
      excessNondedAfterStock,
      debtAfterLosses,
    );
    nondeductibleSuspended =
      excessNondedAfterStock - nondeductibleAppliedToDebt;
    line15EndingStockBasis = stockAfterLosses - line8NondeductibleApplied;
  }

  // Allocate debt reductions (nondeductible + losses) pro-rata across qualifying direct loans
  const totalDebtReductionFromOps =
    nondeductibleAppliedToDebt + totalLossesAllowedFromDebt;
  const debtLossWeights = directDebtIntermediates.map(
    (d) => d.basisBeforeLossesAndNonded,
  );
  const debtOpsReductionByLoan = allocateProRataCents(
    totalDebtReductionFromOps,
    debtLossWeights,
  );
  const debtLossOnlyByLoan = allocateProRataCents(
    totalLossesAllowedFromDebt,
    debtLossWeights,
  );

  // Build final debtRows (including excluded guaranteed loans clearly marked qualifiesForBasis: false)
  let directIdx = 0;
  const debtRows = debts.map((d) => {
    if (d.loanType === 'third_party_guaranteed') {
      const begFace = clampCents(d.begFaceBalanceCents);
      const newAdv = clampCents(d.newLoanAdvancesCents);
      const repay = Math.min(clampCents(d.principalRepaymentsCents), begFace + newAdv);
      return {
        ...d,
        qualifiesForBasis: false,
        priorYearReductionCents: 0,
        restorationCents: 0,
        basisAfterRestorationCents: 0,
        nontaxableRepaymentBasisCents: 0,
        taxableRepaymentGainCents: 0,
        repaymentGainCharacter: 'None',
        endFaceBalanceCents: begFace + newAdv - repay,
        basisBeforeLossCents: 0,
        lossAbsorbedCents: 0,
        endDebtBasisCents: 0,
      };
    }

    const item = directDebtIntermediates[directIdx];
    const totalOpsReduction = debtOpsReductionByLoan[directIdx] || 0;
    const lossAbsorbed = debtLossOnlyByLoan[directIdx] || 0;
    directIdx += 1;

    const endBasis = Math.max(
      0,
      item.basisBeforeLossesAndNonded - totalOpsReduction,
    );
    const gainChar =
      item.taxableRepayGain <= 0
        ? 'None'
        : d.loanType === 'direct_formal_note'
        ? 'Capital Gain (Note)'
        : 'Ordinary Income (Open Acct)';

    return {
      ...d,
      begFaceBalanceCents: item.begFace,
      begDebtBasisCents: item.begBasis,
      newLoanAdvancesCents: item.newAdvances,
      principalRepaymentsCents: item.repayment,
      qualifiesForBasis: true,
      priorYearReductionCents: item.priorRed,
      restorationCents: item.restoration,
      basisAfterRestorationCents: item.basisAfterRestoration,
      nontaxableRepaymentBasisCents: item.nontaxableRepayBasis,
      taxableRepaymentGainCents: item.taxableRepayGain,
      repaymentGainCharacter: gainChar,
      endFaceBalanceCents: item.endFace,
      basisBeforeLossCents: item.basisBeforeLossesAndNonded,
      lossAbsorbedCents: lossAbsorbed,
      endDebtBasisCents: endBasis,
    };
  });

  // Part III — Pro-Rata Loss Allocation & Suspended Carryforward Ledger
  const totalAllowedLosses =
    line11LossesAllowedFromStock + totalLossesAllowedFromDebt;
  const lossWeights = lossCategories.map(
    (c) => clampCents(c.priorYearSuspendedCents) + clampCents(c.currentYearLossCents),
  );
  const allowedStockByCat = allocateProRataCents(
    line11LossesAllowedFromStock,
    lossWeights,
  );
  const remainingWeightsAfterStock = lossWeights.map((w, i) =>
    Math.max(0, w - allowedStockByCat[i]),
  );
  const allowedDebtByCat = allocateProRataCents(
    totalLossesAllowedFromDebt,
    remainingWeightsAfterStock,
  );

  const lossRows = lossCategories.map((c, idx) => {
    const prior = clampCents(c.priorYearSuspendedCents);
    const curr = clampCents(c.currentYearLossCents);
    const totalAvail = prior + curr;
    const fromStock = allowedStockByCat[idx] || 0;
    const fromDebt = allowedDebtByCat[idx] || 0;
    const allowed = fromStock + fromDebt;
    return {
      ...c,
      priorYearSuspendedCents: prior,
      currentYearLossCents: curr,
      totalAvailableCents: totalAvail,
      proRataSharePct:
        totalAvailableLosses > 0
          ? (totalAvail / totalAvailableLosses) * 100
          : 0,
      allowedFromStockBasisCents: fromStock,
      allowedFromDebtBasisCents: fromDebt,
      totalAllowedCents: allowed,
      endingSuspendedCarryforwardCents: Math.max(0, totalAvail - allowed),
    };
  });

  const totalDirectBegDebtBasis = directDebtIntermediates.reduce(
    (acc, d) => acc + d.begBasis,
    0,
  );
  const totalDirectNewLoans = directDebtIntermediates.reduce(
    (acc, d) => acc + d.newAdvances,
    0,
  );
  const totalDirectLoanRepayments = directDebtIntermediates.reduce(
    (acc, d) => acc + d.repayment,
    0,
  );
  const totalNontaxableRepaymentBasis = directDebtIntermediates.reduce(
    (acc, d) => acc + d.nontaxableRepayBasis,
    0,
  );
  const totalTaxableLoanRepaymentGain = directDebtIntermediates.reduce(
    (acc, d) => acc + d.taxableRepayGain,
    0,
  );
  const totalEndingDirectDebtBasis = debtRows
    .filter((d) => d.qualifiesForBasis)
    .reduce((acc, d) => acc + d.endDebtBasisCents, 0);
  const totalEndingSuspendedLosses = lossRows.reduce(
    (acc, r) => acc + r.endingSuspendedCarryforwardCents,
    0,
  );

  // $0.00 Combined Stock + Direct Debt Basis Conservation Tie-Out Proof
  const totalNondeductibleApplied =
    line8NondeductibleApplied + nondeductibleAppliedToDebt;
  const tieOutExpectedCombinedBasisCents =
    begStockBasis +
    totalDirectBegDebtBasis +
    contributions +
    totalDirectNewLoans +
    totalGrossIncome -
    line6DistributionsApplied -
    totalNondeductibleApplied -
    totalAllowedLosses -
    totalNontaxableRepaymentBasis;

  const tieOutActualCombinedBasisCents =
    line15EndingStockBasis + totalEndingDirectDebtBasis;
  const tieOutVarianceCents =
    tieOutActualCombinedBasisCents - tieOutExpectedCombinedBasisCents;

  return {
    line1BegStockBasisCents: begStockBasis,
    line2CapitalContributionsCents: contributions,
    totalGrossIncomeItemsCents: totalGrossIncome,
    incomeDivertedToDebtRestorationCents: incomeDivertedToDebtRestoration,
    line3NetIncomeToStockBasisCents: line3NetIncomeToStockBasis,
    line4StockBasisBeforeDistributionsCents: line4StockBasisBeforeDist,
    line6DistributionsAppliedCents: line6DistributionsApplied,
    excessDistributionCapitalGainCents: excessDistributionCapitalGain,
    line7StockBasisAfterDistributionsCents: line7StockBasisAfterDist,
    line8NondeductibleAppliedCents: line8NondeductibleApplied,
    nondeductibleSuspendedCents: nondeductibleSuspended,
    line9StockBasisBeforeLossesCents: line9StockBasisBeforeLosses,
    line11LossesAllowedFromStockCents: line11LossesAllowedFromStock,
    line15EndingStockBasisCents: line15EndingStockBasis,

    netIncreaseForDebtRestorationCents: netIncreaseForDebtRestoration,
    totalPriorYearDebtReductionCents: totalPriorYearDebtReduction,
    totalDebtBasisRestoredCents: totalDebtBasisRestored,
    totalDirectBegDebtBasisCents: totalDirectBegDebtBasis,
    totalDirectNewLoansCents: totalDirectNewLoans,
    totalDirectLoanRepaymentsCents: totalDirectLoanRepayments,
    totalNontaxableRepaymentBasisCents: totalNontaxableRepaymentBasis,
    totalTaxableLoanRepaymentGainCents: totalTaxableLoanRepaymentGain,
    totalLossesAllowedFromDebtCents: totalLossesAllowedFromDebt,
    totalEndingDirectDebtBasisCents: totalEndingDirectDebtBasis,
    excludedGuaranteedLoansCents,
    debtRows,

    totalAvailableLossesCents: totalAvailableLosses,
    totalAllowedLossesCents: totalAllowedLosses,
    totalEndingSuspendedLossesCents: totalEndingSuspendedLosses,
    lossRows,

    tieOutExpectedCombinedBasisCents,
    tieOutActualCombinedBasisCents,
    tieOutVarianceCents,
    tieOutVerified: tieOutVarianceCents === 0,
  };
}
