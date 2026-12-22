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
      - uses: semestry/git-flow-action@b9edae3d1672982cca2b600b7eff0e09cebb00e8 # v2.0.0
```

### Reference a release by its commit SHA

From v2 on there is no floating major-version tag (`@v2`): reference a release by the full commit SHA of its tag,
with the version in a comment, as in the workflow above. The workflow then only runs code you have checked, and nothing
changes until you update it. [GitHub recommends this](https://docs.github.com/en/actions/reference/security/secure-use#using-third-party-actions)
for every third-party action. `@v2.0.0` also works, but a tag can be moved, by mistake or by an attacker; a SHA can't.

To look up the commit of a release:

```shell
git ls-remote --tags https://github.com/semestry/git-flow-action 'v2.0.0^{}'
```

To get new releases, let Dependabot propose the updates.
It recognises the version comment and updates both the SHA and the comment.

`.github/dependabot.yml`:
```yaml
version: 2
updates:
  - package-ecosystem: github-actions
    directory: /
    schedule:
      interval: weekly
```

## Migrating from v1 to v2

v2 changes how the action reports a problem: instead of **commenting** on the pull request, it **fails the check**.
A comment can't stop a pull request from being merged; a failed required check can.

| | v1 | v2 |
|---|---|---|
| Pull request breaks a branch rule | Comment on the pull request | The check fails, with the reason as an error annotation |
| Head branch has no known prefix | Comment on the pull request | The check passes, with a warning annotation |
| When it reports | When the pull request is opened or its base branch changes | On every run |
| Token and permissions | `GITHUB_TOKEN` with `pull-requests: write` | None |
| Recommended event | `pull_request_target` | `pull_request` |

The branch rules and the configuration options are the same.

### 1. Update the workflow

```diff
 on:
-  pull_request_target:
-    types: [opened, edited]
+  pull_request:
+    # 'edited' re-runs the check when the base branch of the pull request changes.
+    types: [opened, edited, reopened, synchronize]
+
+permissions: {}

 jobs:

   check-branches:
     name: Check base branch and branch name
     runs-on: ubuntu-latest
-    permissions:
-      pull-requests: write
     steps:
-      - uses: semestry/git-flow-action@v1
-        env:
-          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
+      - uses: semestry/git-flow-action@b9edae3d1672982cca2b600b7eff0e09cebb00e8 # v2.0.0
```

- **`pull_request` instead of `pull_request_target`.** The action no longer writes to the pull request, so it doesn't need
  the write access `pull_request_target` gives, and that event is risky to use. v2 still runs under `pull_request_target`,
  but there is no reason to.
- **`reopened` and `synchronize`.** A required check has to report on every new commit, otherwise a pull request
  waits for it forever or merges with the result of an older commit.
- **No token and no permissions.** A `GITHUB_TOKEN` that is still passed is ignored.
- **A commit SHA instead of `@v1`.** There is no `@v2` tag; see [Reference a release by its commit SHA](#reference-a-release-by-its-commit-sha).
  If Dependabot opens a pull request that only bumps the action to v2, update the rest of the workflow as above before merging it.

Keep `with:` options as they are.

### 2. Make the check required

Without this step v2 still reports failures, but nothing stops a pull request from being merged.
In the repository's branch protection rule or ruleset for your main and development branches, add **Check base branch and branch name**
(the job's `name`) as a required status check. The check has to have run once before GitHub offers it in the list.

### 3. Check it

Open a pull request from a `feature/...` branch to your main branch: the check fails with
`Pull requests for feature branches should target a development branch, a version-test branch or another feature branch.`
and the pull request can't be merged. Point it to a development branch and the check passes.

Comments posted by v1 stay on existing pull requests; v2 doesn't remove them.

### Staying on v1

The `v1` tag still points to the latest v1 release (v1.5.1), so `@v1` workflows keep working without changes. v1 gets no new features.

## Configuration options

You can override configuration options in the workflow file. For example:

```yaml
      - uses: semestry/git-flow-action@b9edae3d1672982cca2b600b7eff0e09cebb00e8 # v2.0.0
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
creating the GitHub release and updating the commit SHA in this README.

### Versions and tags

Every release gets an immutable, annotated tag `vX.Y.Z` (for example `v2.0.0`). Workflows reference a release by the
commit SHA of that tag. There is no floating major-version tag from v2 on: don't create `v2`, `v3` and so on.

The `v1` tag is the exception. It is a floating tag that v1 workflows use, and it points to the latest v1 release.
It only moves when a v1 fix is released; see [Fixing v1](#fixing-v1).

Pick the version bump according to [Semantic Versioning](https://semver.org/):

- **Patch** (`2.0.0` → `2.0.1`): bug fixes and dependency updates that don't change behaviour.
- **Minor** (`2.0.0` → `2.1.0`): new options or features that are backwards compatible.
- **Major** (`2.0.0` → `3.0.0`): anything that can break an existing workflow, such as removed or renamed inputs,
  changed defaults, a new required permission or a newer Node runtime in `action.yml`.
  Add a migration section to this README, like [Migrating from v1 to v2](#migrating-from-v1-to-v2).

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
npm run release -- 2.1.0
```

### 3. Create the GitHub release

```shell
gh release create vX.Y.Z --verify-tag --generate-notes --title vX.Y.Z
```

Review the generated notes on GitHub and edit them if needed. For a major release, describe what breaks and how to migrate.

### 4. Update the commit SHA in this README

Look up the commit of the new release and replace the SHA and the version comment in the examples, in a pull request:

```shell
git ls-remote --tags origin 'vX.Y.Z^{}'
```

### Fixing v1

To ship a fix for `v1`, create a `release/v1` branch from `v1.5.1` (or the latest `v1.x.y` tag), merge the fix into it,
and run `npm run release -- patch` on that branch. When you create the GitHub release, add `--latest=false` so the latest
v2 release stays marked as the latest. Then move the `v1` tag to the new release, for example `v1.5.2`:

```shell
git tag -fa v1 -m "Update v1 tag to v1.5.2" v1.5.2^{commit}
git push origin v1 --force
git ls-remote --tags origin v1 v1.5.2   # the two ^{} lines must be identical
```

- `-f` replaces the existing local tag and `--force` replaces it on GitHub. Only ever force-push `v1`;
  never move a `vX.Y.Z` tag after it has been pushed.
- `v1.5.2^{commit}` makes the new tag point to the release commit itself rather than to the `v1.5.2` tag object.
- Other clones still have the old `v1` and won't update it with a plain `git fetch`. Run `git fetch --tags --force` there.

### When a release is broken

Workflows that reference a commit SHA don't pick up a release on their own, so a broken release only reaches the
workflows that were updated to it. Release a fixed patch version, and mark the broken release on GitHub by editing its notes.
Don't delete or reuse the broken `vX.Y.Z` tag: workflows refer to its commit.
