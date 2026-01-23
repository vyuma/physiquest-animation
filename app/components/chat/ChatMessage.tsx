"use client";

import React from "react";
import { motion } from "framer-motion";
import { ChatMessage as ChatMessageType } from "@/app/type/apiTypes";

interface ChatMessageProps {
  message: ChatMessageType;
}

const stepLabels: Record<string, string> = {
  initializing: "初期化中...",
  planning: "プランニング中...",
  generating_script: "スクリプト生成中...",
  linting: "コード検証中...",
  security_check: "セキュリティチェック中...",
  preflight: "プリフライトチェック中...",
  executing: "動画生成中...",
  refining: "最適化中...",
  finalizing: "完了処理中...",
};

export default function ChatMessage({ message }: ChatMessageProps) {
  // ユーザーメッセージ
  if (message.type === "user") {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex justify-end mb-4"
      >
        <div className="max-w-[80%] px-4 py-3 bg-cyan-600 text-white rounded-2xl rounded-br-sm">
          <p className="text-sm whitespace-pre-wrap">{message.content}</p>
          <span className="text-xs text-cyan-200 mt-1 block">
            {message.timestamp.toLocaleTimeString()}
          </span>
        </div>
      </motion.div>
    );
  }

  // システムメッセージ
  if (message.type === "system") {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex justify-start mb-4"
      >
        <div className="max-w-[80%] px-4 py-3 bg-slate-700 text-slate-200 rounded-2xl rounded-bl-sm">
          <p className="text-sm whitespace-pre-wrap">{message.content}</p>
          <span className="text-xs text-slate-400 mt-1 block">
            {message.timestamp.toLocaleTimeString()}
          </span>
        </div>
      </motion.div>
    );
  }

  // 進捗メッセージ
  if (message.type === "progress") {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex justify-start mb-4"
      >
        <div className="max-w-[80%] px-4 py-3 bg-slate-800 border border-cyan-500/30 rounded-2xl rounded-bl-sm">
          <div className="flex items-center gap-2 mb-2">
            <motion.div
              className="w-2 h-2 bg-cyan-500 rounded-full"
              animate={{ scale: [1, 1.2, 1] }}
              transition={{ duration: 1, repeat: Infinity }}
            />
            <span className="text-sm text-cyan-400">
              {message.currentStep ? stepLabels[message.currentStep] || message.currentStep : "処理中..."}
            </span>
          </div>
          <div className="w-full h-2 bg-slate-700 rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${message.progress || 0}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
          <span className="text-xs text-slate-400 mt-2 block">
            {Math.round(message.progress || 0)}%
          </span>
        </div>
      </motion.div>
    );
  }

  // エラーメッセージ
  if (message.type === "error") {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex justify-start mb-4"
      >
        <div className="max-w-[80%] px-4 py-3 bg-red-900/30 border border-red-500/50 text-red-400 rounded-2xl rounded-bl-sm">
          <p className="text-sm">{message.content}</p>
          <span className="text-xs text-red-500/70 mt-1 block">
            {message.timestamp.toLocaleTimeString()}
          </span>
        </div>
      </motion.div>
    );
  }

  // 動画メッセージ
  if (message.type === "video" && message.videoUrl) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex justify-start mb-4"
      >
        <div className="max-w-[90%] p-4 bg-slate-800 border border-cyan-500/30 rounded-2xl rounded-bl-sm">
          <p className="text-sm text-cyan-400 mb-3">動画が生成されました</p>
          <video
            controls
            className="w-full max-w-lg rounded-xl border border-cyan-500/20"
            autoPlay
            muted
          >
            <source src={message.videoUrl} type="video/mp4" />
          </video>
          <div className="flex gap-2 mt-3">
            <a
              href={message.videoUrl}
              download="animation.mp4"
              className="px-3 py-1.5 text-xs bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg transition-colors"
            >
              ダウンロード
            </a>
          </div>
          <span className="text-xs text-slate-400 mt-2 block">
            {message.timestamp.toLocaleTimeString()}
          </span>
        </div>
      </motion.div>
    );
  }

  return null;
}
