"use client";

import { useEffect, useState } from "react";
import { JobStatus, JobStep } from "@/app/type/apiTypes";
import { getJobStreamUrl } from "@/app/lib/animationApi";

interface UseJobStreamResult {
  status: JobStatus | null;
  currentStep: JobStep | null;
  progress: number;
  videoId: string | null;
  error: string | null;
  isConnected: boolean;
}

export function useJobStream(jobId: string | null): UseJobStreamResult {
  const [status, setStatus] = useState<JobStatus | null>(null);
  const [currentStep, setCurrentStep] = useState<JobStep | null>(null);
  const [progress, setProgress] = useState<number>(0);
  const [videoId, setVideoId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState<boolean>(false);

  useEffect(() => {
    // SSR時はEventSourceを使用しない
    if (typeof window === "undefined") return;

    if (!jobId) {
      // jobIdがない場合は状態をリセット
      setStatus(null);
      setCurrentStep(null);
      setProgress(0);
      setVideoId(null);
      setError(null);
      setIsConnected(false);
      return;
    }

    const streamUrl = getJobStreamUrl(jobId);
    const eventSource = new EventSource(streamUrl);

    eventSource.onopen = () => {
      setIsConnected(true);
      setError(null);
    };

    // 進捗イベント
    eventSource.addEventListener("progress", (event) => {
      try {
        const data = JSON.parse(event.data);
        setStatus(data.status);
        setCurrentStep(data.current_step);
        setProgress(data.progress);
      } catch (e) {
        console.error("Progress event parse error:", e);
      }
    });

    // 完了イベント
    eventSource.addEventListener("completed", (event) => {
      try {
        const data = JSON.parse(event.data);
        setStatus("completed");
        setVideoId(data.video_id);
        setProgress(100);
        eventSource.close();
        setIsConnected(false);
      } catch (e) {
        console.error("Completed event parse error:", e);
      }
    });

    // エラーイベント
    eventSource.addEventListener("error", (event) => {
      // SSEのエラーイベント（接続エラーなど）
      if (eventSource.readyState === EventSource.CLOSED) {
        setIsConnected(false);
      }
    });

    // カスタムエラーイベント（サーバーからのエラー通知）
    eventSource.addEventListener("job_error", (event) => {
      try {
        const data = JSON.parse(event.data);
        setStatus("failed");
        setError(data.error || "ジョブの実行中にエラーが発生しました");
        eventSource.close();
        setIsConnected(false);
      } catch (e) {
        console.error("Error event parse error:", e);
        setError("不明なエラーが発生しました");
      }
    });

    // デフォルトメッセージイベント
    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.status) {
          setStatus(data.status);
        }
        if (data.current_step) {
          setCurrentStep(data.current_step);
        }
        if (data.progress !== undefined) {
          setProgress(data.progress);
        }
        if (data.video_id) {
          setVideoId(data.video_id);
        }
        if (data.error) {
          setError(data.error);
        }
      } catch (e) {
        // JSON以外のメッセージは無視
      }
    };

    // クリーンアップ
    return () => {
      eventSource.close();
      setIsConnected(false);
    };
  }, [jobId]);

  return {
    status,
    currentStep,
    progress,
    videoId,
    error,
    isConnected,
  };
}
