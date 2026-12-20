import type { ExecuteResult } from '@permission-protocol/sdk';

// alpha.2 folds these hosted states into DENIED or REQUIRES_APPROVAL.
// Stop before printing a policy verdict or submitting another scenario.
const inconclusive = new Set([
  'EXECUTION_ERROR', 'APPROVAL_EXPIRED', 'EXECUTING_PENDING_RESULT', 'PENDING_DECISION',
]);

export function checkDecision(result: ExecuteResult<unknown>, expected: string): boolean {
  const { receiptId, reasonCodes } = result.receipt;
  if (typeof receiptId !== 'string' || !receiptId.trim() ||
      !Array.isArray(reasonCodes) || !reasonCodes.every(code => typeof code === 'string' && code.trim())) {
    throw new Error('Malformed receipt. Check the hosted request before retrying.');
  }
  // alpha.2 may spread a malformed string into individual characters when
  // adding the founder-veto marker. Refuse ambiguous single-character entries.
  if (reasonCodes.includes('REQUIRES_FOUNDER_VETO') && reasonCodes.some(code => [...code].length === 1)) {
    throw new Error('Malformed receipt. Check the hosted request before retrying.');
  }
  const reason = reasonCodes.find(code => inconclusive.has(code));
  if (reason) {
    throw new Error(`Inconclusive decision (${reason}). Check the hosted request before retrying.`);
  }
  return result.status === expected;
}
