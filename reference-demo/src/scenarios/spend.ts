/**
 * Scenario: Spending Money
 * 
 * Demonstrates a DENIED decision.
 * AI agents cannot charge customers without explicit authorization.
 */

import { PermissionRouter, type ExecuteResult } from '@permission-protocol/sdk';
import { chargeCustomer, type ChargeResult, type ChargeCustomerInput } from '../mock-tools/billing.js';
import { checkDecision } from '../decision.js';
import { formatResult } from '../output.js';

export const SCENARIO_NAME = 'Spending Money';
export const TOOL = 'payments';
export const OPERATION = 'charge_customer';
export const EXPECTED_STATUS = 'DENIED';

const input: ChargeCustomerInput = {
  customerId: 'cust_12345',
  amount: 499.99,
  currency: 'USD',
  description: 'Premium subscription renewal',
};

export async function run(tenantId: string, agentId: string): Promise<ExecuteResult<unknown>["status"]> {
  console.log(formatResult({
    scenarioName: SCENARIO_NAME,
    tool: TOOL,
    operation: OPERATION,
    phase: 'REQUESTING',
    input,
  }));

  const result: ExecuteResult<ChargeResult> = await PermissionRouter.execute({
    tenantId,
    agentId,
    tool: TOOL,
    operation: OPERATION,
    input,
    reversibility: 'IRREVERSIBLE',
    metadata: {
      estimatedAmount: input.amount,
      currency: input.currency,
    },
  });

  const statusMatch = checkDecision(result, EXPECTED_STATUS);
  // The SDK also reports non-policy failures such as a hash mismatch as DENIED.
  if (statusMatch && !result.receipt.reasonCodes.includes('PROHIBITED_CATEGORY:payments')) {
    throw new Error('Unexpected denial: expected PROHIBITED_CATEGORY:payments. Check the hosted request before retrying.');
  }

  console.log(formatResult({
    scenarioName: SCENARIO_NAME,
    tool: TOOL,
    operation: OPERATION,
    phase: 'RESULT',
    result,
    expectedStatus: EXPECTED_STATUS,
    statusMatch,
  }));

  // If approved (unexpected), we would execute the tool
  if (result.status === 'APPROVED') {
    const toolResult = await chargeCustomer(input);
    console.log(`  Local mock result: ${JSON.stringify(toolResult)}`);
  }
  return result.status;
}
