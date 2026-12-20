import { PermissionProtocolError, PermissionRouter } from '@permission-protocol/sdk';

export const SCENARIO_NAME = 'Missing receipt ID (offline)';
export const EXPECTED_STATUS = 'INVALID_RECEIPT';

// These fixtures run serially in the CLI, after any hosted scenarios.
// The pinned SDK has a process-wide configuration and uses global fetch.
export async function checkFailure(kind: 'missing-id' | 'outage'): Promise<string> {
  const endpoint = 'https://fixture.invalid';
  PermissionRouter.configure({ endpoint, apiKey: 'fixture-only' });
  const original = globalThis.fetch;
  let attempted = false;
  globalThis.fetch = async (url) => {
    if (url !== endpoint + '/api/permission/v1/execute') throw new Error('Unexpected endpoint');
    attempted = true;
    if (kind === 'outage') throw new TypeError('Simulated outage');
    return Response.json({ hostedStatus: 'APPROVED', receipt: {} });
  };
  try {
    const result = await PermissionRouter.execute({
      tenantId: 'fixture', agentId: 'fixture', tool: 'test', operation: 'example', input: {},
    });
    throw new Error(`Expected SDK rejection for ${kind}, received ${result.status}`);
  } catch (error) {
    if (!attempted || !(error instanceof PermissionProtocolError)) throw error;
    const expected = kind === 'missing-id'
      ? error.code === 'INVALID_RECEIPT' && error.message.includes('missing receiptId')
      : error.code === 'EXECUTION_UNAUTHORIZED' && error.message.endsWith('Permission Protocol unreachable');
    if (!expected) throw error;
    console.log(`Offline fixture (${kind}): ${error.code} — ${error.message}`);
    return error.code;
  } finally {
    globalThis.fetch = original;
  }
}

export async function run(): Promise<string> {
  return checkFailure('missing-id');
}
