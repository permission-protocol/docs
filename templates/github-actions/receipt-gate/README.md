# Legacy receipt lookup example

**Do not use this example to authorize a deployment.** The [local action](./action.yml) looks up a supplied receipt ID and compares the returned decision with an expected value. An `APPROVED` decision alone does not establish that the receipt covers the repository and commit you are deploying.

If the action cannot read the requested tool or operation from the receipt, it can issue a warning and continue. Treat that warning as an unresolved check.

## Choose a GitHub workflow

- To get a first signed approval on a real pull request, follow the [hosted GitHub App guide](../../../README.md#get-a-signed-approval-on-your-own-github-repository).
- To run a check in GitHub Actions, follow the [Deploy Gate installation guide](https://github.com/permission-protocol/deploy-gate/blob/main/INSTALL.md). Keep existing protections in place while you validate the replacement.

Before relying on enforcement, confirm that an unapproved protected change blocks the intended merge or deployment. For a merge, check the required status checks on the target branch. For a deployment, verify that the deployment job depends on the gate and cannot run when it fails.
