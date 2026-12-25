import * as util from "node:util";

import * as workflow from "./workflow.ts";

export interface PackageChangeDetectorActionOptions {
	owner: string;
	properties: string[];
	refBase: string;
	refHead: string;
	repo: string;
}

export async function packageChangeDetectorAction({
	owner,
	properties,
	refBase,
	refHead,
	repo,
}: PackageChangeDetectorActionOptions) {
	workflow.debug(`Comparing package.json at ${refBase} and ${refHead}`);

	const [packageJsonPrevious, packageJsonUpdated] = await Promise.all([
		getPackageJsonAt(refBase),
		getPackageJsonAt(refHead),
	]);

	const propertyKeys = properties
		.flatMap((property) => property.split(","))
		.map((property) => property.trim())
		.filter(Boolean);

	workflow.debug(`Will check properties: ${propertyKeys.join(", ")}`);

	const changed = propertyKeys.some(
		(propertyKey) =>
			!util.isDeepStrictEqual(
				packageJsonPrevious[propertyKey],
				packageJsonUpdated[propertyKey],
			),
	);

	workflow.setOutput("changed", changed.toString());

	async function getPackageJsonAt(ref: string) {
		const response = await fetch(
			`https://raw.githubusercontent.com/${owner}/${repo}/${ref}/package.json`,
		);

		const body = await response.text();

		workflow.debug(`Body at ${ref}: ${body}`);

		return JSON.parse(body) as Record<string, unknown>;
	}
}
