"use client";

import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  ReactNode,
} from "react";
import {
  JobStatus,
  JobStep,
  ChatMessage,
  GenerationSession,
} from "@/app/type/apiTypes";
import { useJobStream } from "@/app/hooks/useJobStream";
import {
  createFullGenerationJob,
  createEditJob,
  getAnimation,
} from "@/app/lib/animationApi";

const STORAGE_KEY = "physiquest_sessions";

interface VideoGenerationState {
  sessions: GenerationSession[];
  currentSessionId: number | null;
  isLoading: boolean;
}

interface VideoGenerationActions {
  createNewSession: () => number;
  selectSession: (sessionId: number) => void;
  deleteSession: (sessionId: number) => void;
  sendMessage: (content: string) => Promise<void>;
  editVideo: (enhancePrompt: string) => Promise<void>;
  getCurrentSession: () => GenerationSession | null;
  addMessageToCurrentSession: (message: ChatMessage) => void;
  updateProgressInCurrentSession: (
    status: JobStatus,
    step: JobStep,
    progress: number
  ) => void;
}

type VideoGenerationContextType = VideoGenerationState & VideoGenerationActions;

const VideoGenerationContext = createContext<
  VideoGenerationContextType | undefined
>(undefined);

// LocalStorageからセッションを読み込み
const loadSessionsFromStorage = (): GenerationSession[] => {
  if (typeof window === "undefined") return [];
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      return parsed.map((s: any) => ({
        ...s,
        createdAt: new Date(s.createdAt),
        messages: s.messages.map((m: any) => ({
          ...m,
          timestamp: new Date(m.timestamp),
        })),
      }));
    }
  } catch (e) {
    console.error("Failed to load sessions from storage:", e);
  }
  return [];
};

// LocalStorageにセッションを保存
const saveSessionsToStorage = (sessions: GenerationSession[]) => {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
  } catch (e) {
    console.error("Failed to save sessions to storage:", e);
  }
};

// ユニークID生成
const generateId = () => Math.random().toString(36).substr(2, 9);

export const VideoGenerationProvider = ({
  children,
}: {
  children: ReactNode;
}) => {
  const [sessions, setSessions] = useState<GenerationSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [currentJobId, setCurrentJobId] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  // SSEストリームを購読
  const streamResult = useJobStream(currentJobId);

  // 初回マウント時にlocalStorageから読み込み
  useEffect(() => {
    const loadedSessions = loadSessionsFromStorage();
    setSessions(loadedSessions);
    if (loadedSessions.length > 0) {
      setCurrentSessionId(loadedSessions[0].generationId);
    }
    setMounted(true);
  }, []);

  // セッション変更時にlocalStorageに保存
  useEffect(() => {
    if (mounted && sessions.length > 0) {
      saveSessionsToStorage(sessions);
    }
  }, [sessions, mounted]);

  // ストリームの状態変更を反映
  useEffect(() => {
    if (!currentSessionId || !streamResult.status) return;

    if (
      streamResult.status === "running" ||
      streamResult.status === "pending"
    ) {
      updateProgressInCurrentSession(
        streamResult.status,
        streamResult.currentStep || "initializing",
        streamResult.progress
      );
    }
  }, [
    streamResult.status,
    streamResult.currentStep,
    streamResult.progress,
    currentSessionId,
  ]);

  // 動画生成完了時
  useEffect(() => {
    const handleCompletion = async () => {
      if (
        streamResult.status === "completed" &&
        streamResult.videoId &&
        currentSessionId
      ) {
        try {
          const videoUrl = await getAnimation(streamResult.videoId);

          setSessions((prev) =>
            prev.map((s) => {
              if (s.generationId === currentSessionId) {
                // 進捗メッセージを削除して動画メッセージを追加
                const messagesWithoutProgress = s.messages.filter(
                  (m) => m.type !== "progress"
                );
                const newVideoId = streamResult.videoId || undefined;
                const newMessage: ChatMessage = {
                  id: generateId(),
                  type: "video",
                  content: "動画が生成されました",
                  timestamp: new Date(),
                  videoUrl,
                  videoId: newVideoId,
                };
                return {
                  ...s,
                  status: "completed" as const,
                  videoUrl,
                  videoId: newVideoId,
                  messages: [...messagesWithoutProgress, newMessage],
                };
              }
              return s;
            })
          );

          setIsLoading(false);
          setCurrentJobId(null);
        } catch (error) {
          console.error("Failed to fetch video:", error);
        }
      }
    };

    handleCompletion();
  }, [streamResult.status, streamResult.videoId, currentSessionId]);

  // エラー時の処理
  useEffect(() => {
    if (streamResult.status === "failed" && streamResult.error) {
      addMessageToCurrentSession({
        id: generateId(),
        type: "error",
        content: streamResult.error,
        timestamp: new Date(),
      });

      setSessions((prev) =>
        prev.map((s) => {
          if (s.generationId === currentSessionId) {
            return {
              ...s,
              status: "failed",
              messages: s.messages.filter((m) => m.type !== "progress"),
            };
          }
          return s;
        })
      );

      setIsLoading(false);
      setCurrentJobId(null);
    }
  }, [streamResult.status, streamResult.error, currentSessionId]);

  // 新規セッション作成
  const createNewSession = useCallback((): number => {
    const newId = Date.now();
    const newSession: GenerationSession = {
      generationId: newId,
      title: "",
      createdAt: new Date(),
      messages: [],
      status: "idle",
    };

    setSessions((prev) => [newSession, ...prev]);
    setCurrentSessionId(newId);
    return newId;
  }, []);

  // セッション選択
  const selectSession = useCallback((sessionId: number) => {
    setCurrentSessionId(sessionId);
  }, []);

  // セッション削除
  const deleteSession = useCallback(
    (sessionId: number) => {
      setSessions((prev) => {
        const filtered = prev.filter((s) => s.generationId !== sessionId);
        if (currentSessionId === sessionId && filtered.length > 0) {
          setCurrentSessionId(filtered[0].generationId);
        } else if (filtered.length === 0) {
          setCurrentSessionId(null);
        }
        return filtered;
      });
    },
    [currentSessionId]
  );

  // 現在のセッションを取得
  const getCurrentSession = useCallback((): GenerationSession | null => {
    return sessions.find((s) => s.generationId === currentSessionId) || null;
  }, [sessions, currentSessionId]);

  // 現在のセッションにメッセージを追加
  const addMessageToCurrentSession = useCallback(
    (message: ChatMessage) => {
      if (!currentSessionId) return;

      setSessions((prev) =>
        prev.map((s) => {
          if (s.generationId === currentSessionId) {
            // タイトルが空の場合、最初のユーザーメッセージをタイトルにする
            const newTitle =
              !s.title && message.type === "user"
                ? message.content.slice(0, 30) +
                  (message.content.length > 30 ? "..." : "")
                : s.title;

            return {
              ...s,
              title: newTitle,
              messages: [...s.messages, message],
            };
          }
          return s;
        })
      );
    },
    [currentSessionId]
  );

  // 進捗更新
  const updateProgressInCurrentSession = useCallback(
    (status: JobStatus, step: JobStep, progress: number) => {
      if (!currentSessionId) return;

      setSessions((prev) =>
        prev.map((s) => {
          if (s.generationId === currentSessionId) {
            // 既存の進捗メッセージを更新または追加
            const progressMsgIndex = s.messages.findIndex(
              (m) => m.type === "progress"
            );

            const newMessages = [...s.messages];
            const progressMsg: ChatMessage = {
              id: progressMsgIndex >= 0 ? s.messages[progressMsgIndex].id : generateId(),
              type: "progress",
              content: "生成中...",
              timestamp: new Date(),
              status,
              currentStep: step,
              progress,
            };

            if (progressMsgIndex >= 0) {
              newMessages[progressMsgIndex] = progressMsg;
            } else {
              newMessages.push(progressMsg);
            }

            return {
              ...s,
              status,
              messages: newMessages,
            };
          }
          return s;
        })
      );
    },
    [currentSessionId]
  );

  // メッセージ送信（動画生成開始）
  const sendMessage = useCallback(
    async (content: string) => {
      let sessionId = currentSessionId;

      // セッションがない場合は新規作成
      if (!sessionId) {
        sessionId = createNewSession();
      }

      // ユーザーメッセージを追加
      const userMessage: ChatMessage = {
        id: generateId(),
        type: "user",
        content,
        timestamp: new Date(),
      };

      // 状態更新を待つ
      setSessions((prev) =>
        prev.map((s) => {
          if (s.generationId === sessionId) {
            const newTitle =
              !s.title
                ? content.slice(0, 30) + (content.length > 30 ? "..." : "")
                : s.title;
            return {
              ...s,
              title: newTitle,
              messages: [...s.messages, userMessage],
            };
          }
          return s;
        })
      );

      setIsLoading(true);

      try {
        const response = await createFullGenerationJob(content);
        setCurrentJobId(response.job_id);

        // システムメッセージを追加
        setSessions((prev) =>
          prev.map((s) => {
            if (s.generationId === sessionId) {
              return {
                ...s,
                status: "pending",
                messages: [
                  ...s.messages,
                  {
                    id: generateId(),
                    type: "system" as const,
                    content: "動画生成を開始しました...",
                    timestamp: new Date(),
                  },
                ],
              };
            }
            return s;
          })
        );
      } catch (error) {
        setSessions((prev) =>
          prev.map((s) => {
            if (s.generationId === sessionId) {
              return {
                ...s,
                status: "failed",
                messages: [
                  ...s.messages,
                  {
                    id: generateId(),
                    type: "error" as const,
                    content:
                      error instanceof Error
                        ? error.message
                        : "生成に失敗しました",
                    timestamp: new Date(),
                  },
                ],
              };
            }
            return s;
          })
        );
        setIsLoading(false);
      }
    },
    [currentSessionId, createNewSession]
  );

  // 動画編集
  const editVideo = useCallback(
    async (enhancePrompt: string) => {
      const currentSession = getCurrentSession();
      if (!currentSession || !currentSession.videoId) return;

      // ユーザーメッセージを追加
      addMessageToCurrentSession({
        id: generateId(),
        type: "user",
        content: `編集: ${enhancePrompt}`,
        timestamp: new Date(),
      });

      setIsLoading(true);

      try {
        const response = await createEditJob({
          generation_id: currentSession.generationId,
          prior_video_id: currentSession.videoId,
          enhance_prompt: enhancePrompt,
        });

        setCurrentJobId(response.job_id);

        addMessageToCurrentSession({
          id: generateId(),
          type: "system",
          content: "動画を編集中...",
          timestamp: new Date(),
        });
      } catch (error) {
        addMessageToCurrentSession({
          id: generateId(),
          type: "error",
          content:
            error instanceof Error ? error.message : "編集に失敗しました",
          timestamp: new Date(),
        });
        setIsLoading(false);
      }
    },
    [getCurrentSession, addMessageToCurrentSession]
  );

  const value: VideoGenerationContextType = {
    sessions,
    currentSessionId,
    isLoading,
    createNewSession,
    selectSession,
    deleteSession,
    sendMessage,
    editVideo,
    getCurrentSession,
    addMessageToCurrentSession,
    updateProgressInCurrentSession,
  };

  return (
    <VideoGenerationContext.Provider value={value}>
      {children}
    </VideoGenerationContext.Provider>
  );
};

export const useVideoGeneration = () => {
  const context = useContext(VideoGenerationContext);
  if (!context) {
    throw new Error(
      "useVideoGeneration must be used within a VideoGenerationProvider"
    );
  }
  return context;
};
