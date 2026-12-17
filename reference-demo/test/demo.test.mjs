import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { stripVTControlCharacters } from 'node:util';

// Keep the pinned SDK and CLI in the loop. Replace fetch before importing either.
function run(statuses, ...args) {
  const script = `
    const replies = ${JSON.stringify(statuses)};
    globalThis.fetch = async () => {
      const hostedStatus = replies.shift();
      if (!hostedStatus) throw Error('unexpected request');
      if (hostedStatus === 'unauthorized') return new Response(null, {status: 401});
      return Response.json({hostedStatus, receipt: hostedStatus === 'invalid'
        ? {} : {receiptId: 'mock-id', reasonCodes: []}});
    };
    await import('./dist/index.js');
  `;
  const child = spawnSync(process.execPath, ['--input-type=module', '-e', script, 'demo', ...args], {
    encoding: 'utf8',
    env: { ...process.env, PP_ENDPOINT: 'https://example.invalid', PP_TENANT_ID: 'fixture', PP_API_KEY: 'fixture' },
  });
  assert.ifError(child.error);
  return { code: child.status, output: stripVTControlCharacters(child.stdout + child.stderr) };
}

const expected = ['DENIED', 'REQUIRES_APPROVAL', 'REQUIRES_APPROVAL', 'invalid'];

test('matching decisions and a rejected malformed receipt pass', () => {
  const { code, output } = run(expected, '--all');
  assert.equal(code, 0, output);
  assert.match(output, /All scenarios completed as expected/);
});

test('the summary reports a changed decision and exits nonzero', () => {
  const { code, output } = run(['DENIED', 'DENIED', ...expected.slice(2)], '--all');
  assert.equal(code, 1);
  assert.match(output, /✗ Writing to Production: DENIED/);
  assert.doesNotMatch(output, /All scenarios completed as expected/);
});

test('a single unexpected approval fails', () => {
  const { code, output } = run(['APPROVED'], '--scenario', 'spend');
  assert.equal(code, 1, output);
});

test('an authentication error is not an invalid receipt', () => {
  const { code, output } = run([...expected.slice(0,3), 'unauthorized'], '--all');
  assert.equal(code, 1);
  assert.doesNotMatch(output, /All scenarios completed as expected/);
});

test('a normal response to the invalid scenario is included in the summary', () => {
  const { code, output } = run([...expected.slice(0,3), 'DENIED'], '--all');
  assert.equal(code, 1);
  assert.match(output, /✗ Fail-Closed Behavior: DENIED/);
});
