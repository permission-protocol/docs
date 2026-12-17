import { computeHash } from '@permission-protocol/sdk';
import { checkFailure } from './invalid-receipt.js';

export const SCENARIO_NAME = 'Offline SDK checks';
export const EXPECTED_STATUS = 'ALL_PASS';

export async function run(): Promise<string> {
  const action = { tool: 'billing', operation: 'refund', metadata: null };
  const hash = (amountCents: number) => computeHash({ ...action, input: { amountCents } });
  if (hash(100) === hash(101)) throw new Error('Changing the amount did not change the SDK hash');
  console.log('Changing the amount by one cent changed the SDK hash.');
  await checkFailure('outage');
  await checkFailure('missing-id');
  console.log('Three offline SDK checks passed. No signed receipt or deployment was verified.');
  return EXPECTED_STATUS;
}
