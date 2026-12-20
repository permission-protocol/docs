[![npm version](https://img.shields.io/npm/v/@permission-protocol/sdk)](https://www.npmjs.com/package/@permission-protocol/sdk)
[![Smoke Test](https://github.com/permission-protocol/docs/actions/workflows/smoke.yml/badge.svg)](https://github.com/permission-protocol/docs/actions/workflows/smoke.yml)

# Permission Protocol — Documentation

Technical specification, playbooks, and advanced examples for Permission Protocol.

> **No receipt = unauthorized autonomy.**

## Get a signed approval on your own GitHub repository

Choose a repository you administer where a test pull request can safely target the **default branch**. You’ll close it without merging. An organization owner may need to approve installation.

**Check both plans before setup.** For a private repository, GitHub requires Pro, Team or Enterprise Cloud to enforce the [required check through a ruleset](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/about-rulesets). A new Permission Protocol Free workspace includes one repository gate and one signer. If your policy requires two signatures, confirm that you have two eligible workspace signers before enabling the check. Keep the review policy intact.

**Choose the reviewer before creating the change.** When self-approval is disabled, the signer must be someone other than the PR opener and anyone who authored or committed a change on the PR. If you’re the only signer, ask a teammate to prepare and open the PR for you to review. Each signer needs their own workspace account and a passkey-capable device.

**Does the target branch use a merge queue?** Stop before importing the ruleset. GitHub creates a temporary merge group commit for queued changes. Permission Protocol reports `permission-protocol/approval` on the pull request head only. Requiring that check on the queued branch can leave the entire queue waiting, even if your test PR never enters it. Keep the queue and existing checks in place. For this walkthrough, choose a repository whose default branch does not use a merge queue.

**Before opening the PR**, arrange any reviews GitHub requires, including code owner reviews. Check what runs when a pull request opens or its checks pass. Normal CI can run, and signing can trigger a workflow retry. Keep auto-merge off and the PR out of the merge queue. If a bot could merge the test change or a workflow could deploy it, use another repository.

Want to see the result before granting access? Open [a public approval for Deploy Gate #74](https://app.permissionprotocol.com/r/rcpt_dg_447cb56e-aae9-4a0f-b2dd-e4511ed817b3) and select **Verify in this browser**. Look for **Signature verified in this browser** and compare the commit with [the pull request](https://github.com/permission-protocol/deploy-gate/pull/74). No account or installation is required. This historical approval has expired, but its signature can still be verified.

1. [Sign in and install the GitHub App](https://app.permissionprotocol.com/signup?next=github_app_install&src=quickstart). A Permission Protocol workspace **Owner or Signer** must connect GitHub. If the setup screen says “owner or admin,” **admin** means the Signer role in Permission Protocol. GitHub repository permissions are separate. If you’re an Observer, ask one of them to connect the repository for you.

   For a new installation, select the workspace and repository. If GitHub already has the App installed, follow the message you see.

   - **This GitHub installation belongs to another workspace** — Ask its owner for an invitation. If you don’t know the owner, **Ask the owners to invite me** shares your GitHub handle and account email with the workspace owners. Wait for an invitation before continuing.
   - **An organization admin must connect this installation** — The workspace has no owner yet. Ask a GitHub organization admin to connect the installation and then invite you.
   - **On the workspace chooser**, select **Manage repository selection in GitHub** if shown. Save your selection in GitHub, then return and select **Refresh repository selection**.
   - **Already in Protection?** If the repository is missing, select **Add repository** → **Choose repositories on GitHub**. Keep the dialog open, save your selection in GitHub, then return to the Protection tab. If the repository hasn’t appeared, select **Check now**. If GitHub access is managed by someone else, ask the installation owner to add the repository.

2. In [Protection](https://app.permissionprotocol.com/c/protection), find your repository. If you see **Choose which repository to protect**, select **Connect this repository** next to it.

   **GitHub access alone doesn’t activate a gate.** If you see **Plan limit reached** or lost GitHub access, ask the workspace owner to resolve it before continuing. Removing an existing repository stops its gate.

   Open **Setup and evidence** and download the ruleset. Import it in GitHub’s repository rules. **An active ruleset can block other pull requests.** Review the target branch and bypass list with your team before enabling it. Require `permission-protocol/approval` from the Permission Protocol GitHub App. Keep the imported App source even if GitHub’s selector doesn’t yet list the check. Return to Protection and choose **Check GitHub now**.
3. Choose **Use a test pull request instead** if shown, then **Check a safe test change** (or **Recheck proposed change** if you’re returning). Confirm the preview says **approval required**. If **Published policy also requires** appears, check that the named reviewers are available. Then expand **Create the test PR manually**.

   **Hand off to the PR author.** If self-approval is disabled, keep each intended signer out of all commits and have a teammate open the PR. A signer who opens the PR, authors a commit or commits someone else’s change cannot approve it.

   **No safe test change available?** The preview checks one proposed file addition. If the published policy doesn’t require approval for it, ask the repository owner to choose a harmless test change that requires approval on the default branch. Have the PR author open a ready-for-review test PR with that change. Continue at step 4 with that PR, or choose another eligible repository. Leave the policy in place.

   If the test PR is still open, check that the intended signers are eligible before continuing. Otherwise, have the PR author select **Prepare test change on GitHub** to create the suggested file. If it already exists on the default branch, open it in GitHub and check its contents. For a previous onboarding file, keep the existing text and append a new line such as `Repeat approval check 2.` Use an unused number so GitHub has a change to review. If you don’t recognize the file, stop and ask its owner.

   Have the PR author commit to a **new branch** and open a ready-for-review PR from it into the **default branch** shown in the preview. For example, if the preview says `trunk`, use `check-approval` as the head and `trunk` as the base.

   In **Files changed**, confirm that only the intended onboarding change appears. Changing the base changes what you test. With the starter policy, the same onboarding file can clear automatically on a non-default branch. If you need a different target, first check its published policy and GitHub required checks with the repository owner.
4. **Capture the block before anyone signs.** Wait for the Permission Protocol comment. Confirm GitHub requires `permission-protocol/approval` on the target branch and shows it as pending on the current commit. If it’s optional, missing or already green, stop and review the ruleset, branch and policy.

   In Protection, choose **Refresh PR list**, select the PR and choose **Check live protection**. Wait for PP to report that GitHub is blocking the PR. Look for a fresh **Blocked** entry with the current short commit SHA and target branch. If GitHub is still calculating mergeability, wait and check again. A pending check alone won’t capture the block.

5. In the Permission Protocol comment, choose **Review & sign** or **Authorize this change**. Match the repository and commit to step 4. Confirm the PR still targets the branch you checked. Check **Eligible signers** if shown on the live request. The repository, environment, action and policy can limit who qualifies. Have an eligible signer review the diff and sign with a passkey if they approve. Wait for any additional required signers. If the head or target branch changes, stop. Even with the same head SHA, a different target can change the diff and policy. Recheck the target’s rules, repeat step 4 and review the current diff and request before signing.

   **Did the request expire before all required signers approved?** Open the latest review link from the PR. If the PR is still open on the same commit and target branch, an eligible workspace Owner or Signer can choose **Request new approval** when offered. Reopening starts a fresh round with no votes. Repeat step 4 and collect all required signatures. If the commit changed, review the latest diff and use the request for that commit. If GitHub can’t confirm the current commit, wait and retry.

   **Re-approve** applies to a previously signed receipt that expired. It can issue a new authorization. Check the original scope and intended use before signing again.

   Choose **View & verify receipt**, then **Verify in this browser**. Compare the final signer, decision, repository and PR head SHA with what you reviewed. If the policy required multiple approvals, check **Recorded policy approvals** when available. The final signer’s passkey evidence covers only that signer.

   - If you see **Signature verified in this browser**, use **Download signed artifact** to keep a copy.
   - If you see **Signed request is private**, the public artifact contains only a digest of the request. The browser cannot independently verify it. Have an authorized workspace member use **Receipts → Export** → **Evidence package (ZIP)** and [check the full record offline](docs/playbooks/ci-automation.md#check-a-private-github-approval-offline). Keep the archive private.
   - If you see **Not verified in this browser**, stop and investigate the error before relying on the receipt.

6. On the same commit, confirm the required Permission Protocol App check now passes. Run **Check live protection** again **before the block is 24 hours old**. Look for **Protection verified for this PR and commit**. PP must observe GitHub blocking the PR before approval and allowing the merge afterward under the same rules.

   If GitHub still blocks merging, complete any required GitHub reviews and resolve outstanding checks before trying again. A Permission Protocol signature does not submit a GitHub approving review. If PP missed the initial block or it’s too old, a green check alone cannot prove the transition. Leave the rules in place and use a fresh PR to observe both stages.

Close the test pull request without merging. Closing it leaves the ruleset in place. Coordinate with the repository owner if the rule was temporary.

### Review a change your team plans to ship

Choose an open PR your team already wants reviewed, such as a change to a release workflow under `.github/workflows/`. In [Policies](https://app.permissionprotocol.com/c/policies), select the connected repository, choose **Test a PR**, enter the PR number or GitHub URL and select **Test PR**.

Compare **Tested head** and the target branch with GitHub. Read **Published policy on the PR base** to see which rule applies. If you expected a hold and the PR clears, check the target branch and path coverage with the repository owner. Repeat the preview after a new push.

The preview creates no approval or GitHub check. For a live hold, follow steps 4–6 on the real PR with an eligible teammate. Keep the verified receipt for that commit. Follow your usual merge and deployment reviews.

## Install the SDK

The [GitHub App setup above](#get-a-signed-approval-on-your-own-github-repository) needs no SDK or execute key. For the reference demo, use the pinned dependency in [reference-demo/package.json](reference-demo/package.json). Installing the latest npm package separately can give you a different client.

## Run the demo (10 minutes)

[Try the browser demo](https://permissionprotocol.com/#demo) without credentials. For a local CLI check, use Node.js 20 and pnpm 8.

```bash
git clone https://github.com/permission-protocol/docs.git
cd docs/reference-demo
pnpm install
pnpm demo:run --help
```

Check [Running Scenarios](reference-demo/README.md#running-scenarios) for the commands supported by your checkout. If that section lists offline checks, you can run those without credentials. Local SDK checks do not issue signed approvals.

The spending, production write and messaging examples send requests to a hosted service. Follow the [test workspace setup](reference-demo/README.md#quick-start) only if you have design-partner execute access.

## Read the standard

- Receipt Standard: [./docs/receipt-standard.md](./docs/receipt-standard.md)
- Playbooks: [./docs/playbooks/](./docs/playbooks/)
- [Trace a release to its approval](docs/playbooks/ci-automation.md) using a real PR head and merge commit.
- Receipt Challenge: [./docs/receipt-challenge.md](./docs/receipt-challenge.md)

## CI Receipt Gate

For GitHub Actions, follow the [Deploy Gate installation guide](https://github.com/permission-protocol/deploy-gate/blob/main/INSTALL.md). The [legacy receipt lookup example](./templates/github-actions/receipt-gate/) cannot establish that the current deployment was approved.

## Quick Links

- [Get a signed approval on your own repository](#get-a-signed-approval-on-your-own-github-repository) using the hosted GitHub App.
- [Inspect the separate GitHub Actions example](https://github.com/permission-protocol/pp-demo/blob/main/.github/workflows/deploy-gate.yml). Its workflow reads `PP_API_KEY` and `PP_REQUEST_CREATE_TOKEN`. The `protected-paths` pattern flags changes under `deploy/` and `.github/workflows/` for risk assessment. Even a README change can require a receipt. A failing job blocks merging only when GitHub requires the check.
- **GitHub Action:** [deploy-gate](https://github.com/permission-protocol/deploy-gate)
- **Python SDK:** [python-sdk](https://github.com/permission-protocol/python-sdk)
- **Website:** [permissionprotocol.com](https://permissionprotocol.com)

## Questions & Design Partner Requests

- Public questions or feedback:
  https://github.com/permission-protocol/docs/issues/new/choose

- Interested in becoming a design partner?
  [Email the team](mailto:rod@permissionprotocol.com) with the kind of change you want to review. Keep private repository names, credentials and customer data out of public issues.
