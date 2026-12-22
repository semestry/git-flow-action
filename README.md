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

### Pin the action to a commit SHA (recommended)

The examples in this README use the major-version tag `@v1` for readability. That tag moves with every release (see [Releasing](#releasing)),
so a workflow that uses it runs whatever code the tag points to at that moment, without review.
Pinning to the full commit SHA of a release makes sure the workflow only runs code you have checked,
and protects you if the tag is ever moved by mistake or by an attacker.
[GitHub recommends this](https://docs.github.com/en/actions/reference/security/secure-use#using-third-party-actions) for every third-party action.

Use the 40-character commit SHA and put the version in a comment:

```yaml
      - uses: semestry/git-flow-action@4e1b78992fe5ead713154c66c677484e929d06c1 # v1.4.0
```

To look up the commit of a release:

```shell
git ls-remote --tags https://github.com/semestry/git-flow-action 'v1.4.0^{}'
```

With a pinned SHA you no longer get new releases automatically. Let Dependabot propose the updates:
it recognises the version comment and updates both the SHA and the comment.

`.github/dependabot.yml`:
```yaml
version: 2
updates:
  - package-ecosystem: github-actions
    directory: /
    schedule:
      interval: weekly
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

## Releasing

Releases are cut from `master` with [release-it](https://github.com/release-it/release-it), followed by two manual steps:
creating the GitHub release and moving the floating major-version tag (`v1`, `v2`, …).

### Versions and tags

Every release gets an immutable, annotated tag `vX.Y.Z` (for example `v1.4.0`).

Workflows normally reference the action by its **major-version tag**, such as `semestry/git-flow-action@v1`.
That tag is not tied to one commit: it always points to the latest `vX.Y.Z` release with the same major version.
After each release it has to be moved ("repointed") by hand, otherwise users of `@v1` don't get the new release.

Pick the version bump according to [Semantic Versioning](https://semver.org/):

- **Patch** (`1.4.0` → `1.4.1`): bug fixes and dependency updates that don't change behaviour.
- **Minor** (`1.4.0` → `1.5.0`): new options or features that are backwards compatible.
- **Major** (`1.4.0` → `2.0.0`): anything that can break an existing workflow, such as removed or renamed inputs,
  changed defaults, a new required permission or a newer Node runtime in `action.yml`.

release-it is configured (`tagMatch` in `package.json`) to only look at `vX.Y.Z` tags, so the floating `v1` tag
doesn't confuse it when it determines the latest version.

### Prerequisites

- Push access to `semestry/git-flow-action`.
- Node.js 24 and a local `npm ci`.
- An authenticated [GitHub CLI](https://cli.github.com/) (`gh auth status`) for creating the GitHub release.

### 1. Prepare `master`

Make sure everything that should go into the release is merged and that CI is green on `master`.

```shell
git switch master
git pull --tags
npm ci
npm run build
git status   # must be clean: dist/ is up to date with the source
```

### 2. Bump the version, commit and tag

```shell
npm run release
```

release-it asks for the version increment and then:

1. bumps `version` in `package.json` and `package-lock.json`;
2. commits this as `Release X.Y.Z`;
3. creates the annotated tag `vX.Y.Z`;
4. pushes the commit and the tag to `origin`.

Nothing is published to npm (`npm.publish` is `false`).

To skip the prompt, pass the increment or the exact version, and use `--dry-run` to see what would happen first:

```shell
npm run release -- minor --dry-run
npm run release -- minor
npm run release -- 2.0.0
```

### 3. Create the GitHub release

```shell
gh release create vX.Y.Z --verify-tag --generate-notes --title vX.Y.Z
```

Review the generated notes on GitHub and edit them if needed. For a major release, describe what breaks and how to migrate.

### 4. Repoint the major-version tag

Move the major-version tag to the release you just made. For `v1.5.0`:

```shell
git tag -fa v1 -m "Update v1 tag to v1.5.0" v1.5.0^{commit}
git push origin v1 --force
```

- `-f` replaces the existing local tag and `--force` replaces it on GitHub. Only ever force-push a **major-version tag**;
  never move a `vX.Y.Z` tag after it has been pushed.
- `v1.5.0^{commit}` makes the new tag point to the release commit itself rather than to the `v1.5.0` tag object.

Verify that both tags now resolve to the same commit:

```shell
git ls-remote --tags origin v1 v1.5.0
```

Each tag appears twice; the `^{}` lines (the commit the tag points to) must be identical.

Other clones still have the old `v1` and won't update it with a plain `git fetch`. Run `git fetch --tags --force` there.

#### First release of a new major version

For `v2.0.0` there is no `v2` tag yet, so create it without forcing:

```shell
git tag -a v2 -m "Update v2 tag to v2.0.0" v2.0.0^{commit}
git push origin v2
```

Leave `v1` where it is, so existing `@v1` workflows keep working.
Update the `@v1` references in `README.md` to `@v2`.

#### Fixing an older major version

To ship a fix for `v1` after `v2` exists, create a `release/v1` branch from the latest `v1.x.y` tag, merge the fix into it,
and run `npm run release` on that branch. Then repoint `v1` as above, and **not** `v2`.
When you create the GitHub release, add `--latest=false` so the `v2` release stays marked as the latest.

### Rolling back a release

If a release turns out to be broken, point the major-version tag back to the previous good release:

```shell
git tag -fa v1 -m "Update v1 tag to v1.4.0" v1.4.0^{commit}
git push origin v1 --force
```

Then fix the problem and release a new patch version. Don't delete or reuse the broken `vX.Y.Z` tag.
