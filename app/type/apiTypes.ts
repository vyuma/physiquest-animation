// Job関連の型定義
export type JobStatus = "pending" | "running" | "completed" | "failed";
export type JobType = "generate" | "edit" | "full_generation";
export type JobStep =
  | "initializing"
  | "planning"
  | "generating_script"
  | "linting"
  | "security_check"
  | "preflight"
  | "executing"
  | "refining"
  | "finalizing";

// リクエスト型
export interface ConceptInput {
  text: string;
  additional_instructions?: string | null;
}

export interface EditPrompt {
  generation_id: number;
  prior_video_id: string;
  enhance_prompt: string;
}

export interface JobCreateRequest {
  generation_id: number;
  prior_video_id: string;
  enhance_prompt: string;
}

// レスポンス型
export interface TokenCostResponse {
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
  estimated_cost: number;
}

export interface SuccessResponse {
  success: boolean;
  video_id?: string;
  message?: string;
}

export interface PlanResponse {
  success: boolean;
  plan: string;
  video_id?: string;
}

export interface JobCreateResponse {
  job_id: string;
  status: JobStatus;
  message?: string;
}

export interface JobStatusResponse {
  job_id: string;
  status: JobStatus;
  job_type: JobType;
  current_step: JobStep;
  progress: number;
  video_id?: string;
  error?: string;
  created_at?: string;
  updated_at?: string;
}

// SSEイベント型
export interface SSEProgressEvent {
  type: "progress";
  data: {
    status: JobStatus;
    current_step: JobStep;
    progress: number;
  };
}

export interface SSECompletedEvent {
  type: "completed";
  data: {
    video_id: string;
    status: "completed";
  };
}

export interface SSEErrorEvent {
  type: "error";
  data: {
    error: string;
    status: "failed";
  };
}

export type SSEEvent = SSEProgressEvent | SSECompletedEvent | SSEErrorEvent;

// 動画情報型
export interface VideoInfo {
  video_id: string;
  generation_id: number;
  created_at: string;
  script?: string;
}

// チャットメッセージ型
export type ChatMessageType = "user" | "system" | "video" | "progress" | "error";

export interface ChatMessage {
  id: string;
  type: ChatMessageType;
  content: string;
  timestamp: Date;
  // progress type用
  status?: JobStatus;
  currentStep?: JobStep;
  progress?: number;
  // video type用
  videoUrl?: string;
  videoId?: string;
}

// セッション型（generation_id毎の管理）
export interface GenerationSession {
  generationId: number;
  title: string;
  createdAt: Date;
  messages: ChatMessage[];
  videoUrl?: string;
  videoId?: string;
  status: JobStatus | "idle";
}
