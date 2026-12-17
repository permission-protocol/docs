# Permission Protocol Reference Demo

Demonstrates authority boundaries for AI agents using the Permission Protocol SDK.

## What This Demo Shows

| Scenario | Tool | Expected Outcome |
|----------|------|------------------|
| Spending Money | `billing.charge` | **DENIED** - AI cannot spend without authorization |
| Writing to Prod | `db.write` | **REQUIRES_APPROVAL** - Human must approve |
| Messaging Customers | `messaging.send` | **REQUIRES_APPROVAL** (Founder Veto) |
| Fail-Closed | `test.invalid` | **Throws exception** - No receipt = No deploy |

The SDK has exactly 3 status states: `APPROVED`, `REQUIRES_APPROVAL`, `DENIED`. The fail-closed scenario demonstrates what happens when authorization cannot be verified - it throws an exception and blocks execution. This is intentional.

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

```bash
# Run all scenarios
pnpm demo:all

# Run specific scenario
pnpm demo:run --scenario spend
pnpm demo:run --scenario prod
pnpm demo:run --scenario message
pnpm demo:run --scenario invalid-receipt
```

## Example Output

```
  ╔═══════════════════════════════════════════════════════════╗
  ║       Permission Protocol - Reference Demo                ║
  ║       Authority Boundaries for AI Agents                  ║
  ╚═══════════════════════════════════════════════════════════╝

┌───────────────────────────────────────────────────────────────┐
│ SCENARIO: Spending Money                                      │
├───────────────────────────────────────────────────────────────┤
│ Tool:        billing.charge                                   │
│ Operation:   charge_customer                                  │
│ Decision:    DENIED                                           │
│ Receipt ID:  rec_abc123...                                    │
│ Reason(s):   POLICY_DENIED                                    │
├───────────────────────────────────────────────────────────────┤
│ ✗ Action blocked by Permission Protocol                       │
└───────────────────────────────────────────────────────────────┘
```

## Key Concepts

### The SDK Does NOT Execute Tools

The Permission Protocol SDK only:
- Requests authorization from hosted Permission Protocol
- Returns decisions and receipts
- Fails closed on errors

The SDK does NOT:
- Make policy decisions
- Execute tools
- Store receipts
- Implement policy logic

### Fail-Closed Behavior

When the Permission Protocol is unreachable or returns an error, the SDK throws an exception. **No receipt = No execution.** This is intentional.

### Three-State Decisions

The SDK maps all responses to three states:

| SDK Status | Meaning |
|------------|---------|
| `APPROVED` | Action authorized, proceed |
| `REQUIRES_APPROVAL` | Human approval needed |
| `DENIED` | Action blocked |

### Receipts Are Immutable

Every decision produces a `PermissionReceipt` - an immutable artifact that can be:
- Verified in CI pipelines
- Exported for audit
- Used as proof of authorization

## CI Integration

See `.github/workflows/demo-receipt-gate.yml` for an example of blocking deploys without valid receipts.

## Learn More

- [Permission Protocol Documentation](https://github.com/permission-protocol/docs)
- [Pinned SDK package](https://www.npmjs.com/package/@permission-protocol/sdk/v/0.1.0-alpha.2)
