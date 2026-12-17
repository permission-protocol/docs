/**
 * Scenario: Fail-Closed Behavior
 * 
 * Demonstrates that the SDK fails closed when it cannot verify authorization.
 * This is NOT a 4th status - it's an exception path that blocks execution.
 * 
 * When the Permission Protocol is unreachable, returns an error, or the
 * receipt cannot be verified, the SDK throws an exception and the action
 * MUST NOT proceed.
 * 
 * This shows: "No receipt = No deploy"
 */

import { PermissionRouter, PermissionProtocolError } from '@permission-protocol/sdk';
import { formatFailClosed } from '../output.js';

export const SCENARIO_NAME = 'Fail-Closed Behavior';
export const TOOL = 'test.invalid';
export const OPERATION = 'invalid_operation_that_does_not_exist';
// Note: This is NOT a status - it's an exception path
// The SDK's 3-state model is: APPROVED, REQUIRES_APPROVAL, DENIED
// Failures throw exceptions, they don't return a 4th status
export const EXPECTED_STATUS = 'EXCEPTION';

const input = {
  action: 'Exercise the invalid-receipt scenario',
};

export async function run(tenantId: string, agentId: string): Promise<string> {
  console.log(formatFailClosed({
    scenarioName: SCENARIO_NAME,
    tool: TOOL,
    operation: OPERATION,
    phase: 'REQUESTING',
  }));

  try {
    // A valid denial is a decision, not evidence of a malformed receipt.
    const result = await PermissionRouter.execute({
      tenantId,
      agentId,
      tool: 'test',
      operation: OPERATION,
      input,
      reversibility: 'UNKNOWN',
    });

    // If we get here, something unexpected happened
    console.log(formatFailClosed({
      scenarioName: SCENARIO_NAME,
      tool: TOOL,
      operation: OPERATION,
      phase: 'UNEXPECTED',
      message: 'Expected a rejected receipt but received a decision.',
    }));
    
    return result.status;
  } catch (error) {
    if (!(error instanceof PermissionProtocolError) || error.code !== 'INVALID_RECEIPT') {
      throw error;
    }
    console.log(formatFailClosed({
      scenarioName: SCENARIO_NAME,
      tool: TOOL,
      operation: OPERATION,
      phase: 'FAIL_CLOSED',
      errorCode: error.code,
      errorMessage: error.message,
    }));
    return EXPECTED_STATUS;
  }
}
