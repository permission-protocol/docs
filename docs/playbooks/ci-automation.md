# Playbook C — Trace a release to its approval

Start with one release. Can you show which revision was approved and which package reached production?

## Set up an approval check

- For a pull request on your own repository, follow the [GitHub App guide](../../README.md#get-a-signed-approval-on-your-own-github-repository). Confirm that GitHub actually blocks a change awaiting approval on the target branch.
- For GitHub Actions, follow the [Deploy Gate installation guide](https://github.com/permission-protocol/deploy-gate/blob/main/INSTALL.md). Make the deployment depend on a successful gate for the intended revision and environment. Check that other publication paths cannot bypass it.

Keep existing protections in place during setup. In a non-production exercise, confirm that a missing approval stops the job before publication and that pushing a new commit requires a fresh check. A manually entered receipt ID and an `APPROVED` response alone cannot authorize a deployment.

## Verify a historical decision

Use the [approval comment on Deploy Gate #74](https://github.com/permission-protocol/deploy-gate/pull/74#issuecomment-6992324471) to establish the expected receipt ID. Open the [receipt](https://app.permissionprotocol.com/r/rcpt_dg_447cb56e-aae9-4a0f-b2dd-e4511ed817b3) and select **Verify in this browser**, or run this read-only example in a fresh directory with curl, Node.js 20 and npm.

```bash
(
  set -eu
  id=rcpt_dg_447cb56e-aae9-4a0f-b2dd-e4511ed817b3
  curl -fsS "https://app.permissionprotocol.com/r/$id.json" -o approval.json
  curl -fsS https://app.permissionprotocol.com/.well-known/permission-protocol/keys.json -o keys.json
  npx @permission-protocol/verify@0.5.0 approval.json --keys keys.json --receipt "$id"
)
```

The verifier trusts the supplied key file. Check its fingerprint against an independently trusted record. Compare the issuer-signed decision, recorded decider, action, repository, ref and environment with the expected policy. The offline check cannot establish current revocation status. This example expired on November 20, 2026. It cannot authorize another release.

| Evidence from [PR #74](https://github.com/permission-protocol/deploy-gate/pull/74) | Commit |
| --- | --- |
| Signed head of `refs/pull/74/head` in `permission-protocol/deploy-gate` | `a39ad6c2cce0d1eccce3ccd0d0170f73c2978e52` |
| Merge commit reported by GitHub | `565664859201f157602c8a03278d2cccb111d516` |

The two commits differ. If policy requires approval of the exact built commit, stop until you have that approval. This receipt also records incomplete changed-file analysis. An empty path list here cannot establish which files changed.

## Identify the exact GitHub Actions attempt

[Deploy Gate run 44779862446](https://github.com/permission-protocol/deploy-gate/actions/runs/44779862446) checked that same PR head three times. Attempts 1 and 2 failed. Attempt 3 succeeded. The run ID and commit alone cannot distinguish those outcomes.

Read the three historical attempts with Bash, curl and jq. This only retrieves public metadata.

```bash
(
  set -euo pipefail
  run=https://api.github.com/repos/permission-protocol/deploy-gate/actions/runs/44779862446
  for attempt in 1 2 3; do
    curl -fsS "$run/attempts/$attempt" |
      jq -er '[.id, .run_attempt, .head_sha, .conclusion] | @tsv'
  done
)
```

For your own release, record the repository, run ID and attempt number alongside the approval. Open that attempt’s job logs to check which revision the job actually checked out. A workflow can select a different ref or download a previously built artifact. If a newer run replaces a pending one, keep both run IDs and check which one received approval. A successful check on this example PR does not establish a production deployment.

## Follow the package back to its source

1. Record the environment, deployment run and SHA-256 of the package that actually ran. A mutable download URL or tag may already point to a newer package.
2. Verify the [build attestation](https://docs.github.com/en/actions/concepts/security/artifact-attestations) against that digest and the expected builder and workflow. Extract the source repository and revision from the verified provenance.
3. Compare that revision with the signed approval. If your policy allows a merged or squashed result, retain the evidence linking the approved change to the built tree. Flag missing evidence as unresolved.

Keep the receipt ID, build evidence and deployment record together. A signed approval alone leaves package identity and execution unproven.

## Scheduled jobs

For each scheduled operation, identify the exact input and time window covered by the decision. Check expiry, revocation and prior use through the live authorization mechanism before acting. If an earlier attempt has an unknown outcome, reconcile its execution record before retrying. Avoid running an operation locally a second time if a hosted adapter already executed it.
