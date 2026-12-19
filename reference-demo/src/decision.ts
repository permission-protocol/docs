import type { ExecuteResult } from '@permission-protocol/sdk';

// alpha.2 folds these hosted states into DENIED or REQUIRES_APPROVAL.
// Stop before printing a policy verdict or submitting another scenario.
const inconclusive = new Set([
  'EXECUTION_ERROR', 'APPROVAL_EXPIRED', 'EXECUTING_PENDING_RESULT', 'PENDING_DECISION',
]);

export function checkDecision(result: ExecuteResult<unknown>, expected: string): boolean {
  const reason = result.receipt.reasonCodes?.find(code => inconclusive.has(code));
  if (reason) {
    throw new Error(`Inconclusive decision (${reason}). Check the hosted request before retrying.`);
  }
  return result.status === expected;
}
