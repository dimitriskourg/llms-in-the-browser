import type { AltTextResult } from "./pipeline";

export type PipelineStatus = "pending" | "working" | "done";

export type PipelineStageProps = {
  badge: string;
  name: string;
  sub: string;
  status: PipelineStatus;
};

export type PipelineConnectorProps = {
  status: PipelineStatus;
};

export type ResultProps = {
  data: AltTextResult;
};

export type ResultFieldProps = {
  label: string;
  value: string;
};
