# Git Flow Action
The Git Flow Action is a GitHub Action that assists with the Git Flow branching model.
It checks the head and base branch of a pull request, and fails the check when they don't match these rules:

| Head branch    | Allowed base branches                                                                     |
|----------------|-------------------------------------------------------------------------------------------|
| `feature/...`  | A development branch, a Semestry testing branch (`X.Y-test`) or another `feature/` branch |
| `hotfix/...`   | A development branch or a main branch                                                     |
| `fix/...`      | A Semestry testing branch (`X.Y-test`)                                                    |
| `staging/...`  | A Semestry staging branch (`X.Y-staging`)                                                 |

When the head branch has none of these prefixes, the check passes with a warning. Branches created by bots,
such as `dependabot/...`, are therefore not blocked.

Make the check a required status check in your branch protection rules or ruleset to block merging pull requests that
break the rules. The reason for a failure is shown as an annotation on the check.

## Usage

Create the following workflow file in your repository. The action needs no token and no permissions.

`.github/workflows/check-pr.yml`:
```yaml
name: Check PR

on:
  pull_request:
    # 'edited' re-runs the check when the base branch of the pull request changes.
    types: [opened, edited, reopened, synchronize]

permissions: {}

jobs:

  check-branches:
    name: Check base branch and branch name
    runs-on: ubuntu-latest
    steps:
      - uses: semestry/git-flow-action@v2
```

## Configuration options

You can override configuration options in the workflow file. For example:

```yaml
      - uses: semestry/git-flow-action@v2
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

