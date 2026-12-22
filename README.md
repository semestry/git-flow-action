# Git Flow Action
The Git Flow Action is a GitHub Action that assists with the Git Flow branching model.
It checks the head and base branch of a pull request, and comments on the pull request when they don't match these rules:

| Head branch    | Allowed base branches                                                                     |
|----------------|-------------------------------------------------------------------------------------------|
| `feature/...`  | A development branch, a Semestry testing branch (`X.Y-test`) or another `feature/` branch |
| `hotfix/...`   | A development branch or a main branch                                                     |
| `fix/...`      | A Semestry testing branch (`X.Y-test`)                                                    |
| `staging/...`  | A Semestry staging branch (`X.Y-staging`)                                                 |

It also comments when the head branch has none of these prefixes.

The action comments only when a pull request is opened or its base branch is changed.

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

You can override configuration options in the workflow file. For example:

```yaml
      - uses: semestry/git-flow-action@v1
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
        with:
          feature_branch_prefix: 'feat/'
```

| Option                            | Description                                                                                                         |
|-----------------------------------|---------------------------------------------------------------------------------------------------------------------|
| `main_branch_pattern`             | Regex for matching main branches. Default: `^(main&#124;master)$`                                                   |
| `development_branch_pattern`      | Regex for matching development branches. Default: `^(dev&#124;develop&#124;development)$`                           |
| `semestry_staging_branch_pattern` | Regex for matching Semestry staging branches. Default: `^([0-9]+(\.[0-9]+)+-staging&#124;development-staging)$`     |
| `semestry_testing_branch_pattern` | Regex for matching Semestry testing branches. Default: `^([0-9]+(\.[0-9]+)+-test&#124;development-test)$`           |
| `feature_branch_prefix`           | Feature branch prefix. Default: `feature/`                                                                          |
| `hotfix_branch_prefix`            | Hotfix branch prefix. Default: `hotfix/`                                                                            |
| `fix_branch_prefix`               | Fix branch prefix. Default: `fix/`                                                                                  |
| `staging_branch_prefix`           | Staging branch prefix. Default: `staging/`                                                                          |

## Development

The action runs from a single bundled file, `dist/index.js`, built with [`@vercel/ncc`](https://github.com/vercel/ncc). `node_modules` is not committed.
After changing `index.js` or any dependency, rebuild and commit `dist/`:

```shell
npm ci
npm run build
```

CI fails when the committed `dist/` differs from a fresh build. Dependabot pull requests therefore need a rebuild before they can be merged:
check out the branch, run the commands above, and push the updated `dist/`.

