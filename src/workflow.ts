import { appendFileSync, readFileSync } from "node:fs";
import { EOL } from "node:os";

// These are the few parts of @actions/core and @actions/github used here.
// Those packages also bundle HTTP clients, which take up over a megabyte in dist/.
// https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-commands

export interface WorkflowContext {
	payload: Record<string, unknown>;
	repo: {
		owner: string;
		repo: string;
	};
}

export function debug(message: string) {
	issueCommand("debug", message);
}

export function getContext(): WorkflowContext {
	const [owner, repo] = getEnvironmentVariable("GITHUB_REPOSITORY").split("/");

	return {
		payload: JSON.parse(
			readFileSync(getEnvironmentVariable("GITHUB_EVENT_PATH"), "utf8"),
		) as Record<string, unknown>,
		repo: { owner, repo },
	};
}

export function getMultilineInput(name: string) {
	return (process.env[`INPUT_${name.toUpperCase()}`] ?? "")
		.split("\n")
		.map((line) => line.trim())
		.filter(Boolean);
}

export function setFailed(message: string) {
	process.exitCode = 1;
	issueCommand("error", message);
}

export function setOutput(name: string, value: string) {
	appendFileSync(
		getEnvironmentVariable("GITHUB_OUTPUT"),
		`${name}=${value}${EOL}`,
	);
}

function getEnvironmentVariable(name: string) {
	const value = process.env[name];
	if (!value) {
		throw new Error(`Missing environment variable: ${name}`);
	}

	return value;
}

function issueCommand(command: string, message: string) {
	const escaped = message
		.replaceAll("%", "%25")
		.replaceAll("\r", "%0D")
		.replaceAll("\n", "%0A");

	process.stdout.write(`::${command}::${escaped}${EOL}`);
}
