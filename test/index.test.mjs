import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  IRS_2026,
  allocateProRataCents,
  computeAuditRisk,
  computeDutyBenchmark,
  computeForm7203,
  computeQbi199A2026,
  computeSCorpScenario,
  computeScheduleCBaseline,
  computeSolo401kScorp,
  normalizeForm7203Json,
  normalizeScorpScenarioJson,
  runScorpOptimization,
} from '../src/index.mjs';

const ROOT_DIR = path.resolve(new URL('..', import.meta.url).pathname);
const CLI_PATH = path.join(ROOT_DIR, 'bin', 'cli.mjs');
const SAMPLE_PATH = path.join(ROOT_DIR, 'samples', 'scorp-2026.json');
const SAMPLE_RAW = JSON.parse(fs.readFileSync(SAMPLE_PATH, 'utf8'));
const { inputs: SAMPLE_SCORP_INPUTS, duties: SAMPLE_DUTIES } =
  normalizeScorpScenarioJson(SAMPLE_RAW);
const { form7203: SAMPLE_FORM_7203_INPUTS } = normalizeForm7203Json(SAMPLE_RAW);

function runCliProc(args) {
  return spawnSync(process.execPath, [CLI_PATH, ...args], {
    encoding: 'utf8',
    cwd: ROOT_DIR,
  });
}

describe('scorp-reasonable-comp-7203-cli — 2026 IRS S-Corp & Form 7203 Deterministic Engine', () => {
  it('1. Enforces exact 2026 IRS statutory constants ($184,500 SS cap, QBI thresholds, $24,500 Solo 401k)', () => {
    assert.equal(IRS_2026.SS_WAGE_BASE_CENTS, 18_450_000);
    assert.equal(IRS_2026.SE_NET_EARNINGS_FACTOR, 0.9235);
    assert.equal(IRS_2026.QBI_THRESHOLDS.single.thresholdCents, 20_175_000);
    assert.equal(IRS_2026.QBI_THRESHOLDS.single.phaseInRangeCents, 5_000_000);
    assert.equal(IRS_2026.QBI_THRESHOLDS.mfj.thresholdCents, 40_350_000);
    assert.equal(IRS_2026.QBI_THRESHOLDS.mfj.phaseInRangeCents, 10_000_000);
    assert.equal(IRS_2026.SOLO_401K_EE_LIMIT_CENTS, 2_450_000);
    assert.equal(IRS_2026.SOLO_401K_415C_BASE_CAP_CENTS, 7_200_000);
  });

  it('2. Computes Schedule C SE tax with 92.35% factor, $184,500 SS cap, 0.9% Addl Medicare & 50% SE deduction', () => {
    const inputs = {
      ...SAMPLE_SCORP_INPUTS,
      filingStatus: 'single',
      netProfitBeforeSalaryCents: 30_000_000, // $300,000
      otherTaxableIncomeCents: 0,
      healthInsurance2PctCents: 0,
      enableSolo401k: false,
      standardOrItemizedDeductionCents: IRS_2026.STANDARD_DEDUCTION.single,
    };
    const res = computeScheduleCBaseline(inputs);
    assert.equal(res.seNetEarningsCents, 27_705_000);
    assert.equal(res.socialSecurityTaxCents, 2_287_800);
    assert.equal(res.medicareTaxCents, 803_445);
    assert.equal(res.additionalMedicareTaxCents, 69_345);
    assert.equal(res.halfSeDeductionCents, Math.round((2_287_800 + 803_445) * 0.5));
  });

  it('3. Caps S-Corp Social Security FICA cleanly at $184,500 wage base (both EE & ER halves)', () => {
    const inputs = {
      ...SAMPLE_SCORP_INPUTS,
      filingStatus: 'mfj',
      netProfitBeforeSalaryCents: 40_000_000,
      proposedW2SalaryCents: 26_000_000,
      healthInsurance2PctCents: 0,
      enableSolo401k: false,
    };
    const res = computeSCorpScenario(inputs, 26_000_000);
    assert.equal(res.w2Box3SsWagesCents, 18_450_000);
    assert.equal(res.employerSsTaxCents, 1_143_900);
    assert.equal(res.employeeSsTaxCents, 1_143_900);
    assert.equal(res.additionalMedicareTaxCents, 9_000);
    assert.equal(res.w2Box5MedWagesCents, 26_000_000);
  });

  it('4. Correctly handles 2% Shareholder Health Insurance (Box 1 included, Boxes 3 & 5 FICA-exempt, Sched 1 deduction)', () => {
    const inputs = {
      ...SAMPLE_SCORP_INPUTS,
      proposedW2SalaryCents: 10_000_000,
      healthInsurance2PctCents: 1_440_000,
      enableSolo401k: true,
    };
    const res = computeSCorpScenario(inputs, 10_000_000);
    assert.equal(res.w2Box1WagesCents, 8_990_000);
    assert.equal(res.w2Box3SsWagesCents, 10_000_000);
    assert.equal(res.w2Box5MedWagesCents, 10_000_000);
    assert.equal(res.schedule1HealthDeductionCents, 1_440_000);
    assert.equal(res.totalFicaCents, 1_530_000);
  });

  it('5. Computes full 20% §199A QBI deduction below 2026 thresholds ($201,750 Single / $403,500 MFJ)', () => {
    const qbi = computeQbi199A2026({
      qbiCents: 18_000_000,
      w2WagesForQbiCents: 0,
      ubiaCents: 0,
      taxableIncomeBeforeQbiCents: 35_000_000,
      filingStatus: 'mfj',
      isSstb: true,
    });
    assert.equal(qbi.status, 'below_threshold');
    assert.equal(qbi.qbiDeductionCents, 3_600_000);
    assert.equal(qbi.wageLimitedByCents, 0);
  });

  it('6. Enforces §199A 50% W-2 / 25% W-2 + 2.5% UBIA wage limit above $403,500 MFJ threshold (non-SSTB)', () => {
    const qbi = computeQbi199A2026({
      qbiCents: 40_000_000,
      w2WagesForQbiCents: 10_000_000,
      ubiaCents: 120_000_000,
      taxableIncomeBeforeQbiCents: 55_000_000,
      filingStatus: 'mfj',
      isSstb: false,
    });
    assert.equal(qbi.status, 'above_threshold');
    assert.equal(qbi.wageLimit50PctCents, 5_000_000);
    assert.equal(qbi.wageLimit25PlusUbiaCents, 5_500_000);
    assert.equal(qbi.qbiDeductionCents, 5_500_000);
    assert.equal(qbi.wageLimitedByCents, 2_500_000);
  });

  it('7. Completely phases out §199A QBI to $0 for SSTB above $251,750 Single / $503,500 MFJ', () => {
    const qbiSingle = computeQbi199A2026({
      qbiCents: 20_000_000,
      w2WagesForQbiCents: 10_000_000,
      ubiaCents: 50_000_000,
      taxableIncomeBeforeQbiCents: 26_000_000,
      filingStatus: 'single',
      isSstb: true,
    });
    assert.equal(qbiSingle.status, 'above_threshold');
    assert.equal(qbiSingle.qbiDeductionCents, 0);
  });

  it('8. Computes partial §199A phase-in smoothly inside $403,500–$503,500 MFJ range', () => {
    const qbiMid = computeQbi199A2026({
      qbiCents: 30_000_000,
      w2WagesForQbiCents: 6_000_000,
      ubiaCents: 0,
      taxableIncomeBeforeQbiCents: 45_350_000,
      filingStatus: 'mfj',
      isSstb: false,
    });
    assert.equal(qbiMid.status, 'phase_in');
    assert.equal(qbiMid.qbiDeductionCents, 4_500_000);
  });

  it('9. Computes 2026 Solo 401(k) limits ($24,500 deferral, 25% employer match, $72,000 §415(c) cap & age 60-63 super catch-up)', () => {
    const under50 = computeSolo401kScorp(12_000_000, true, 'under50');
    assert.equal(under50.employeeDeferralCents, 2_450_000);
    assert.equal(under50.employerContributionCents, 3_000_000);
    assert.equal(under50.totalContributionCents, 5_450_000);

    const highWage = computeSolo401kScorp(24_000_000, true, 'under50');
    assert.equal(highWage.employerContributionCents, 4_750_000);
    assert.equal(highWage.totalContributionCents, 7_200_000);

    const superCatchUp = computeSolo401kScorp(24_000_000, true, 'age60to63');
    assert.equal(superCatchUp.employeeDeferralCents, 3_575_000);
    assert.equal(superCatchUp.employerContributionCents, 4_750_000);
    assert.equal(superCatchUp.totalContributionCents, 8_325_000);
  });

  it('10. Sweeps W-2 salary in $1,000 increments and finds higher QBI-driven sweet spot for high-income non-SSTB', () => {
    const highIncomeInputs = {
      ...SAMPLE_SCORP_INPUTS,
      filingStatus: 'single',
      netProfitBeforeSalaryCents: 42_000_000,
      otherTaxableIncomeCents: 5_000_000,
      healthInsurance2PctCents: 0,
      ubiaCents: 0,
      isSstb: false,
      enableSolo401k: true,
    };
    const report = runScorpOptimization(highIncomeInputs, SAMPLE_DUTIES);
    assert.ok(report.sweep.length > 100);
    assert.equal(report.sweep[1].w2SalaryCents - report.sweep[0].w2SalaryCents, 100_000);
    assert.ok(report.unconstrainedOptimal.w2SalaryCents > 8_000_000);
    assert.ok(report.unconstrainedOptimal.netSavingsVsLlcCents > 0);
  });

  it('11. Validates sample dataset: 5 duties = exact 2,080 hrs/yr and $118,500.00 Cost-Approach Benchmark', () => {
    const bench = computeDutyBenchmark(SAMPLE_DUTIES);
    assert.equal(bench.rows.length, 5);
    assert.equal(bench.totalAnnualHours, 2080);
    assert.equal(bench.totalWeeklyHours, 40);
    assert.equal(bench.benchmarkSalaryCents, 11_850_000);
    assert.equal(bench.lowRangeCents, 10_665_000);
    assert.equal(bench.highRangeCents, 13_035_000);
  });

  it('12. IRS Audit Risk Meter flags $0 W-2 with distributions as Severe and <25% profit ratio as High/Severe', () => {
    const bench = computeDutyBenchmark(SAMPLE_DUTIES);
    const zeroW2Risk = computeAuditRisk(
      { ...SAMPLE_SCORP_INPUTS, proposedW2SalaryCents: 0, plannedDistributionsCents: 18_000_000 },
      bench,
    );
    assert.equal(zeroW2Risk.tier, 'Severe');
    assert.ok(zeroW2Risk.score >= 80);
    assert.ok(zeroW2Risk.factors.some((f) => f.code === 'ZERO_W2_WITH_DIST'));

    const lowRatioRisk = computeAuditRisk(
      { ...SAMPLE_SCORP_INPUTS, proposedW2SalaryCents: 6_000_000, plannedDistributionsCents: 20_000_000 },
      bench,
    );
    assert.ok(['High', 'Severe'].includes(lowRatioRisk.tier));
    assert.ok(lowRatioRisk.factors.some((f) => f.code === 'LOW_W2_TO_PROFIT'));

    const sampleSafeRisk = computeAuditRisk(SAMPLE_SCORP_INPUTS, bench);
    assert.equal(sampleSafeRisk.tier, 'Low');
  });

  it('13. Form 7203 restores $10,000 reduced debt basis on $28,000 direct loan FIRST before stock basis & ties out to $0.00', () => {
    const f7203 = computeForm7203(SAMPLE_FORM_7203_INPUTS);
    assert.equal(f7203.totalPriorYearDebtReductionCents, 1_000_000);
    assert.equal(f7203.totalDebtBasisRestoredCents, 1_000_000);
    assert.equal(f7203.incomeDivertedToDebtRestorationCents, 1_000_000);

    const directRow = f7203.debtRows.find((r) => r.id === 'debt-direct-1');
    assert.equal(directRow.endDebtBasisCents, 2_800_000);

    const bankRow = f7203.debtRows.find((r) => r.id === 'debt-bank-guaranteed');
    assert.equal(bankRow.qualifiesForBasis, false);
    assert.equal(bankRow.endDebtBasisCents, 0);
    assert.equal(f7203.excludedGuaranteedLoansCents, 7_500_000);

    assert.equal(f7203.tieOutVarianceCents, 0);
    assert.equal(f7203.tieOutVerified, true);
  });

  it('14. Form 7203 Part I flags IRC §1368(b)(2) Capital Gain when Non-Dividend Distributions exceed Stock Basis', () => {
    const inputs = {
      begStockBasisCents: 2_000_000,
      capitalContributionsCents: 0,
      ordinaryBusinessIncomeCents: 5_000_000,
      separatelyStatedIncomeCents: 0,
      taxExemptIncomeCents: 0,
      excessDepletionCents: 0,
      nonDividendDistributionsCents: 9_500_000,
      nondeductibleExpensesCents: 0,
      electLossesBeforeNondeductible1367g: false,
      debts: [],
      lossCategories: SAMPLE_FORM_7203_INPUTS.lossCategories.map((c) => ({
        ...c,
        priorYearSuspendedCents: 0,
        currentYearLossCents: 0,
      })),
    };
    const res = computeForm7203(inputs);
    assert.equal(res.line4StockBasisBeforeDistributionsCents, 7_000_000);
    assert.equal(res.line6DistributionsAppliedCents, 7_000_000);
    assert.equal(res.excessDistributionCapitalGainCents, 2_500_000);
    assert.equal(res.line15EndingStockBasisCents, 0);
    assert.equal(res.tieOutVerified, true);
  });

  it('15. Form 7203 Part II computes reduced-basis loan repayment gain (Capital Gain for Note vs Ordinary for Open Account)', () => {
    const inputs = {
      begStockBasisCents: 0,
      capitalContributionsCents: 0,
      ordinaryBusinessIncomeCents: 0,
      separatelyStatedIncomeCents: 0,
      taxExemptIncomeCents: 0,
      excessDepletionCents: 0,
      nonDividendDistributionsCents: 0,
      nondeductibleExpensesCents: 0,
      electLossesBeforeNondeductible1367g: false,
      debts: [
        {
          id: 'note-1',
          label: 'Formal Note',
          loanType: 'direct_formal_note',
          begFaceBalanceCents: 4_000_000,
          begDebtBasisCents: 2_000_000,
          newLoanAdvancesCents: 0,
          principalRepaymentsCents: 1_000_000,
        },
        {
          id: 'open-1',
          label: 'Open Account',
          loanType: 'direct_open_account',
          begFaceBalanceCents: 2_000_000,
          begDebtBasisCents: 500_000,
          newLoanAdvancesCents: 0,
          principalRepaymentsCents: 800_000,
        },
      ],
      lossCategories: SAMPLE_FORM_7203_INPUTS.lossCategories.map((c) => ({
        ...c,
        priorYearSuspendedCents: 0,
        currentYearLossCents: 0,
      })),
    };
    const res = computeForm7203(inputs);
    assert.equal(res.debtRows[0].nontaxableRepaymentBasisCents, 500_000);
    assert.equal(res.debtRows[0].taxableRepaymentGainCents, 500_000);
    assert.equal(res.debtRows[0].repaymentGainCharacter, 'Capital Gain (Note)');

    assert.equal(res.debtRows[1].nontaxableRepaymentBasisCents, 200_000);
    assert.equal(res.debtRows[1].taxableRepaymentGainCents, 600_000);
    assert.equal(res.debtRows[1].repaymentGainCharacter, 'Ordinary Income (Open Acct)');

    assert.equal(res.totalTaxableLoanRepaymentGainCents, 1_100_000);
    assert.equal(res.tieOutVerified, true);
  });

  it('16. Form 7203 Part III allocates losses pro-rata across Ordinary/Sec179/Capital/Other with $0.00 penny drift & carries forward excess', () => {
    const inputs = {
      begStockBasisCents: 1_000_000,
      capitalContributionsCents: 0,
      ordinaryBusinessIncomeCents: 0,
      separatelyStatedIncomeCents: 0,
      taxExemptIncomeCents: 0,
      excessDepletionCents: 0,
      nonDividendDistributionsCents: 0,
      nondeductibleExpensesCents: 0,
      electLossesBeforeNondeductible1367g: false,
      debts: [
        {
          id: 'd1',
          label: 'Direct Loan',
          loanType: 'direct_formal_note',
          begFaceBalanceCents: 500_000,
          begDebtBasisCents: 500_000,
          newLoanAdvancesCents: 0,
          principalRepaymentsCents: 0,
        },
      ],
      lossCategories: [
        { id: 'ordinary', label: 'Ordinary Loss', k1Reference: 'Box 1', priorYearSuspendedCents: 0, currentYearLossCents: 1_000_000 },
        { id: 'sec179', label: 'Section 179', k1Reference: 'Box 11', priorYearSuspendedCents: 0, currentYearLossCents: 1_000_000 },
        { id: 'capital', label: 'Capital Loss', k1Reference: 'Box 8a', priorYearSuspendedCents: 0, currentYearLossCents: 1_000_000 },
        { id: 'other', label: 'Other', k1Reference: 'Box 12', priorYearSuspendedCents: 0, currentYearLossCents: 0 },
      ],
    };
    const res = computeForm7203(inputs);
    assert.equal(res.totalAvailableLossesCents, 3_000_000);
    assert.equal(res.line11LossesAllowedFromStockCents, 1_000_000);
    assert.equal(res.totalLossesAllowedFromDebtCents, 500_000);
    assert.equal(res.totalAllowedLossesCents, 1_500_000);
    assert.equal(res.totalEndingSuspendedLossesCents, 1_500_000);
    const sumRowAllowed = res.lossRows.reduce((a, r) => a + r.totalAllowedCents, 0);
    assert.equal(sumRowAllowed, 1_500_000);
    assert.equal(res.line15EndingStockBasisCents, 0);
    assert.equal(res.totalEndingDirectDebtBasisCents, 0);
    assert.equal(res.tieOutVerified, true);
  });

  it('17. Supports Treas. Reg. §1.1367-1(g) election (deductible losses before nondeductible expenses)', () => {
    const base = {
      begStockBasisCents: 1_000_000,
      capitalContributionsCents: 0,
      ordinaryBusinessIncomeCents: 0,
      separatelyStatedIncomeCents: 0,
      taxExemptIncomeCents: 0,
      excessDepletionCents: 0,
      nonDividendDistributionsCents: 0,
      nondeductibleExpensesCents: 400_000,
      electLossesBeforeNondeductible1367g: false,
      debts: [],
      lossCategories: [
        { id: 'ordinary', label: 'Ordinary Loss', k1Reference: 'Box 1', priorYearSuspendedCents: 0, currentYearLossCents: 1_000_000 },
      ],
    };

    const standardOrder = computeForm7203(base);
    assert.equal(standardOrder.line8NondeductibleAppliedCents, 400_000);
    assert.equal(standardOrder.line11LossesAllowedFromStockCents, 600_000);
    assert.equal(standardOrder.totalEndingSuspendedLossesCents, 400_000);
    assert.equal(standardOrder.tieOutVerified, true);

    const electedOrder = computeForm7203({
      ...base,
      electLossesBeforeNondeductible1367g: true,
    });
    assert.equal(electedOrder.line11LossesAllowedFromStockCents, 1_000_000);
    assert.equal(electedOrder.line8NondeductibleAppliedCents, 0);
    assert.equal(electedOrder.nondeductibleSuspendedCents, 400_000);
    assert.equal(electedOrder.totalEndingSuspendedLossesCents, 0);
    assert.equal(electedOrder.tieOutVerified, true);
  });

  it('18. Largest-Remainder integer-cent allocator eliminates penny drift on indivisible splits', () => {
    const split = allocateProRataCents(100, [1, 1, 1]);
    assert.deepEqual(split, [34, 33, 33]);
    assert.equal(split.reduce((a, b) => a + b, 0), 100);
  });

  it('19. State S-Corp surcharge (California 1.5% / $800 min franchise tax) reduces K-1 and net savings accurately', () => {
    const caInputs = {
      ...SAMPLE_SCORP_INPUTS,
      stateScorpSurchargePct: 1.5,
      stateScorpMinTaxCents: 80_000,
    };
    const noSurcharge = computeSCorpScenario(SAMPLE_SCORP_INPUTS, 11_850_000);
    const withCa = computeSCorpScenario(caInputs, 11_850_000);
    assert.ok(withCa.stateScorpEntityTaxCents > 80_000);
    assert.ok(withCa.k1OrdinaryIncomeCents < noSurcharge.k1OrdinaryIncomeCents);
    assert.ok(withCa.netSavingsVsLlcCents < noSurcharge.netSavingsVsLlcCents);
  });

  it('20. Sample Dataset S-Corp optimization produces substantial positive net savings over Schedule C LLC', () => {
    const report = runScorpOptimization(SAMPLE_SCORP_INPUTS, SAMPLE_DUTIES);
    assert.ok(report.proposed.ficaSavingsVsLlcCents > 1_000_000);
    assert.ok(report.proposed.grossSavingsBeforeAdminCents > 1_000_000);
    assert.ok(report.proposed.netSavingsVsLlcCents > 700_000);
    assert.ok(report.proposed.qbi.qbiDeductionCents > report.scheduleC.qbi.qbiDeductionCents);
  });
});

describe('scorp-reasonable-comp-7203-cli — CLI Integration, Normalization & Output Formats', () => {
  it('21. CLI optimize emits valid markdown, json, and csv formats for samples/scorp-2026.json', () => {
    const md = runCliProc(['optimize', SAMPLE_PATH]);
    assert.equal(md.status, 0);
    assert.match(md.stdout, /Summit Ridge Advisory Inc\. \(S-Corp\)/);
    assert.match(md.stdout, /\$118,500\.00/);
    assert.match(md.stdout, /IRS Audit Risk Meter/);

    const js = runCliProc(['optimize', SAMPLE_PATH, '--format', 'json']);
    assert.equal(js.status, 0);
    const parsed = JSON.parse(js.stdout);
    assert.equal(parsed.dutyBenchmark.benchmarkSalaryCents, 11_850_000);
    assert.equal(parsed.auditRisk.tier, 'Low');
    assert.ok(parsed.sweep.length > 200);

    const csv = runCliProc(['optimize', SAMPLE_PATH, '--format', 'csv']);
    assert.equal(csv.status, 0);
    const csvLines = csv.stdout.trim().split('\n');
    assert.ok(csvLines[0].startsWith('entity_name,tax_year,filing_status,w2_salary,'));
    assert.equal(csvLines.length, parsed.sweep.length + 1);
  });

  it('22. CLI form7203 emits valid markdown, json, and csv formats with $0.00 conservation tie-out', () => {
    const md = runCliProc(['form7203', SAMPLE_PATH]);
    assert.equal(md.status, 0);
    assert.match(md.stdout, /VERIFIED · \$0\.00 variance/);
    assert.match(md.stdout, /Direct Shareholder Promissory Note/);
    assert.match(md.stdout, /NO \(Excluded\)/);

    const js = runCliProc(['form7203', SAMPLE_PATH, '--format', 'json']);
    assert.equal(js.status, 0);
    const parsed = JSON.parse(js.stdout);
    assert.equal(parsed.tieOutVerified, true);
    assert.equal(parsed.tieOutVarianceCents, 0);
    assert.equal(parsed.totalDebtBasisRestoredCents, 1_000_000);
    assert.equal(parsed.excessDistributionCapitalGainCents, 0);

    const csv = runCliProc(['form7203', SAMPLE_PATH, '--format', 'csv']);
    assert.equal(csv.status, 0);
    assert.match(csv.stdout, /Tie-Out,Variance,/);
    assert.match(csv.stdout, /VERIFIED \(\$0\.00\)/);
  });

  it('23. CLI form7203 --fail-on-excess-dist returns exit code 0 when covered and exit code 2 on §1368(b)(2) capital gain', () => {
    const okRes = runCliProc(['form7203', SAMPLE_PATH, '--fail-on-excess-dist']);
    assert.equal(okRes.status, 0);

    const excessRes = runCliProc([
      'form7203',
      SAMPLE_PATH,
      '--distributions',
      '250000',
      '--fail-on-excess-dist',
      '--format',
      'json',
    ]);
    assert.equal(excessRes.status, 2);
    const parsed = JSON.parse(excessRes.stdout);
    assert.ok(parsed.excessDistributionCapitalGainCents > 0);
    assert.equal(parsed.tieOutVerified, true);
  });

  it('24. Accepts standalone dollar-denominated basis.json and scenario.json files seamlessly', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'scorp-cli-test-'));
    try {
      const basisFile = path.join(tmpDir, 'basis.json');
      fs.writeFileSync(
        basisFile,
        JSON.stringify({
          entityName: 'Harbor Tech Corp',
          taxYear: 2026,
          begStockBasis: 20000,
          ordinaryBusinessIncome: 50000,
          nonDividendDistributions: 95000,
          debts: [],
          lossCategories: [],
        }),
      );
      const res = runCliProc(['form7203', basisFile, '--format', 'json', '--fail-on-excess-dist']);
      assert.equal(res.status, 2);
      const parsed = JSON.parse(res.stdout);
      assert.equal(parsed.metadata.entityName, 'Harbor Tech Corp');
      assert.equal(parsed.excessDistributionCapitalGainCents, 2_500_000);
      assert.equal(parsed.tieOutVerified, true);

      const outFile = path.join(tmpDir, 'report.md');
      const optRes = runCliProc(['optimize', SAMPLE_PATH, '--ca-surcharge', '-o', outFile]);
      assert.equal(optRes.status, 0);
      const mdOut = fs.readFileSync(outFile, 'utf8');
      assert.match(mdOut, /2026 S-Corp Reasonable Compensation/);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
