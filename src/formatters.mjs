import {
  centsToDollars,
  formatCents,
  formatDollarsWhole,
  formatPct,
} from './engine.mjs';

function csvEscape(val) {
  const s = val === null || val === undefined ? '' : String(val);
  if (/[",\r\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function toCsvLine(fields) {
  return fields.map(csvEscape).join(',');
}

// ============================================================================
// OPTIMIZE COMMAND FORMATTERS (MARKDOWN & CSV)
// ============================================================================

export function formatOptimizeMarkdown(inputs, report) {
  const {
    scheduleC,
    proposed,
    dutyBenchmark,
    auditRisk,
    sweep,
    unconstrainedOptimal,
    defensibleOptimal,
    breakEvenProfitEstimateCents,
  } = report;

  const lines = [];
  lines.push(`# 2026 S-Corp Reasonable Compensation & Tax Optimization Report`);
  lines.push('');
  lines.push(
    `- **Entity:** ${inputs.entityName} | **Shareholder:** ${inputs.shareholderName} | **Tax Year:** ${inputs.taxYear}`,
  );
  lines.push(
    `- **Filing Status:** \`${inputs.filingStatus.toUpperCase()}\` | **Net Profit (Pre-Salary):** **${formatCents(inputs.netProfitBeforeSalaryCents)}** | **SSTB:** ${inputs.isSstb ? 'Yes' : 'No'} | **Solo 401(k):** ${inputs.enableSolo401k ? `Enabled (${inputs.ownerAgeBand})` : 'Disabled'}`,
  );
  lines.push(
    `- **Proposed W-2 Salary:** **${formatCents(proposed.w2CashSalaryCents)}** | **Net Annual Savings vs. Schedule C:** **${formatCents(proposed.netSavingsVsLlcCents, true)}** (Gross before Admin: ${formatCents(proposed.grossSavingsBeforeAdminCents, true)})`,
  );
  lines.push(
    `- **W-2 Sweep ($1,000 steps, ${sweep.length} points):** Unconstrained Optimal **${formatDollarsWhole(unconstrainedOptimal.w2SalaryCents)}** (${formatCents(unconstrainedOptimal.netSavingsVsLlcCents, true)} net) | Audit-Defensible Optimal **${formatDollarsWhole(defensibleOptimal.w2SalaryCents)}** (${formatCents(defensibleOptimal.netSavingsVsLlcCents, true)} net)`,
  );
  lines.push(
    `- **Cost-Approach Duty Benchmark:** **${formatCents(dutyBenchmark.benchmarkSalaryCents)}** (${dutyBenchmark.totalAnnualHours.toLocaleString('en-US')} hrs/yr · Safe Corridor: ${formatDollarsWhole(dutyBenchmark.lowRangeCents)}–${formatDollarsWhole(dutyBenchmark.highRangeCents)})`,
  );
  lines.push(
    `- **IRS Audit Risk Meter:** **${auditRisk.tier}** (**${auditRisk.score}/100**) | W-2/Profit: **${formatPct(auditRisk.w2ToProfitRatioPct)}** | W-2/Benchmark: **${formatPct(auditRisk.w2ToBenchmarkRatioPct, 0)}** | Dist/W-2: **${auditRisk.distributionToW2Ratio.toFixed(2)}×**`,
  );
  lines.push(
    `- **Estimated S-Corp Break-Even Net Profit (40% W-2 ratio):** ${formatDollarsWhole(breakEvenProfitEstimateCents)}`,
  );
  lines.push('');

  lines.push('## 1. S-Corp vs. Schedule C Side-by-Side (2026)');
  lines.push('');
  lines.push('| Metric | Schedule C (SMLLC) | S-Corp (Proposed W-2) | Delta (S-Corp vs. LLC) |');
  lines.push('| --- | ---: | ---: | ---: |');
  lines.push(
    `| Owner W-2 Cash Salary | $0.00 | ${formatCents(proposed.w2CashSalaryCents)} | ${formatCents(proposed.w2CashSalaryCents, true)} |`,
  );
  lines.push(
    `| Pass-Through K-1 Box 1 Income | ${formatCents(scheduleC.netProfitCents)} | ${formatCents(proposed.k1OrdinaryIncomeCents)} | ${formatCents(proposed.k1OrdinaryIncomeCents - scheduleC.netProfitCents, true)} |`,
  );
  lines.push(
    `| SE Tax / Total FICA (SS + Med + Addl Med) | ${formatCents(scheduleC.totalSeTaxCents)} | ${formatCents(proposed.totalFicaCents)} | **${formatCents(proposed.totalFicaCents - scheduleC.totalSeTaxCents, true)}** |`,
  );
  lines.push(
    `| Solo 401(k) Total Contribution (EE + ER) | ${formatCents(scheduleC.solo401k.totalContributionCents)} | ${formatCents(proposed.solo401k.totalContributionCents)} | ${formatCents(proposed.solo401k.totalContributionCents - scheduleC.solo401k.totalContributionCents, true)} |`,
  );
  lines.push(
    `| IRC §199A QBI Deduction (${proposed.qbi.status}) | ${formatCents(scheduleC.qbi.qbiDeductionCents)} | ${formatCents(proposed.qbi.qbiDeductionCents)} | **${formatCents(proposed.qbiDeltaVsLlcCents, true)}** |`,
  );
  lines.push(
    `| Federal Income Tax (2026 Brackets) | ${formatCents(scheduleC.federalIncomeTaxCents)} | ${formatCents(proposed.federalIncomeTaxCents)} | ${formatCents(proposed.federalIncomeTaxCents - scheduleC.federalIncomeTaxCents, true)} |`,
  );
  lines.push(
    `| State Individual + Entity Surcharge Tax | ${formatCents(scheduleC.stateTaxCents)} | ${formatCents(proposed.stateTaxCents + proposed.stateScorpEntityTaxCents)} | ${formatCents(proposed.stateTaxCents + proposed.stateScorpEntityTaxCents - scheduleC.stateTaxCents, true)} |`,
  );
  lines.push(
    `| S-Corp Payroll & 1120-S Admin Cost | $0.00 | ${formatCents(proposed.sCorpAdminCostCents)} | ${formatCents(proposed.sCorpAdminCostCents, true)} |`,
  );
  lines.push(
    `| **Total Tax & Admin Burden** | **${formatCents(scheduleC.totalTaxCents)}** | **${formatCents(proposed.totalTaxAndAdminCents)}** | **${formatCents(proposed.totalTaxAndAdminCents - scheduleC.totalTaxCents, true)}** |`,
  );
  lines.push(
    `| **Net Annual Savings (S-Corp Advantage)** | — | **${formatCents(proposed.netSavingsVsLlcCents, true)}** | FICA Saved: ${formatCents(proposed.ficaSavingsVsLlcCents, true)} |`,
  );
  lines.push('');

  lines.push('## 2. 2% Shareholder Health Insurance W-2 Box Tie-Out (IRS Notice 2008-1)');
  lines.push('');
  lines.push('| W-2 / Form 1040 Field | Amount | Rule |');
  lines.push('| --- | ---: | --- |');
  lines.push(
    `| W-2 Box 1 (Federal Taxable Wages) | ${formatCents(proposed.w2Box1WagesCents)} | Cash Salary + 2% Health (${formatCents(proposed.healthInsurance2PctCents)}) − 401(k) EE Deferral (${formatCents(proposed.solo401k.employeeDeferralCents)}) |`,
  );
  lines.push(
    `| W-2 Box 3 (Social Security Wages) | ${formatCents(proposed.w2Box3SsWagesCents)} | Capped at 2026 OASDI base ($184,500.00); 2% Health EXEMPT |`,
  );
  lines.push(
    `| W-2 Box 5 (Medicare Wages) | ${formatCents(proposed.w2Box5MedWagesCents)} | Cash Salary only; 2% Health EXEMPT from FICA |`,
  );
  lines.push(
    `| Form 1040 Schedule 1 Line 17 Deduction | ${formatCents(proposed.schedule1HealthDeductionCents)} | Above-the-line self-employed health insurance deduction |`,
  );
  lines.push('');

  lines.push('## 3. W-2 Salary $1,000-Increment Sweep Highlights');
  lines.push('');
  lines.push('| W-2 Salary | Total FICA | §199A QBI Ded. | Solo 401(k) | Total Tax + Admin | Net Savings vs. LLC | Benchmark |');
  lines.push('| ---: | ---: | ---: | ---: | ---: | ---: | --- |');

  // Show representative curve points: min, quarter, unconstrained optimal, defensible optimal, proposed-nearest, OASDI cap, max
  const interesting = new Map();
  const addIdx = (pt) => {
    if (pt) interesting.set(pt.w2SalaryCents, pt);
  };
  addIdx(sweep[0]);
  addIdx(sweep[Math.floor(sweep.length * 0.25)]);
  addIdx(sweep[Math.floor(sweep.length * 0.5)]);
  addIdx(sweep[Math.floor(sweep.length * 0.75)]);
  addIdx(sweep[sweep.length - 1]);
  addIdx(unconstrainedOptimal);
  addIdx(defensibleOptimal);
  const nearestProposed = sweep.reduce((best, pt) =>
    Math.abs(pt.w2SalaryCents - proposed.w2CashSalaryCents) <
    Math.abs(best.w2SalaryCents - proposed.w2CashSalaryCents)
      ? pt
      : best,
  );
  addIdx(nearestProposed);
  const oasdiPoint = sweep.find((pt) => pt.w2SalaryCents === 18_400_000 || pt.w2SalaryCents === 18_500_000);
  addIdx(oasdiPoint);

  const sortedHighlights = Array.from(interesting.values()).sort(
    (a, b) => a.w2SalaryCents - b.w2SalaryCents,
  );
  for (const pt of sortedHighlights) {
    const tags = [];
    if (pt.w2SalaryCents === unconstrainedOptimal.w2SalaryCents) tags.push('Unconstrained Opt');
    if (pt.w2SalaryCents === defensibleOptimal.w2SalaryCents) tags.push('Defensible Opt');
    const tagStr = tags.length > 0 ? ` (${tags.join(', ')})` : '';
    lines.push(
      `| ${formatDollarsWhole(pt.w2SalaryCents)}${tagStr} | ${formatCents(pt.totalFicaCents)} | ${formatCents(pt.qbiDeductionCents)} | ${formatCents(pt.solo401kTotalCents)} | ${formatCents(pt.totalTaxAndAdminCents)} | **${formatCents(pt.netSavingsVsLlcCents, true)}** | ${pt.meetsBenchmark ? 'Meets >=90%' : 'Below 90%'} |`,
    );
  }
  lines.push('');

  if (dutyBenchmark.rows.length > 0) {
    lines.push('## 4. Cost-Approach Duty Benchmark');
    lines.push('');
    lines.push('| Category | Role Title | BLS Code | Annual Hrs | % Time | Hourly Rate | Annual Value |');
    lines.push('| --- | --- | --- | ---: | ---: | ---: | ---: |');
    for (const r of dutyBenchmark.rows) {
      lines.push(
        `| ${r.category} | ${r.roleTitle} | \`${r.blsCode || '—'}\` | ${r.annualHours.toLocaleString('en-US')} | ${formatPct(r.pctOfTime)} | ${formatCents(r.hourlyRateCents)}/hr | ${formatCents(r.annualValueCents)} |`,
      );
    }
    lines.push(
      `| **Total** | **Weighted Avg ${formatCents(dutyBenchmark.weightedAvgHourlyRateCents)}/hr (${dutyBenchmark.totalWeeklyHours} hrs/wk)** | — | **${dutyBenchmark.totalAnnualHours.toLocaleString('en-US')}** | **100.0%** | — | **${formatCents(dutyBenchmark.benchmarkSalaryCents)}** |`,
    );
    lines.push('');
  }

  lines.push('## 5. IRS Audit Risk Meter Factors');
  lines.push('');
  lines.push('| Code | Severity | Finding |');
  lines.push('| --- | --- | --- |');
  for (const f of auditRisk.factors) {
    lines.push(`| \`${f.code}\` | **${f.severity.toUpperCase()}** | ${f.label} — ${f.detail} |`);
  }

  return lines.join('\n');
}

export function formatOptimizeCsv(inputs, report) {
  const rows = [
    toCsvLine([
      'entity_name',
      'tax_year',
      'filing_status',
      'w2_salary',
      'total_fica',
      'qbi_deduction',
      'solo_401k_total',
      'total_tax_and_admin',
      'net_savings_vs_llc',
      'meets_benchmark',
      'is_unconstrained_optimal',
      'is_defensible_optimal',
    ]),
  ];

  for (const pt of report.sweep) {
    rows.push(
      toCsvLine([
        inputs.entityName,
        inputs.taxYear,
        inputs.filingStatus,
        centsToDollars(pt.w2SalaryCents).toFixed(2),
        centsToDollars(pt.totalFicaCents).toFixed(2),
        centsToDollars(pt.qbiDeductionCents).toFixed(2),
        centsToDollars(pt.solo401kTotalCents).toFixed(2),
        centsToDollars(pt.totalTaxAndAdminCents).toFixed(2),
        centsToDollars(pt.netSavingsVsLlcCents).toFixed(2),
        pt.meetsBenchmark ? 'true' : 'false',
        pt.w2SalaryCents === report.unconstrainedOptimal.w2SalaryCents ? 'true' : 'false',
        pt.w2SalaryCents === report.defensibleOptimal.w2SalaryCents ? 'true' : 'false',
      ]),
    );
  }

  return `${rows.join('\n')}\n`;
}

// ============================================================================
// FORM 7203 COMMAND FORMATTERS (MARKDOWN & CSV)
// ============================================================================

export function formatForm7203Markdown(metadata, inputs, report) {
  const lines = [];
  lines.push(`# IRS Form 7203 — S-Corp Shareholder Stock & Debt Basis Report (${metadata.taxYear})`);
  lines.push('');
  lines.push(
    `- **Entity:** ${metadata.entityName} | **Shareholder:** ${metadata.shareholderName} | **Tax Year:** ${metadata.taxYear}`,
  );
  lines.push(
    `- **Ordering Election (Treas. Reg. §1.1367-1(g)):** ${inputs.electLossesBeforeNondeductible1367g ? 'Elected (Deductible Losses BEFORE Nondeductible Expenses)' : 'Standard IRS Ordering (Nondeductible Expenses BEFORE Losses)'}`,
  );
  lines.push(
    `- **Ending Stock Basis (Part I Line 15):** **${formatCents(report.line15EndingStockBasisCents)}** | **Ending Direct Debt Basis (Part II):** **${formatCents(report.totalEndingDirectDebtBasisCents)}**`,
  );
  lines.push(
    `- **IRC §1368(b)(2) Excess Distribution Capital Gain:** ${report.excessDistributionCapitalGainCents > 0 ? `**ALERT — ${formatCents(report.excessDistributionCapitalGainCents)} TAXABLE CAPITAL GAIN**` : '**$0.00 (None)**'}`,
  );
  lines.push(
    `- **Combined Basis Conservation Tie-Out:** Expected ${formatCents(report.tieOutExpectedCombinedBasisCents)} = Actual ${formatCents(report.tieOutActualCombinedBasisCents)} (**${report.tieOutVerified ? 'VERIFIED · $0.00 variance' : `VARIANCE ${formatCents(report.tieOutVarianceCents, true)}`}**)`,
  );
  lines.push('');

  lines.push('## Part I — Shareholder Stock Basis');
  lines.push('');
  lines.push('| Form 7203 Line | Description | Amount |');
  lines.push('| --- | --- | ---: |');
  lines.push(`| Line 1 | Stock basis at the beginning of the tax year | ${formatCents(report.line1BegStockBasisCents)} |`);
  lines.push(`| Line 2 | Capital contributions / stock purchases | ${formatCents(report.line2CapitalContributionsCents)} |`);
  lines.push(`| Line 3a | Gross income items (Ordinary + Separately Stated + Tax-Exempt + Excess Depletion) | ${formatCents(report.totalGrossIncomeItemsCents)} |`);
  lines.push(`| Line 3b | Less: Income diverted FIRST to restore reduced Direct Debt Basis (§1367(b)(2)(B)) | ${formatCents(-report.incomeDivertedToDebtRestorationCents)} |`);
  lines.push(`| Line 3 | Net income items increasing stock basis | ${formatCents(report.line3NetIncomeToStockBasisCents)} |`);
  lines.push(`| **Line 4** | **Stock basis before distributions (Lines 1 + 2 + 3)** | **${formatCents(report.line4StockBasisBeforeDistributionsCents)}** |`);
  lines.push(`| Line 6 | Non-dividend distributions applied against stock basis | ${formatCents(report.line6DistributionsAppliedCents)} |`);
  lines.push(`| §1368(b)(2) | Excess distribution taxable capital gain (Distributions > Line 4) | **${formatCents(report.excessDistributionCapitalGainCents)}** |`);
  lines.push(`| Line 7 | Stock basis after distributions | ${formatCents(report.line7StockBasisAfterDistributionsCents)} |`);
  lines.push(`| Line 8 | Nondeductible expenses applied to stock basis (Suspended: ${formatCents(report.nondeductibleSuspendedCents)}) | ${formatCents(report.line8NondeductibleAppliedCents)} |`);
  lines.push(`| Line 9 | Stock basis before loss and deduction items | ${formatCents(report.line9StockBasisBeforeLossesCents)} |`);
  lines.push(`| Line 11 | Allowable loss and deduction items absorbed by stock basis | ${formatCents(report.line11LossesAllowedFromStockCents)} |`);
  lines.push(`| **Line 15** | **Stock basis at the end of the tax year** | **${formatCents(report.line15EndingStockBasisCents)}** |`);
  lines.push('');

  lines.push('## Part II — Shareholder Debt Basis & Restoration');
  lines.push('');
  lines.push(
    `- **Net Increase Available for Debt Restoration:** ${formatCents(report.netIncreaseForDebtRestorationCents)} | **Prior-Year Debt Reduction:** ${formatCents(report.totalPriorYearDebtReductionCents)} | **Total Restored:** **${formatCents(report.totalDebtBasisRestoredCents)}**`,
  );
  lines.push(
    `- **Excluded Third-Party Guaranteed Bank Loans (Zero Debt Basis):** ${formatCents(report.excludedGuaranteedLoansCents)} | **Taxable Loan Repayment Gain:** ${formatCents(report.totalTaxableLoanRepaymentGainCents)}`,
  );
  lines.push('');
  if (report.debtRows.length > 0) {
    lines.push('| Loan | Type | Qualifies | Beg Face | Beg Basis | Restored | Repaid (Nontax / Gain) | Loss Absorbed | End Basis | Gain Character |');
    lines.push('| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |');
    for (const d of report.debtRows) {
      lines.push(
        `| ${d.label} | \`${d.loanType}\` | ${d.qualifiesForBasis ? 'Yes' : '**NO (Excluded)**'} | ${formatCents(d.begFaceBalanceCents)} | ${formatCents(d.begDebtBasisCents)} | ${formatCents(d.restorationCents)} | ${formatCents(d.nontaxableRepaymentBasisCents)} / ${formatCents(d.taxableRepaymentGainCents)} | ${formatCents(d.lossAbsorbedCents)} | **${formatCents(d.endDebtBasisCents)}** | ${d.repaymentGainCharacter} |`,
      );
    }
    lines.push('');
  }

  lines.push('## Part III — Pro-Rata Loss Ordering & Suspended Carryforward Ledger');
  lines.push('');
  lines.push('| Loss Category | K-1 Ref | Prior Suspended | Current Year | Total Avail. | Share | From Stock | From Debt | Total Allowed | Ending Suspended |');
  lines.push('| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |');
  for (const r of report.lossRows) {
    lines.push(
      `| ${r.label} | ${r.k1Reference || '—'} | ${formatCents(r.priorYearSuspendedCents)} | ${formatCents(r.currentYearLossCents)} | ${formatCents(r.totalAvailableCents)} | ${formatPct(r.proRataSharePct)} | ${formatCents(r.allowedFromStockBasisCents)} | ${formatCents(r.allowedFromDebtBasisCents)} | **${formatCents(r.totalAllowedCents)}** | ${formatCents(r.endingSuspendedCarryforwardCents)} |`,
    );
  }
  lines.push(
    `| **Total** | — | — | — | **${formatCents(report.totalAvailableLossesCents)}** | **100.0%** | **${formatCents(report.line11LossesAllowedFromStockCents)}** | **${formatCents(report.totalLossesAllowedFromDebtCents)}** | **${formatCents(report.totalAllowedLossesCents)}** | **${formatCents(report.totalEndingSuspendedLossesCents)}** |`,
  );

  return lines.join('\n');
}

export function formatForm7203Csv(metadata, report) {
  const rows = [
    toCsvLine([
      'entity_name',
      'tax_year',
      'part',
      'line_or_id',
      'description',
      'amount',
      'notes',
    ]),
  ];

  const pushRow = (part, lineOrId, desc, cents, notes = '') => {
    rows.push(
      toCsvLine([
        metadata.entityName,
        metadata.taxYear,
        part,
        lineOrId,
        desc,
        centsToDollars(cents).toFixed(2),
        notes,
      ]),
    );
  };

  pushRow('Part I', 'Line 1', 'Beginning stock basis', report.line1BegStockBasisCents);
  pushRow('Part I', 'Line 2', 'Capital contributions', report.line2CapitalContributionsCents);
  pushRow('Part I', 'Line 3a', 'Total gross income items', report.totalGrossIncomeItemsCents);
  pushRow('Part I', 'Line 3b', 'Income diverted to debt basis restoration', -report.incomeDivertedToDebtRestorationCents);
  pushRow('Part I', 'Line 3', 'Net income items increasing stock basis', report.line3NetIncomeToStockBasisCents);
  pushRow('Part I', 'Line 4', 'Stock basis before distributions', report.line4StockBasisBeforeDistributionsCents);
  pushRow('Part I', 'Line 6', 'Non-dividend distributions applied', report.line6DistributionsAppliedCents);
  pushRow('Part I', 'Sec1368(b)(2)', 'Excess distribution capital gain', report.excessDistributionCapitalGainCents);
  pushRow('Part I', 'Line 7', 'Stock basis after distributions', report.line7StockBasisAfterDistributionsCents);
  pushRow('Part I', 'Line 8', 'Nondeductible expenses applied to stock basis', report.line8NondeductibleAppliedCents);
  pushRow('Part I', 'Line 9', 'Stock basis before losses', report.line9StockBasisBeforeLossesCents);
  pushRow('Part I', 'Line 11', 'Losses allowed from stock basis', report.line11LossesAllowedFromStockCents);
  pushRow('Part I', 'Line 15', 'Ending stock basis', report.line15EndingStockBasisCents);

  for (const d of report.debtRows) {
    pushRow(
      'Part II',
      d.id,
      `${d.label} (Ending Debt Basis)`,
      d.endDebtBasisCents,
      `loanType=${d.loanType}; qualifies=${d.qualifiesForBasis}; restored=${centsToDollars(d.restorationCents).toFixed(2)}; repayGain=${centsToDollars(d.taxableRepaymentGainCents).toFixed(2)} (${d.repaymentGainCharacter})`,
    );
  }
  pushRow('Part II', 'Total', 'Total ending direct debt basis', report.totalEndingDirectDebtBasisCents);
  pushRow('Part II', 'Excluded', 'Excluded guaranteed third-party loans', report.excludedGuaranteedLoansCents);

  for (const r of report.lossRows) {
    pushRow(
      'Part III',
      r.id,
      `${r.label} (Total Allowed)`,
      r.totalAllowedCents,
      `avail=${centsToDollars(r.totalAvailableCents).toFixed(2)}; fromStock=${centsToDollars(r.allowedFromStockBasisCents).toFixed(2)}; fromDebt=${centsToDollars(r.allowedFromDebtBasisCents).toFixed(2)}; suspended=${centsToDollars(r.endingSuspendedCarryforwardCents).toFixed(2)}`,
    );
  }
  pushRow('Part III', 'TotalAllowed', 'Total allowed losses', report.totalAllowedLossesCents);
  pushRow('Part III', 'TotalSuspended', 'Ending suspended loss carryforward', report.totalEndingSuspendedLossesCents);
  pushRow(
    'Tie-Out',
    'Variance',
    'Combined Stock + Direct Debt Basis Conservation Variance',
    report.tieOutVarianceCents,
    report.tieOutVerified ? 'VERIFIED ($0.00)' : 'MISMATCH',
  );

  return `${rows.join('\n')}\n`;
}
