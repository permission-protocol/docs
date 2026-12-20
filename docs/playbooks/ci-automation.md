# Playbook C — Trace a release to its approval

Start with one release. Can you show which revision was approved and which package reached production?

## Set up an approval check

- For a pull request on your own repository, follow the [GitHub App guide](../../README.md#get-a-signed-approval-on-your-own-github-repository). Confirm that GitHub actually blocks a change awaiting approval on the target branch.
- For GitHub Actions, follow the [Deploy Gate installation guide](https://github.com/permission-protocol/deploy-gate/blob/main/INSTALL.md). Make the deployment depend on a successful gate for the intended revision and environment. Check that other publication paths cannot bypass it.

Keep existing protections in place during setup. In a non-production exercise, confirm that a missing approval stops the job before publication and that pushing a new commit requires a fresh check. A manually entered receipt ID and an `APPROVED` response alone cannot authorize a deployment.

## Check a private GitHub approval offline

For a GitHub App PR approval, start from the receipt linked on the PR. Record its ID and the expected reviewers. From GitHub, copy the repository (`owner/name`), PR number, target branch at review time and **full PR head SHA**. Use the commit you reviewed, even if the branch has since moved. To check coverage of the current head, use the current SHA.

1. In the original workspace, open **Receipts** and search for the full receipt ID. Check that only the intended decision matches. **Export → Evidence package (ZIP)** includes matches across all pages. Keep both the archive and the report private. The report can include the entire request.
2. Separately, open **Connections → Advanced → Receipt verification** in the authenticated workspace. Copy the current key ID and fingerprint if that key signed the receipt. For a rotated key, use a separately trusted historical record. Stop if the only fingerprint available comes from the ZIP.
3. Extract the ZIP in a private directory. Review `verify.mjs` before running it. With Node.js 18+ and jq installed, disconnect from the network. In Bash, replace all seven sample values below. Use a positive PR number without `#` and the exact branch name without `refs/heads/`. Keep the fingerprint’s `sha256:` prefix.

```bash
(
  set -euo pipefail
  key_id='KEY_ID'
  fingerprint='sha256:FINGERPRINT'
  receipt='RECEIPT_ID'
  repo='OWNER/REPOSITORY'
  head='FULL_PR_HEAD_SHA'
  pr='123'
  target='main'

  node verify.mjs evidence.json --trust "$key_id=$fingerprint" |
    jq -e --arg id "$receipt" --arg repo "$repo" --arg head "$head" --arg pr "$pr" --arg target "$target" '
      .results | select(length == 1) | .[0]
      | select(.verified == true and .receiptId == $id and .decision == "APPROVED")
      | (.signedRequest | fromjson) as $request
      | $request.policy.authorizationBinding as $policy
      | select(($pr | test("^[1-9][0-9]*$")) and ($head | test("^[a-fA-F0-9]{40}$")))
      | select($request.intent.name == "deploy_gate_approval"
          and $request.metadata.demo != true
          and $request.scope.repo == ($repo | ascii_downcase)
          and $request.scope.ref == ("refs/pull/" + $pr + "/head")
          and $request.scope.commitSha == ($head | ascii_downcase)
          and $policy.repository == $request.scope.repo
          and $policy.prNumber == ($pr | tonumber)
          and $policy.branch == $target)
      | {receiptId, decision, decider, deciderId, issuedAt, expiresAt,
         pr: $policy.prNumber, target: $policy.branch, head: $request.scope.commitSha,
         policyDecisions: ($request.policyAuthorization.recordedDecisions
           | if type == "array" then map({userId, displayName, at}) else null end),
         userVerifiedWebAuthn: (.deciderProof.method == "webauthn" and .deciderProof.userVerified == true)}'
)
```

Require a zero exit and one matching record. A single commit can appear on multiple PRs. This check requires both the signed PR ref and the policy binding for that PR and target branch. An older receipt missing that binding cannot answer this question. If the check fails, confirm the inputs and key before drawing conclusions about the signature.

Check the final signer (`decider`) in the authenticated workspace. A display name alone can be ambiguous. A true `userVerifiedWebAuthn` means the issuer recorded WebAuthn user verification for that signer. A false result can also mean the proof is absent.

For multiple required reviewers, compare `policyDecisions` with the reviewers required for this change. These entries are decisions recorded by Permission Protocol. The final signer’s proof does not provide an individual passkey proof for each entry. A null list means this report cannot establish who else approved. Keep the output private because it can include workspace user IDs.

The policy binding’s commit identifies where PP read the policy. It does not establish the exact PR base SHA or the complete set of protected paths. This historical check also cannot establish current authorization or deployment.

## The PR changed after approval

A reviewer signed commit A. A teammate pushed commit B to the same PR. The signature for A can still verify. It tells you nothing about whether B was approved.

Before going offline, use an authenticated GitHub CLI and jq to read the **open PR** from its base repository. Replace the repository and PR number. This prints only the four GitHub inputs for the [offline check](#check-a-private-github-approval-offline).

```bash
(
  set -euo pipefail
  gh api repos/OWNER/REPOSITORY/pulls/123 |
    jq -e 'select(.state == "open")
      | {repo: .base.repo.full_name, pr: .number, target: .base.ref, head: .head.sha}
      | select(.repo and .pr and .target and (.head | test("^[0-9a-f]{40}$")))'
)
```

If the command fails or returns no record, stop and check the PR and your access. Compare the result with the signed record. A fork’s head repository, the base branch tip and GitHub’s test merge commit are different inputs. Recheck GitHub if another push or retarget happens during review.

- **Different head or target** — Open the current check from the PR. Review the new diff and get any approvals required for that revision. Retrying a status update for A cannot approve B.
- **A protected file disappeared from the diff** — The check can still require approval because an earlier commit on this PR triggered a hold. Review the current request and its explanation before signing.
- **Same head and target** — Check the remaining required reviews and live branch rules. The matching receipt alone cannot establish merge eligibility, the exact base commit or which artifact was deployed.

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

## Which commit did the GitHub reviewer see?

A reviewer approves commit A, then a teammate pushes B. Before archiving the release, compare the [GitHub PR reviews](https://docs.github.com/en/rest/pulls/reviews#list-reviews-for-a-pull-request) with the full PR head SHA you recorded for the release. Run this in Bash with GitHub CLI and jq after replacing the three sample values. Keep the output private.

```bash
(
  set -euo pipefail
  repo='OWNER/REPOSITORY'
  pr='123'
  head='FULL_PR_HEAD_SHA'
  [[ $head =~ ^[0-9a-fA-F]{40}$ ]] || exit 1
  gh api --paginate "repos/$repo/pulls/$pr/reviews?per_page=100" |
    jq -se --arg repo "$repo" --arg pr "$pr" --arg head "$head" '
      if length == 0 or any(.[]; type != "array") then error("Incomplete review export") else
        {repository: $repo, pr: $pr, expected_head: $head, observed_at: (now | todateiso8601),
         reviews: [.[][] | {id, reviewer: .user.login, reviewer_id: .user.id,
           state, submitted_at, commit_id, html_url,
           matches_head: (if .commit_id then .commit_id == ($head | ascii_downcase) else null end)}]}
      end'
)
```

Keep every review state, including dismissals and requests for changes. A matching commit identifies the revision associated with that review. Check reviewer eligibility, later decisions and branch rules separately. A missing commit is unresolved. An empty list records no reviews, and a failed command leaves the history unknown. Discard partial output if the command fails.

Archive the result alongside the signed receipt and deployment record. The observation time records when you ran the export. GitHub’s PR review data can change, and the receipt does not sign this export. A PR review alone cannot establish who approved a deployment job.

## Who approved the deployment after a rerun?

Suppose attempt 1 failed and attempt 2 deployed to staging. Both attempts have the same run ID. An approved staging review in GitHub’s [workflow run history](https://docs.github.com/en/rest/actions/workflow-runs#get-the-review-history-for-a-workflow-run) cannot tell you which attempt it covered.

Start from the [deployment history](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/view-deployment-history). Open the deployment logs and record the repository, environment, run ID and attempt number. With GitHub CLI authenticated for read access, replace the two sample values and run this in Bash with jq. Keep the reviewer details private.

```bash
(
  set -euo pipefail
  repo='OWNER/REPOSITORY'
  run_id='123456789'
  gh api --method GET "repos/$repo/actions/runs/$run_id/approvals" |
    jq -e --arg repo "$repo" --arg run "$run_id" '
      if type != "array" then error("Expected GitHub review history") else
        {repository: $repo, run_id: $run,
         reviews: map({state, reviewer: .user.login,
                       environments: [.environments[].name]})}
      end'
)
```

- **No reviews returned** — An empty list means this query found no review. A failed request leaves the history unknown. Neither establishes permission to deploy.
- **One or more reviews** — Keep every state, including pending and rejected entries. A missing environment name appears as `null`. The environment’s update time is not the review time. Do not assign the last entry to the latest attempt.
- **Several attempts** — Compare the [individual attempts](https://docs.github.com/en/rest/actions/workflow-runs#get-a-workflow-run-attempt) with the decision record. Look for the same repository, run ID, attempt, environment and intended target or package digest recorded together at review time. If the evidence only identifies the run, report the attempt as unresolved.

A [partial rerun](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/re-run-workflows-and-jobs) can reuse outputs from an earlier attempt. Record which attempt built the package and which deployed it. Retain the decision and deployment records before logs expire. A PR approval identifies a source change. An environment review concerns a deployment job. Check what actually ran separately.

## Follow the package back to its source

1. Record the environment, deployment run and SHA-256 of the package that actually ran. A mutable download URL or tag may already point to a newer package.
2. Verify the [build attestation](https://docs.github.com/en/actions/concepts/security/artifact-attestations) against that digest and the expected builder and workflow. Extract the source repository and revision from the verified provenance.
3. Compare that revision with the signed approval. If your policy allows a merged or squashed result, retain the evidence linking the approved change to the built tree. Flag missing evidence as unresolved.

Keep the receipt ID, build evidence and deployment record together. A signed approval alone leaves package identity and execution unproven.

## Scheduled jobs

For each scheduled operation, identify the exact input and time window covered by the decision. Check expiry, revocation and prior use through the live authorization mechanism before acting. If an earlier attempt has an unknown outcome, reconcile its execution record before retrying. Avoid running an operation locally a second time if a hosted adapter already executed it.
