"use client";

import Headers from "@/app/components/header";
import SessionSidebar from "@/app/components/chat/SessionSidebar";
import ChatContainer from "@/app/components/chat/ChatContainer";
import { useVideoGeneration } from "@/app/context/VideoGenerationContext";

export default function Page() {
  const {
    sessions,
    currentSessionId,
    selectSession,
    createNewSession,
    deleteSession,
    isLoadingSession,
  } = useVideoGeneration();

  return (
    <div className="flex flex-col h-screen bg-slate-100 dark:bg-slate-900 transition-colors">
      <Headers />
      <div className="flex flex-1 overflow-hidden">
        {/* サイドバー */}
        <SessionSidebar
          sessions={sessions}
          currentSessionId={currentSessionId}
          onSelectSession={selectSession}
          onNewSession={createNewSession}
          onDeleteSession={deleteSession}
          isLoadingSession={isLoadingSession}
        />

        {/* メインチャットエリア */}
        <div className="flex-1 flex flex-col overflow-hidden">
          <ChatContainer />
        </div>
      </div>
    </div>
  );
}
