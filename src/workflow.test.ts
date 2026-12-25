import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { EOL, tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
	debug,
	getContext,
	getMultilineInput,
	setFailed,
	setOutput,
} from "./workflow.ts";

let directory: string;

beforeEach(() => {
	directory = mkdtempSync(path.join(tmpdir(), "package-change-detector-"));
});

afterEach(() => {
	rmSync(directory, { recursive: true });
	vi.restoreAllMocks();
	vi.unstubAllEnvs();
});

function mockStdoutWrite() {
	return vi.spyOn(process.stdout, "write").mockReturnValue(true);
}

describe(debug, () => {
	it("writes an escaped debug command", () => {
		const write = mockStdoutWrite();

		debug("100%\r\n(done)");

		expect(write).toHaveBeenCalledWith(`::debug::100%25%0D%0A(done)${EOL}`);
	});
});

describe(getContext, () => {
	it("reads the event payload and repository", () => {
		const eventPath = path.join(directory, "event.json");
		const payload = { pull_request: { base: { sha: "abc123" } } };

		writeFileSync(eventPath, JSON.stringify(payload));
		vi.stubEnv("GITHUB_EVENT_PATH", eventPath);
		vi.stubEnv("GITHUB_REPOSITORY", "test-owner/test-repo");

		expect(getContext()).toEqual({
			payload,
			repo: { owner: "test-owner", repo: "test-repo" },
		});
	});

	it("throws an error when an environment variable is missing", () => {
		vi.stubEnv("GITHUB_REPOSITORY", undefined);

		expect(() => getContext()).toThrow(
			"Missing environment variable: GITHUB_REPOSITORY",
		);
	});
});

describe(getMultilineInput, () => {
	it("returns an empty array when the input is missing", () => {
		vi.stubEnv("INPUT_PROPERTIES", undefined);

		expect(getMultilineInput("properties")).toEqual([]);
	});

	it("returns trimmed, non-empty lines", () => {
		vi.stubEnv("INPUT_PROPERTIES", "engines\n\n  exports  \n");

		expect(getMultilineInput("properties")).toEqual(["engines", "exports"]);
	});
});

describe(setFailed, () => {
	const originalExitCode = process.exitCode;

	afterEach(() => {
		process.exitCode = originalExitCode;
	});

	it("writes an error command and sets a failing exit code", () => {
		const write = mockStdoutWrite();

		setFailed("Oh no!");

		expect(write).toHaveBeenCalledWith(`::error::Oh no!${EOL}`);
		expect(process.exitCode).toBe(1);
	});
});

describe(setOutput, () => {
	it("appends the output to the GitHub output file", () => {
		const outputPath = path.join(directory, "output");

		writeFileSync(outputPath, `existing=value${EOL}`);
		vi.stubEnv("GITHUB_OUTPUT", outputPath);

		setOutput("changed", "true");

		expect(readFileSync(outputPath, "utf8")).toBe(
			`existing=value${EOL}changed=true${EOL}`,
		);
	});
});
