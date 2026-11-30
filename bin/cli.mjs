#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import {
  IRS_2026,
  computeForm7203,
  formatForm7203Csv,
  formatForm7203Markdown,
  formatOptimizeCsv,
  formatOptimizeMarkdown,
  normalizeAgeBand,
  normalizeFilingStatus,
  normalizeForm7203Json,
  normalizeScorpScenarioJson,
  runScorpOptimization,
} from '../src/index.mjs';

const VERSION = '1.0.0';

function printHelp() {
  console.log(`scorp-comp v${VERSION}
Zero-dependency, 100% offline Node.js CLI for 2026 S-Corp Reasonable Compensation
optimization ($1,000-increment W-2 sweep balancing FICA, §199A QBI & Solo 401(k)),
Cost-Approach Duty Benchmarking, IRS Audit Risk Meter, 2% Shareholder Health W-2
Box 1/3/5 tie-out, and IRS Form 7203 Parts I–III Stock & Debt Basis rollforward.

USAGE:
  scorp-comp <command> <file.json> [options]

COMMANDS:
  optimize <scenario.json>     Compute 2026 S-Corp vs. Schedule C savings, sweep W-2
                               salary in $1,000 increments (FICA + §199A QBI + Solo 401(k)),
                               evaluate Cost-Approach Duty Benchmark & IRS Audit Risk Meter
  form7203 <basis.json>        Compute IRS Form 7203 Part I (Stock Basis), Part II (Direct
                               Shareholder Debt Basis & Restoration before Stock Basis,
                               excluding guaranteed bank loans), and Part III (Pro-Rata Loss
                               Ordering & Carryforward) with $0.00 conservation tie-out

OPTIMIZE OPTIONS:
  --format <markdown|json|csv> Output format (default: "markdown")
  --salary <dollars>           Override proposed W-2 cash salary in dollars
  --filing-status <status>     Override filing status: mfj, single, hoh, mfs
  --state-rate <pct>           Override individual state income tax rate (%)
  --ca-surcharge               Apply California 1.5% / $800 min S-Corp entity surcharge
  --sstb                       Treat trade/business as Specified Service (SSTB)
  --no-solo-401k               Disable Solo 401(k) contributions
  --age-band <band>            Owner age band: under50, age50to59, age60to63
  -o, --output <path>          Write output to file instead of stdout

FORM7203 OPTIONS:
  --format <markdown|json|csv> Output format (default: "markdown")
  --elect-1367g                Apply Treas. Reg. §1.1367-1(g) election (losses before nondeductible)
  --distributions <dollars>    Override non-dividend distributions in dollars
  --fail-on-excess-dist        Exit with code 2 if IRC §1368(b)(2) excess distribution
                               capital gain > $0.00
  -o, --output <path>          Write output to file instead of stdout

GENERAL OPTIONS:
  -h, --help                   Show help
  -v, --version                Show version

EXAMPLES:
  scorp-comp optimize samples/scorp-2026.json
  scorp-comp optimize samples/scorp-2026.json --format json
  scorp-comp optimize samples/scorp-2026.json --format csv -o out/w2-sweep-2026.csv
  scorp-comp optimize samples/scorp-2026.json --ca-surcharge --salary 125000
  scorp-comp form7203 samples/scorp-2026.json
  scorp-comp form7203 samples/scorp-2026.json --format json --fail-on-excess-dist
  scorp-comp form7203 samples/scorp-2026.json --distributions 200000 --fail-on-excess-dist`);
}

function parseFlags(argv) {
  const flags = {};
  const positionals = [];
  const booleanKeys = new Set([
    'help',
    'version',
    'ca-surcharge',
    'sstb',
    'no-solo-401k',
    'elect-1367g',
    'fail-on-excess-dist',
  ]);

  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '-h' || token === '--help') {
      flags.help = true;
    } else if (token === '-v' || token === '--version') {
      flags.version = true;
    } else if (token === '-o' || token === '--output') {
      flags.output = argv[++i];
    } else if (token.startsWith('--')) {
      const eqIdx = token.indexOf('=');
      if (eqIdx !== -1) {
        flags[token.slice(2, eqIdx)] = token.slice(eqIdx + 1);
      } else {
        const key = token.slice(2);
        const next = argv[i + 1];
        if (booleanKeys.has(key)) {
          if (
            next !== undefined &&
            ['true', 'false', '1', '0', 'yes', 'no'].includes(next.toLowerCase())
          ) {
            flags[key] = ['true', '1', 'yes'].includes(next.toLowerCase());
            i += 1;
          } else {
            flags[key] = true;
          }
        } else if (next === undefined || next.startsWith('-')) {
          flags[key] = true;
        } else {
          flags[key] = next;
          i += 1;
        }
      }
    } else {
      positionals.push(token);
    }
  }
  return { flags, positionals };
}

function parseNumberOption(raw, flagName, min = 0) {
  const cleaned = String(raw).replace(/[$,\s%]/g, '');
  const n = Number(cleaned);
  if (!Number.isFinite(n) || n < min) {
    throw new RangeError(`Invalid --${flagName} "${raw}". Expected a number >= ${min}.`);
  }
  return n;
}

function readJsonFile(filePath, label) {
  if (!filePath || typeof filePath !== 'string') {
    throw new Error(`Missing required ${label} JSON file path.`);
  }
  const resolved = path.resolve(filePath);
  const raw = fs.readFileSync(resolved, 'utf8');
  try {
    return JSON.parse(raw);
  } catch (err) {
    throw new SyntaxError(`Invalid JSON in "${filePath}": ${err.message}`);
  }
}

function writeOut(content, outputPath) {
  if (outputPath) {
    const resolved = path.resolve(outputPath);
    fs.mkdirSync(path.dirname(resolved), { recursive: true });
    fs.writeFileSync(resolved, content, 'utf8');
  } else {
    process.stdout.write(content);
  }
}

export function runCli(argv = process.argv.slice(2)) {
  if (argv.length === 0 || argv[0] === '-h' || argv[0] === '--help' || argv[0] === 'help') {
    printHelp();
    return 0;
  }
  if (argv[0] === '-v' || argv[0] === '--version') {
    console.log(VERSION);
    return 0;
  }

  const command = argv[0].toLowerCase();
  const { flags, positionals } = parseFlags(argv.slice(1));
  if (flags.help) {
    printHelp();
    return 0;
  }

  try {
    if (command === 'optimize' || command === 'opt') {
      const jsonPath = positionals[0] || flags.input;
      if (!jsonPath) {
        throw new Error(
          'Provide a scenario JSON file path. Usage: scorp-comp optimize <scenario.json>',
        );
      }

      const format = String(flags.format || 'markdown').toLowerCase();
      if (!['markdown', 'json', 'csv'].includes(format)) {
        throw new RangeError(
          `Invalid --format "${format}". Expected "markdown", "json", or "csv".`,
        );
      }

      const raw = readJsonFile(jsonPath, 'scenario');
      const { inputs, duties } = normalizeScorpScenarioJson(raw);

      if (flags.salary !== undefined) {
        inputs.proposedW2SalaryCents = Math.round(
          parseNumberOption(flags.salary, 'salary', 0) * 100,
        );
      }
      if (flags['filing-status'] !== undefined) {
        inputs.filingStatus = normalizeFilingStatus(flags['filing-status']);
        if (raw.inputs?.standardOrItemizedDeductionCents === undefined &&
            raw.standardOrItemizedDeductionCents === undefined &&
            raw.standardOrItemizedDeduction === undefined) {
          inputs.standardOrItemizedDeductionCents =
            IRS_2026.STANDARD_DEDUCTION[inputs.filingStatus];
        }
      }
      if (flags['state-rate'] !== undefined) {
        inputs.stateTaxRatePct = parseNumberOption(flags['state-rate'], 'state-rate', 0);
      }
      if (flags['ca-surcharge']) {
        inputs.stateScorpSurchargePct = 1.5;
        inputs.stateScorpMinTaxCents = 80_000;
      }
      if (flags.sstb) {
        inputs.isSstb = true;
      }
      if (flags['no-solo-401k']) {
        inputs.enableSolo401k = false;
      }
      if (flags['age-band'] !== undefined) {
        inputs.ownerAgeBand = normalizeAgeBand(flags['age-band']);
      }

      const report = runScorpOptimization(inputs, duties);

      let output;
      if (format === 'json') {
        output = `${JSON.stringify({ inputs, ...report }, null, 2)}\n`;
      } else if (format === 'csv') {
        output = formatOptimizeCsv(inputs, report);
      } else {
        output = `${formatOptimizeMarkdown(inputs, report)}\n`;
      }

      writeOut(output, flags.output);
      return 0;
    }

    if (command === 'form7203' || command === '7203' || command === 'basis') {
      const jsonPath = positionals[0] || flags.input;
      if (!jsonPath) {
        throw new Error(
          'Provide a basis JSON file path. Usage: scorp-comp form7203 <basis.json>',
        );
      }

      const format = String(flags.format || 'markdown').toLowerCase();
      if (!['markdown', 'json', 'csv'].includes(format)) {
        throw new RangeError(
          `Invalid --format "${format}". Expected "markdown", "json", or "csv".`,
        );
      }

      const raw = readJsonFile(jsonPath, 'Form 7203 basis');
      const { form7203, metadata } = normalizeForm7203Json(raw);

      if (flags['elect-1367g']) {
        form7203.electLossesBeforeNondeductible1367g = true;
      }
      if (flags.distributions !== undefined) {
        form7203.nonDividendDistributionsCents = Math.round(
          parseNumberOption(flags.distributions, 'distributions', 0) * 100,
        );
      }

      const report = computeForm7203(form7203);

      let output;
      if (format === 'json') {
        output = `${JSON.stringify({ metadata, inputs: form7203, ...report }, null, 2)}\n`;
      } else if (format === 'csv') {
        output = formatForm7203Csv(metadata, report);
      } else {
        output = `${formatForm7203Markdown(metadata, form7203, report)}\n`;
      }

      writeOut(output, flags.output);

      if (flags['fail-on-excess-dist'] && report.excessDistributionCapitalGainCents > 0) {
        return 2;
      }
      return 0;
    }

    throw new Error(
      `Unknown command "${command}". Run "scorp-comp --help" for usage.`,
    );
  } catch (err) {
    console.error(`Error: ${err.message}`);
    return 1;
  }
}

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);
if (isDirectRun) {
  process.exitCode = runCli();
}
