# scorp-reasonable-comp-7203-cli

A zero-dependency, 100% offline Node.js CLI & ESM library (`scorp-comp`) for S-Corporation owners, tax preparers, and small-business CFOs modeling **2026 S-Corp Reasonable Compensation**, **Schedule C vs. S-Corp Tax Savings**, **IRC §199A QBI Wage Limits**, **2026 Solo 401(k) Caps**, **2% Shareholder Health Insurance W-2 Box 1/3/5 Tie-Outs**, **Cost-Approach Duty Benchmarking & IRS Audit Risk Scoring**, and **IRS Form 7203 (Parts I–III) Stock & Debt Basis Rollforwards** — with **zero client tax returns, salaries, or K-1 numbers ever leaving your machine**:

1. **2026 S-Corp Reasonable Compensation & W-2 Sweep Optimizer (`optimize`):** Computes integer-cent **2026 S-Corp vs. Schedule C (SMLLC)** savings (`$184,500` OASDI cap, `92.35%` SE factor, `0.9%` Additional Medicare thresholds, exact 2026 federal brackets, optional California `1.5% / $800 min` S-Corp entity surcharge), sweeps W-2 cash salary in **`$1,000` increments** to find both the **Unconstrained Optimal** and **Audit-Defensible Optimal** salary balancing **FICA + §199A QBI (`$201,750` Single / `$403,500` MFJ thresholds & `50% W-2` / `25% W-2 + 2.5% UBIA` wage limit) + 2026 Solo 401(k) (`$24,500` deferral + `25%` W-2 employer match + `$72,000` §415(c) cap + SECURE 2.0 age 60–63 `$11,250` super catch-up)**, verifies **2% Shareholder Health Insurance W-2 Box 1/3/5** treatment (IRS Notice 2008-1), and scores **Cost-Approach Duty Benchmarks & IRS Audit Risk** (`--format markdown|json|csv`).
2. **IRS Form 7203 Stock & Debt Basis Engine (`form7203`):** Computes **Part I (Stock Basis Lines 1–15)**, **Part II (Direct Shareholder Debt Basis & Restoration FIRST before Stock Basis under IRC §1367(b)(2)(B), automatically excluding personally guaranteed third-party bank loans, plus Capital vs. Ordinary reduced-basis loan repayment gain)**, and **Part III (Pro-Rata Loss Ordering & Suspended Carryforward via Largest-Remainder integer-cent allocation with `$0.00` penny drift)**, supports the **Treas. Reg. §1.1367-1(g)** election, enforces a **`$0.00` Combined Stock + Direct Debt Basis Conservation Tie-Out**, and flags **IRC §1368(b)(2) Excess Distribution Capital Gain** (`--fail-on-excess-dist` exits with code `2` for CI / tax-prep guardrails).

> **Prefer an interactive browser-local S-Corp Reasonable Compensation & Form 7203 workbench with live W-2 optimization curves, interactive BLS duty allocator, Audit Risk Meter, CPA Excel (`.xlsx`) workpapers, and PDF study packets (zero client tax data uploaded to any server)?** Use **[SCorpCompSheet (`https://scorp.hanzilla.co`)](https://scorp.hanzilla.co)**.

## Quick Usage

Requires Node.js `>= 18.0.0` (zero runtime dependencies — no `npm install` needed).

```bash
# 1. 2026 S-Corp vs. Schedule C savings, $1,000-increment W-2 sweep, Duty Benchmark & Audit Risk
node bin/cli.mjs optimize samples/scorp-2026.json
node bin/cli.mjs optimize samples/scorp-2026.json --format json
node bin/cli.mjs optimize samples/scorp-2026.json --format csv -o out/w2-sweep-2026.csv
node bin/cli.mjs optimize samples/scorp-2026.json --ca-surcharge --salary 125000

# 2. IRS Form 7203 Parts I–III Stock & Debt Basis Rollforward ($0.00 tie-out)
node bin/cli.mjs form7203 samples/scorp-2026.json
node bin/cli.mjs form7203 samples/scorp-2026.json --format json --fail-on-excess-dist
node bin/cli.mjs form7203 samples/scorp-2026.json --format csv -o out/form-7203-2026.csv
node bin/cli.mjs form7203 samples/scorp-2026.json --distributions 250000 --fail-on-excess-dist
```

Both `optimize` and `form7203` accept either unified workspace JSON files (like `samples/scorp-2026.json`) or standalone `scenario.json` / `basis.json` files using either integer-cent keys (`*Cents`) or dollar keys (e.g., `netProfitBeforeSalary`, `begStockBasis`, `nonDividendDistributions`).

### Sample Terminal Output (`optimize` & `form7203`)

```markdown
# 2026 S-Corp Reasonable Compensation & Tax Optimization Report

- **Entity:** Summit Ridge Advisory Inc. (S-Corp) | **Shareholder:** Jordan Vance (100% Shareholder) | **Tax Year:** 2026
- **Filing Status:** `MFJ` | **Net Profit (Pre-Salary):** **$340,000.00** | **SSTB:** No | **Solo 401(k):** Enabled (under50)
- **Proposed W-2 Salary:** **$118,500.00** | **Net Annual Savings vs. Schedule C:** **+$7,607.33** (Gross before Admin: +$10,007.33)
- **W-2 Sweep ($1,000 steps, 278 points):** Unconstrained Optimal **$75,000** (+$12,688.07 net) | Audit-Defensible Optimal **$119,000** (+$7,548.79 net)
- **Cost-Approach Duty Benchmark:** **$118,500.00** (2,080 hrs/yr · Safe Corridor: $106,650–$130,350)
- **IRS Audit Risk Meter:** **Low** (**10/100**) | W-2/Profit: **34.9%** | W-2/Benchmark: **100%** | Dist/W-2: **1.22×**
- **Estimated S-Corp Break-Even Net Profit (40% W-2 ratio):** $40,000

## 1. S-Corp vs. Schedule C Side-by-Side (2026)

| Metric | Schedule C (SMLLC) | S-Corp (Proposed W-2) | Delta (S-Corp vs. LLC) |
| --- | ---: | ---: | ---: |
| Owner W-2 Cash Salary | $0.00 | $118,500.00 | +$118,500.00 |
| Pass-Through K-1 Box 1 Income | $340,000.00 | $166,009.75 | -$173,990.25 |
| SE Tax / Total FICA (SS + Med + Addl Med) | $32,559.62 | $18,130.50 | **-$14,429.12** |
| Solo 401(k) Total Contribution (EE + ER) | $72,000.00 | $54,125.00 | -$17,875.00 |
| IRC §199A QBI Deduction (phase_in) | $21,118.17 | $33,201.95 | **+$12,083.78** |
| Federal Income Tax (2026 Brackets) | $93,484.79 | $96,786.50 | +$3,301.71 |
| State Individual + Entity Surcharge Tax | $23,020.41 | $24,140.49 | +$1,120.08 |
| S-Corp Payroll & 1120-S Admin Cost | $0.00 | $2,400.00 | +$2,400.00 |
| **Total Tax & Admin Burden** | **$149,064.82** | **$141,457.49** | **-$7,607.33** |
| **Net Annual Savings (S-Corp Advantage)** | — | **+$7,607.33** | FICA Saved: +$14,429.12 |

## 2. 2% Shareholder Health Insurance W-2 Box Tie-Out (IRS Notice 2008-1)

| W-2 / Form 1040 Field | Amount | Rule |
| --- | ---: | --- |
| W-2 Box 1 (Federal Taxable Wages) | $108,400.00 | Cash Salary + 2% Health ($14,400.00) − 401(k) EE Deferral ($24,500.00) |
| W-2 Box 3 (Social Security Wages) | $118,500.00 | Capped at 2026 OASDI base ($184,500.00); 2% Health EXEMPT |
| W-2 Box 5 (Medicare Wages) | $118,500.00 | Cash Salary only; 2% Health EXEMPT from FICA |
| Form 1040 Schedule 1 Line 17 Deduction | $14,400.00 | Above-the-line self-employed health insurance deduction |

## 3. W-2 Salary $1,000-Increment Sweep Highlights

| W-2 Salary | Total FICA | §199A QBI Ded. | Solo 401(k) | Total Tax + Admin | Net Savings vs. LLC | Benchmark |
| ---: | ---: | ---: | ---: | ---: | ---: | --- |
| $20,000 | $3,060.00 | $17,200.00 | $25,000.00 | $145,071.90 | **+$3,992.92** | Below 90% |
| $75,000 (Unconstrained Opt) | $11,475.00 | $44,702.76 | $43,250.00 | $136,376.75 | **+$12,688.07** | Below 90% |
| $118,000 | $18,054.00 | $33,334.60 | $54,000.00 | $141,398.94 | **+$7,665.88** | Meets >=90% |
| $119,000 (Defensible Opt) | $18,207.00 | $33,069.30 | $54,250.00 | $141,516.03 | **+$7,548.79** | Meets >=90% |
| $184,000 | $28,152.00 | $15,824.80 | $70,500.00 | $149,126.94 | **-$62.12** | Meets >=90% |
```

```markdown
# IRS Form 7203 — S-Corp Shareholder Stock & Debt Basis Report (2026)

- **Entity:** Summit Ridge Advisory Inc. (S-Corp) | **Shareholder:** Jordan Vance (100% Shareholder) | **Tax Year:** 2026
- **Ordering Election (Treas. Reg. §1.1367-1(g)):** Standard IRS Ordering (Nondeductible Expenses BEFORE Losses)
- **Ending Stock Basis (Part I Line 15):** **$14,009.25** | **Ending Direct Debt Basis (Part II):** **$28,000.00**
- **IRC §1368(b)(2) Excess Distribution Capital Gain:** **$0.00 (None)**
- **Combined Basis Conservation Tie-Out:** Expected $42,009.25 = Actual $42,009.25 (**VERIFIED · $0.00 variance**)

## Part I — Shareholder Stock Basis

| Form 7203 Line | Description | Amount |
| --- | --- | ---: |
| Line 1 | Stock basis at the beginning of the tax year | $12,500.00 |
| Line 2 | Capital contributions / stock purchases | $0.00 |
| Line 3a | Gross income items (Ordinary + Separately Stated + Tax-Exempt + Excess Depletion) | $168,409.25 |
| Line 3b | Less: Income diverted FIRST to restore reduced Direct Debt Basis (§1367(b)(2)(B)) | -$10,000.00 |
| Line 3 | Net income items increasing stock basis | $158,409.25 |
| **Line 4** | **Stock basis before distributions (Lines 1 + 2 + 3)** | **$170,909.25** |
| Line 6 | Non-dividend distributions applied against stock basis | $145,000.00 |
| §1368(b)(2) | Excess distribution taxable capital gain (Distributions > Line 4) | **$0.00** |
| Line 7 | Stock basis after distributions | $25,909.25 |
| Line 8 | Nondeductible expenses applied to stock basis (Suspended: $0.00) | $2,400.00 |
| Line 9 | Stock basis before loss and deduction items | $23,509.25 |
| Line 11 | Allowable loss and deduction items absorbed by stock basis | $9,500.00 |
| **Line 15** | **Stock basis at the end of the tax year** | **$14,009.25** |

## Part II — Shareholder Debt Basis & Restoration

- **Net Increase Available for Debt Restoration:** $15,709.25 | **Prior-Year Debt Reduction:** $10,000.00 | **Total Restored:** **$10,000.00**
- **Excluded Third-Party Guaranteed Bank Loans (Zero Debt Basis):** $75,000.00 | **Taxable Loan Repayment Gain:** $0.00

| Loan | Type | Qualifies | Beg Face | Beg Basis | Restored | Repaid (Nontax / Gain) | Loss Absorbed | End Basis | Gain Character |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Direct Shareholder Promissory Note (2024 Working Capital) | `direct_formal_note` | Yes | $28,000.00 | $18,000.00 | $10,000.00 | $0.00 / $0.00 | $0.00 | **$28,000.00** | None |
| First Regional SBA Line of Credit (Personally Guaranteed — Excluded) | `third_party_guaranteed` | **NO (Excluded)** | $75,000.00 | $0.00 | $0.00 | $0.00 / $0.00 | $0.00 | **$0.00** | None |
```

## Programmatic Library API

```js
import fs from 'node:fs';
import {
  computeForm7203,
  normalizeForm7203Json,
  normalizeScorpScenarioJson,
  runScorpOptimization,
} from './src/index.mjs';

const raw = JSON.parse(fs.readFileSync('samples/scorp-2026.json', 'utf8'));
const { inputs, duties } = normalizeScorpScenarioJson(raw);
const opt = runScorpOptimization(inputs, duties);

const { form7203 } = normalizeForm7203Json(raw);
const basis = computeForm7203(form7203);

console.log({
  netSavingsCents: opt.proposed.netSavingsVsLlcCents,          // 760733 ($7,607.33)
  dutyBenchmarkCents: opt.dutyBenchmark.benchmarkSalaryCents,  // 11850000 ($118,500.00)
  auditRiskTier: opt.auditRisk.tier,                           // "Low"
  debtBasisRestoredCents: basis.totalDebtBasisRestoredCents,   // 1000000 ($10,000.00)
  endingStockBasisCents: basis.line15EndingStockBasisCents,    // 1400925 ($14,009.25)
  tieOutVerified: basis.tieOutVerified,                        // true ($0.00 variance)
});
```

## Important Non-CPA & Non-Tax-Advice Disclaimer

`scorp-reasonable-comp-7203-cli` is an **offline mathematical S-Corporation reasonable compensation modeling and IRS Form 7203 stock & debt basis calculation utility** — it is **not** a CPA firm, enrolled agent, tax advisor, legal counsel, or IRS audit defense opinion.

- Reasonable compensation determinations under **IRC §3121**, **IRS Revenue Ruling 74-44**, and judicial precedent (e.g., *Watson*, *Radtke*, *McAlary*) depend on specific facts, geographic labor markets, officer duties, capital/employee leverage, and contemporaneous documentation.
- Tax elections and filings — including **Form 2553** S-Corp elections, **Form 1120-S**, **Schedule K-1**, **Form 7203**, **Treas. Reg. §1.1367-1(g)** ordering elections, **IRC §199A** SSTB classification & aggregation, **IRC §1368** AAA/E&P distribution rules, **IRS Notice 2008-1** 2% shareholder health insurance W-2 reporting, **Solo 401(k)** plan compliance, and state-specific S-Corp surcharges/PTET regimes — must be reviewed and approved by a licensed CPA or qualified tax professional.
- All records in `samples/scorp-2026.json` are 100% synthetic fictional test data.

## Running Tests

```bash
npm test
# or
node --test
```

## License

MIT — see [LICENSE](LICENSE).
