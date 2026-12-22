import * as core from "@actions/core";
import * as github from "@actions/github";

let config;

function run() {
    if (isTriggeredByPullRequestEvent()) {
        try {
            config = readConfig();
            checkTargetBranch();
        } catch (err) {
            console.error(err);
            core.setFailed(err instanceof Error ? err.message : String(err));
        }
    }
}

function readConfig() {
    return {
        featureBranchPrefix: core.getInput("feature_branch_prefix", { required: true }),
        hotfixBranchPrefix: core.getInput("hotfix_branch_prefix", { required: true }),
        fixBranchPrefix: core.getInput("fix_branch_prefix", { required: true }),
        stagingBranchPrefix: core.getInput("staging_branch_prefix", { required: true }),
        mainBranchPattern: readPattern("main_branch_pattern"),
        developmentBranchPattern: readPattern("development_branch_pattern"),
        semestryStagingBranchPattern: readPattern("semestry_staging_branch_pattern"),
        semestryTestingBranchPattern: readPattern("semestry_testing_branch_pattern"),
    };
}

function readPattern(name) {
    const pattern = core.getInput(name, { required: true });
    try {
        return new RegExp(pattern);
    } catch (err) {
        throw new Error(`Input '${name}' is not a valid regular expression: ${err.message}`);
    }
}

function isTriggeredByPullRequestEvent() {
    const eventName = github.context.eventName;

    if (eventName === "pull_request" || eventName === "pull_request_target") {
        return true;
    }

    core.setFailed("This action should only be used with 'pull_request' or 'pull_request_target' events.");
    return false;
}

function checkTargetBranch() {
    const base = getBaseBranch();
    const head = getHeadBranch();

    if (isFeatureBranch(head)) {
        if (isDevelopmentBranch(base)) {
            console.log("Head branch is a feature branch and targets a development branch.");
        } else if (isSemestryTestingBranch(base)) {
            console.log("Head branch is a feature branch and targets a Semestry version-test branch.");
        } else if (isFeatureBranch(base)) {
            console.log("Head branch is a feature branch and targets another feature branch.");
        } else {
            core.setFailed("Pull requests for feature branches should target a development branch, a version-test branch or another feature branch.");
        }
    } else if (isHotfixBranch(head)) {
        if (isDevelopmentBranch(base)) {
            console.log("Head branch is a hotfix branch and targets a development branch.");
        } else if (isMainBranch(base)) {
            console.log("Head branch is a hotfix branch and targets a main branch.");
        } else {
            core.setFailed("Pull requests for hotfix branches should target a development branch or a main branch.");
        }
    } else if (isFixBranch(head)) {
        if (isSemestryTestingBranch(base)) {
            console.log("Head branch is a fix branch and targets a Semestry version-test branch.");
        } else {
            core.setFailed("Pull requests for fix branches should target a version-test branch.");
        }
    } else if (isStagingBranch(head)) {
        if (isSemestryStagingBranch(base)) {
            console.log("Head branch is a staging branch and targets a Semestry version-staging branch.");
        } else {
            core.setFailed("Pull requests for staging branches should target a version-staging branch.");
        }
    } else {
        const prefixes = [config.featureBranchPrefix, config.hotfixBranchPrefix, config.fixBranchPrefix, config.stagingBranchPrefix]
            .map(prefix => `\`${prefix}\``);
        core.warning(`The head branch name doesn't have one of the ${prefixes.slice(0, -1).join(", ")} or ${prefixes.at(-1)} prefixes.`);
    }
}

function getBaseBranch() {
    return github.context.payload.pull_request.base.ref;
}

function getHeadBranch() {
    return github.context.payload.pull_request.head.ref;
}

function isFeatureBranch(branch) {
    return branch.startsWith(config.featureBranchPrefix);
}

function isHotfixBranch(branch) {
    return branch.startsWith(config.hotfixBranchPrefix);
}

function isFixBranch(branch) {
    return branch.startsWith(config.fixBranchPrefix);
}

function isStagingBranch(branch) {
    return branch.startsWith(config.stagingBranchPrefix);
}

function isMainBranch(branch) {
    return config.mainBranchPattern.test(branch);
}

function isDevelopmentBranch(branch) {
    return config.developmentBranchPattern.test(branch);
}

function isSemestryStagingBranch(branch) {
    return config.semestryStagingBranchPattern.test(branch);
}

function isSemestryTestingBranch(branch) {
    return config.semestryTestingBranchPattern.test(branch);
}

run();
