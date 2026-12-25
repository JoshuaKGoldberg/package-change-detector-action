import { getContext } from "../workflow.ts";
import { runPackageChangeDetectorAction } from "./runPackageChangeDetectorAction.ts";

await runPackageChangeDetectorAction(getContext());
