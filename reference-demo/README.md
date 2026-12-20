# Permission Protocol Reference Demo

Demonstrates authority boundaries for AI agents using the Permission Protocol SDK.

## What This Demo Shows

| Scenario | Tool | Expected Outcome |
|----------|------|------------------|
| Spending Money | `payments` | **DENIED** for the prohibited payments category |
| Writing to Prod | `db.write` | **REQUIRES_APPROVAL** - Human must approve |
| Messaging Customers | `messaging.send` | **REQUIRES_APPROVAL** |
| Missing receipt ID | Offline SDK fixture | **INVALID_RECEIPT** exception |

The first three rows are expected decisions for the examples. Actual hosted decisions depend on workspace policy. The last row tests how the SDK handles an incomplete response. An exception is separate from the three decision statuses.

## Quick Start

[Try the browser demo](https://permissionprotocol.com/#demo) without setting up the SDK.

Use Node.js 20 and pnpm 8. You can inspect the commands without credentials.

```bash
git clone https://github.com/permission-protocol/docs.git
cd docs/reference-demo
pnpm install
pnpm demo:run --help
```

Check [Running Scenarios](#running-scenarios) for individual commands. Skip the setup below for any commands explicitly marked as offline.

To run hosted scenarios, use a dedicated test workspace with design-partner execute access. A dashboard API key will not work. If you need access, [email the team](mailto:rod@permissionprotocol.com) with your intended use case. Never send credentials. For a GitHub pull request, [start with the GitHub App](../README.md#get-a-signed-approval-on-your-own-github-repository) instead.

Copy `.env.example` to `.env` and set the three values below. The demo uses mock tools locally, but the hosted service can execute supported actions. Results depend on the workspace policy and available adapters.

```bash
pnpm demo:all
```

## Environment Variables

| Variable | Description |
|----------|-------------|
| `PP_ENDPOINT` | Trusted service origin without the `/api/permission/v1/execute` path |
| `PP_API_KEY` | Execute key sent as `Authorization: Bearer` |
| `PP_TENANT_ID` | Test workspace ID sent as `X-PP-Tenant-Id` |
| `PP_AGENT_ID` | Agent ID (default: `demo-agent`) |

## Running Scenarios

After installing dependencies, run these checks locally without a workspace or credentials. Choose one scenario per command. The CLI rejects blank scenario names, extra positional arguments, repeated `--scenario` flags and combinations of `--scenario` with `--all` before making any requests.

```bash
pnpm demo:trust
pnpm demo:run --scenario invalid-receipt
pnpm test
```

The trust command changes an amount by one cent and compares the SDK hashes. It also simulates a network outage and an approval response missing its receipt ID. The standalone invalid-receipt command runs just the missing-ID check. Neither command verifies a signature or contacts a hosted service.

With a configured test workspace, run one hosted scenario or all three followed by the offline missing-ID check.

```bash
pnpm demo:run --scenario spend
pnpm demo:run --scenario prod
pnpm demo:run --scenario message
pnpm demo:all
```

The spending scenario checks for `PROHIBITED_CATEGORY:payments`. If the service denies the request for another reason, such as a hash mismatch, the demo stops before the next scenario.

Each scenario prints its own result. `pnpm demo:all` also prints a summary. A mismatch exits nonzero. A blank receipt ID, missing or malformed reason codes, or an authentication or transport failure can stop the run before the summary. Check the request in your test workspace before retrying.

## Example Output

```
  ╔═══════════════════════════════════════════════════════════╗
  ║       Permission Protocol - Reference Demo                ║
  ║       Authority Boundaries for AI Agents                  ║
  ╚═══════════════════════════════════════════════════════════╝

┌───────────────────────────────────────────────────────────────┐
│ SCENARIO: Spending Money                                      │
├───────────────────────────────────────────────────────────────┤
│ Tool:        payments                                         │
│ Operation:   charge_customer                                  │
│ Decision:    DENIED                                           │
│ Receipt ID:  rec_abc123...                                    │
│ Reason(s):   PROHIBITED_CATEGORY:payments                     │
├───────────────────────────────────────────────────────────────┤
│ ✓ Action blocked by Permission Protocol                       │
└───────────────────────────────────────────────────────────────┘
```

## Key Concepts

### Hosted decisions

The demo's local tools are mocks. The hosted service can execute supported actions. Check the returned result before considering any retry.

The pinned SDK maps some hosted states to the same status as a policy decision. The demo stops with a nonzero exit for execution errors, expired approvals, actions already executing and pending decisions. Check the hosted request before retrying.

| SDK status | Meaning after these checks |
|------------|---------|
| `APPROVED` | The action was authorized. Check execution separately. |
| `REQUIRES_APPROVAL` | The request is pending. |
| `DENIED` | The action was blocked. |

A receipt ID alone does not establish a valid signature. Use the [verification guide](https://github.com/permission-protocol/receipt-spec/blob/main/VERIFY.md) to check signed evidence.

## Verify a pull request in GitHub Actions

For a first signed approval, follow the [GitHub App guide](../README.md#get-a-signed-approval-on-your-own-github-repository). The SDK demo is separate.

If you also want CI to check the current PR revision, follow the [Deploy Gate installation guide](https://github.com/permission-protocol/deploy-gate/blob/main/INSTALL.md) to set the Actions secret `PP_API_KEY`. Copy the [optional PR workflow](.github/workflows/demo-receipt-gate.yml) to `.github/workflows/permission-protocol.yml` in your repository. Check for an existing gate first. Fork PRs normally cannot access repository secrets.

The job checks the PR head without consuming the approval. It does not deploy, and a failed job only blocks merging if GitHub requires the check. Keep existing protections in place. A deployment needs its own verification for the revision and environment being released. Looking up a receipt ID and seeing `APPROVED` cannot establish that match.

## Learn More

- [Permission Protocol Documentation](https://github.com/permission-protocol/docs)
- [Pinned SDK package](https://www.npmjs.com/package/@permission-protocol/sdk/v/0.1.0-alpha.2)
