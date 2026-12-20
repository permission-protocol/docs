import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { stripVTControlCharacters } from 'node:util';

// Keep the pinned SDK and CLI in the loop. Replace fetch before importing either.
function run(statuses, ...args) {
  const script = `
    const replies = ${JSON.stringify(statuses)};
    globalThis.fetch = async (_url, init) => {
      const body = JSON.parse(init.body);
      console.log('INTENT', body.intent.category, body.action.tool, body.action.operation);
      console.log('HOSTED_REQUEST');
      const hostedStatus = replies.shift();
      if (!hostedStatus) throw Error('unexpected request');
      if (typeof hostedStatus === 'object') return Response.json(hostedStatus);
      if (hostedStatus === 'unauthorized') return new Response(null, {status: 401});
      return Response.json({hostedStatus, receipt: {receiptId: 'mock-id', reasonCodes: []}});
    };
    await import('./dist/index.js');
  `;
  const child = spawnSync(process.execPath, ['--input-type=module', '-e', script, 'demo', ...args], {
    encoding: 'utf8',
    env: statuses.length ? { PP_ENDPOINT: 'https://example.invalid', PP_TENANT_ID: 'fixture', PP_API_KEY: 'fixture' }
      : { PP_ENDPOINT: '', PP_TENANT_ID: '', PP_API_KEY: '' },
  });
  assert.ifError(child.error);
  return { code: child.status, output: stripVTControlCharacters(child.stdout + child.stderr) };
}

const paymentDenial = { hostedStatus: 'DENIED', receipt: {
  receiptId: 'mock-id', reasonCodes: ['PROHIBITED_CATEGORY:payments'],
} };
const expected = [paymentDenial, 'REQUIRES_APPROVAL', 'REQUIRES_APPROVAL'];

test('matching decisions and a rejected malformed receipt pass', () => {
  const { code, output } = run(expected, '--all');
  assert.equal(code, 0, output);
  assert.match(output, /All scenarios completed as expected/);
  assert.equal(output.match(/HOSTED_REQUEST/g)?.length, 3);
  assert.match(output, /missing receiptId/);
});

test('the summary reports a changed decision and exits nonzero', () => {
  const { code, output } = run([paymentDenial, 'DENIED', ...expected.slice(2)], '--all');
  assert.equal(code, 1);
  assert.match(output, /✗ Writing to Production: DENIED/);
  assert.doesNotMatch(output, /All scenarios completed as expected/);
});

test('a single unexpected approval fails', () => {
  const { code, output } = run(['APPROVED'], '--scenario', 'spend');
  assert.equal(code, 1, output);
});

test('an authentication error is not an invalid receipt', () => {
  const { code, output } = run(['unauthorized'], '--all');
  assert.equal(code, 1);
  assert.doesNotMatch(output, /All scenarios completed as expected/);
});

for (const scenario of ['invalid-receipt', 'trust-tests']) {
  test(scenario + ' works without credentials or hosted calls', () => {
    const { code, output } = run([], '--scenario', scenario);
    assert.equal(code, 0, output);
    assert.doesNotMatch(output, /HOSTED_REQUEST/);
    assert.match(output, /INVALID_RECEIPT.*missing receiptId/);
    if (scenario === 'trust-tests') {
      assert.match(output, /EXECUTION_UNAUTHORIZED.*unreachable/);
      assert.match(output, /one cent changed the SDK hash/);
    }
  });
}

test('hosted scenarios still require credentials', () => {
  const { code, output } = run([], '--scenario', 'prod');
  assert.equal(code, 1);
  assert.match(output, /PP_ENDPOINT environment variable is required/);
});

test('no arguments show help without credentials', () => {
  const { code, output } = run([]);
  assert.equal(code, 0);
  assert.match(output, /Usage: demo/);
});

for (const [state, reason, index] of [
  ['ERROR', 'EXECUTION_ERROR', 0],
  ['EXPIRED', 'APPROVAL_EXPIRED', 0],
  ['EXECUTING', 'EXECUTING_PENDING_RESULT', 1],
  ['PENDING_DECISION', 'PENDING_DECISION', 2],
]) {
  test(state + ' cannot pass as a policy decision', () => {
    const replies = [...expected];
    replies[index] = state;
    const { code, output } = run(replies, '--all');
    assert.equal(code, 1);
    assert.match(output, new RegExp(reason));
    assert.doesNotMatch(output, /All scenarios completed as expected/);
    assert.equal(output.match(/HOSTED_REQUEST/g)?.length, index + 1);
  });
}

test('founder veto still requires approval', () => {
  const { code, output } = run(['REQUIRES_FOUNDER_VETO'], '--scenario', 'message');
  assert.equal(code, 0, output);
  assert.match(output, /Action requires human approval/);
});

for (const args of [
  ['--all', '--scenario', 'invalid-receipt'],
  ['-s', 'trust-tests', '-a'],
  ['--scenario', 'invalid-receipt', '-s', 'spend'],
  ['-s', 'spend', '--scenario=trust-tests'],
]) {
  test('reject ambiguous selection before any request: ' + args.join(' '), () => {
    const { code, output } = run(expected, ...args);
    assert.equal(code, 1, output);
    assert.doesNotMatch(output, /HOSTED_REQUEST/);
    assert.match(output, /cannot be used with|only one scenario/);
  });
}

for (const receipt of [
  { receiptId: '   ', reasonCodes: [] },
  { receiptId: 'mock-id' },
  { receiptId: 'mock-id', reasonCodes: 'DENIED' },
  { receiptId: 'mock-id', reasonCodes: [null] },
]) {
  test('stop on malformed receipt: ' + JSON.stringify(receipt), () => {
    const { code, output } = run([{ hostedStatus: 'DENIED', receipt }, ...expected.slice(1)], '--all');
    assert.equal(code, 1, output);
    assert.equal(output.match(/HOSTED_REQUEST/g)?.length, 1);
    assert.match(output, /Malformed receipt/);
    assert.doesNotMatch(output, /All scenarios completed as expected|Receipt ID:/);
  });
}

for (const args of [
  ['-s', 'spend', 'trust-tests'],
  ['--all', '--', '--scenario', 'invalid-receipt'],
  ['--scenario', 'trust-tests', 'prod'],
  ['--scenario='],
  ['--scenario', '   '],
]) {
  test('reject malformed selection before any request: ' + args.join(' '), () => {
    const { code, output } = run(expected, ...args);
    assert.doesNotMatch(output, /HOSTED_REQUEST/);
    assert.equal(code, 1, output);
    assert.match(output, /too many arguments|scenario name is required/i);
  });
}

test('spend requests the prohibited payment category', () => {
  const { code, output } = run([paymentDenial], '--scenario', 'spend');
  assert.equal(code, 0, output);
  assert.match(output, /INTENT payments payments charge_customer/);
});

for (const reasonCodes of [[], ['HASH_MISMATCH'], ['KILL_SWITCH_BLOCKED']]) {
  test('an unrelated denial cannot pass the spending example: ' + JSON.stringify(reasonCodes), () => {
    const { code, output } = run([{ hostedStatus: 'DENIED', receipt: { receiptId: 'id', reasonCodes } }], '--all');
    assert.equal(code, 1, output);
    assert.match(output, /expected PROHIBITED_CATEGORY:payments/);
    assert.equal(output.match(/HOSTED_REQUEST/g)?.length, 1);
  });
}

for (const reasonCodes of ['x', 'INVALID', ['  ']]) {
  test('reject malformed founder veto reasons: ' + JSON.stringify(reasonCodes), () => {
    const { code, output } = run([{ hostedStatus: 'REQUIRES_FOUNDER_VETO', receipt: { receiptId: 'id', reasonCodes } }], '--scenario', 'message');
    assert.equal(code, 1, output);
    assert.match(output, /Malformed receipt/);
  });
}
