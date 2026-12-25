import { packageChangeDetectorAction } from "../index.ts";
import * as workflow from "../workflow.ts";

interface PayloadData {
	base: Record<string, unknown>;
	head: Record<string, unknown>;
}

export async function runPackageChangeDetectorAction(
	context: workflow.WorkflowContext,
) {
	const payloadData = (context.payload.pull_request ??
		context.payload.pull_request_target) as PayloadData;
	if (typeof payloadData !== "object") {
		workflow.setFailed(
			"This action can only be used in a pull_request or pull_request_target event.",
		);
		return;
	}

	const refBase = payloadData.base.sha;
	if (typeof refBase !== "string") {
		workflow.setFailed("The payload base SHA must be a string.");
		return;
	}

	const refHead = payloadData.head.sha;
	if (typeof refHead !== "string") {
		workflow.setFailed("The payload head SHA must be a string.");
		return;
	}

	const properties = workflow.getMultilineInput("properties");

	await packageChangeDetectorAction({
		owner: context.repo.owner,
		properties,
		refBase,
		refHead,
		repo: context.repo.repo,
	});
}
