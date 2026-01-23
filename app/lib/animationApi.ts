import {
  ConceptInput,
  EditPrompt,
  JobCreateRequest,
  JobCreateResponse,
  JobStatusResponse,
  PlanResponse,
  SuccessResponse,
  VideoInfo,
} from "@/app/type/apiTypes";

// フロントエンドからはローカルのAPI Routesを使用
// バックエンドURLはサーバーサイドのみで使用

/**
 * フル生成ジョブ作成
 */
export const createFullGenerationJob = async (
  content: string,
  additionalInstructions?: string,
  instructionType?: number
): Promise<JobCreateResponse> => {
  const response = await fetch("/api/job/full_generation", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      text: content,
      additional_instructions: additionalInstructions,
      instruction_type: instructionType,
    }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.error || "生成ジョブの作成に失敗しました");
  }

  return response.json();
};

/**
 * 編集ジョブ作成
 */
export const createEditJob = async (
  input: JobCreateRequest
): Promise<JobCreateResponse> => {
  const response = await fetch("/api/job/edit", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.error || "編集ジョブの作成に失敗しました");
  }

  return response.json();
};

/**
 * 動画取得（Blob URL）
 */
export const getAnimation = async (videoId: string): Promise<string> => {
  const response = await fetch(`/api/video/${videoId}`, {
    method: "GET",
  });

  if (!response.ok) {
    throw new Error("動画の取得に失敗しました");
  }

  const blob = await response.blob();
  return URL.createObjectURL(blob);
};

/**
 * ジョブストリームURL取得（ローカルプロキシ経由）
 */
export const getJobStreamUrl = (jobId: string): string => {
  return `/api/job/${jobId}/stream`;
};
