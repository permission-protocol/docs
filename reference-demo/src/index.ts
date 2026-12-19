#!/usr/bin/env node
/**
 * Permission Protocol Reference Demo
 * 
 * Demonstrates authority boundaries for AI agents:
 * - DENIED: Spending money
 * - REQUIRES_APPROVAL: Writing to production
 * - REQUIRES_APPROVAL: Messaging customers
 * - ERROR: Invalid receipt (fail-closed)
 * - TRUST TESTS: Offline SDK checks
 * 
 * Usage:
 *   pnpm demo:run --scenario spend
 *   pnpm demo:run --scenario prod
 *   pnpm demo:run --scenario message
 *   pnpm demo:run --scenario invalid-receipt
 *   pnpm demo:run --scenario trust-tests
 *   pnpm demo:run --all
 */

import { Command, InvalidArgumentError, Option } from 'commander';
import { config } from 'dotenv';
import { PermissionRouter } from '@permission-protocol/sdk';
import { printHeader, printSeparator, printSummary } from './output.js';

// Load environment variables
config();

// Validate environment
function validateEnv(): { endpoint: string; apiKey: string; tenantId: string; agentId: string } {
  const endpoint = process.env.PP_ENDPOINT;
  const apiKey = process.env.PP_API_KEY;
  const tenantId = process.env.PP_TENANT_ID;
  const agentId = process.env.PP_AGENT_ID || 'demo-agent';

  if (!endpoint) {
    console.error('Error: PP_ENDPOINT environment variable is required');
    console.error('Set it to your Permission Protocol API endpoint');
    process.exit(1);
  }

  if (!apiKey) {
    console.error('Error: PP_API_KEY environment variable is required');
    console.error('Use the execute key issued for your test workspace');
    process.exit(1);
  }

  if (!tenantId) {
    console.error('Error: PP_TENANT_ID environment variable is required');
    console.error('This is your company/tenant ID in Permission Protocol');
    process.exit(1);
  }

  return { endpoint, apiKey, tenantId, agentId };
}

// Import scenarios dynamically to avoid loading before config
async function loadScenarios() {
  return {
    spend: await import('./scenarios/spend.js'),
    prod: await import('./scenarios/prod-write.js'),
    message: await import('./scenarios/message.js'),
    'invalid-receipt': await import('./scenarios/invalid-receipt.js'),
    'trust-tests': await import('./scenarios/trust-tests.js'),
  };
}

type ScenarioName = 'spend' | 'prod' | 'message' | 'invalid-receipt' | 'trust-tests';

const program = new Command();

program
  .name('demo')
  .allowExcessArguments(false)
  .description('Permission Protocol reference demo - authority boundaries for AI agents')
  .version('1.0.0');

program
  .option('-s, --scenario <name>', 'Hosted: spend, prod, message. Offline: invalid-receipt, trust-tests',
    (name: string, previous?: string) => {
      if (!name.trim()) throw new InvalidArgumentError('A scenario name is required.');
      if (previous !== undefined) throw new InvalidArgumentError('Choose only one scenario.');
      return name;
    })
  .addOption(new Option('-a, --all', 'Run three hosted scenarios then the offline missing-ID check').conflicts('scenario'))
  .action(async (options) => {
    if (!options.all && !options.scenario) return program.outputHelp();
    const scenarios = await loadScenarios();
    const name = options.scenario as ScenarioName;
    if (!options.all && !Object.hasOwn(scenarios, name)) {
      throw new Error(`Unknown scenario: ${name}. Use --help to list scenarios.`);
    }

    printHeader();
    if (!options.all && (name === 'invalid-receipt' || name === 'trust-tests')) {
      await scenarios[name].run();
      return;
    }

    const env = validateEnv();
    PermissionRouter.configure({ endpoint: env.endpoint, apiKey: env.apiKey });
    const order = options.all ? ['spend', 'prod', 'message', 'invalid-receipt'] as const : [name];
    const results = [];
    for (const key of order) {
      if (results.length) printSeparator();
      const scenario = scenarios[key];
      const status = await scenario.run(env.tenantId, env.agentId);
      results.push({ scenario: scenario.SCENARIO_NAME, status, match: status === scenario.EXPECTED_STATUS });
    }
    if (options.all) printSummary(results);
    if (results.some(result => !result.match)) process.exitCode = 1;
  });

program.parseAsync(process.argv, { from: 'node' }).catch(error => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
