# Git Flow Action
The Git Flow Action is a GitHub Action that assists with the Git Flow branching model.
It's feature are:

- **Comment when a pull request has a head branch name that doesn't have the feature branch or hotfix branch prefix**

- **Comment when a feature pull request doesn't target a development branch or another feature branch**<br>
  Because pull requests for feature branches should never target a main branch.
  
- **Comment when a hotfix pull request doesn't target a development branch or main branch**<br>
  Because pull requests for hotfix branches should never target other branches than these.

## Usage

The action posts its comments with the workflow's built-in `GITHUB_TOKEN`, so no personal access token is needed.
Grant the job only the `pull-requests: write` permission, as in the workflow below.
Create the following workflow file in your repository.

`.github/workflows/check-pr.yml`:
```yaml
name: Check PR

on:
  # WARNING: Make sure to never check out, build or run untrusted code with the 'pull_request_target' event.
  # See: https://docs.github.com/en/actions/learn-github-actions/events-that-trigger-workflows#pull_request_target
  pull_request_target:
    types: [opened, edited]

jobs:

  check-branches:
    name: Check base branch and branch name
    runs-on: ubuntu-latest
    permissions:
      pull-requests: write
    steps:
      - uses: semestry/git-flow-action@v1
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
```

## Configuration options

You can override configuration options using in the workflow file. For example:

```yaml
      - uses: semestry/git-flow-action@v1
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
        with:
          feature_branch_prefix: 'feat/'
```

| Option                            | Description                                                                               |
|-----------------------------------|-------------------------------------------------------------------------------------------|
| `main_branch_pattern`             | Regex for matching main branches. Default: `^(main&#124;master)$`                         |
| `development_branch_pattern`      | Regex for matching development branches. Default: `^(dev&#124;develop&#124;development)$` |
| `semestry_staging_branch_pattern` | Regex for matching development branches. Default: `^(X.Y-staging&#124;X.Y.Z-staging)$`    |
| `semestry_testing_branch_pattern` | Regex for matching development branches. Default: `^(X.Y-test&#124;X.Y.Z-test)$`          |
| `feature_branch_prefix`           | Feature branch prefix. Default: `feature/`                                                |
| `hotfix_branch_prefix`            | Hotfix branch prefix. Default: `hotfix/`                                                  |
| `fix_branch_prefix`               | Fix branch prefix. Default `fix/`                                                         |
| `staging_branch_prefix`           | Staging branch prefix. Default `staging/`                                                 |

## Development

The action runs from a single bundled file, `dist/index.js`, built with [`@vercel/ncc`](https://github.com/vercel/ncc). `node_modules` is not committed.
After changing `index.js` or any dependency, rebuild and commit `dist/`:

```shell
npm ci
npm run build
```

CI fails when the committed `dist/` differs from a fresh build. Dependabot pull requests therefore need a rebuild before they can be merged:
check out the branch, run the commands above, and push the updated `dist/`.

