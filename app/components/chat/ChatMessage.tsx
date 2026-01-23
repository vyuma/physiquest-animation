"use client";

import React from "react";
import { motion } from "framer-motion";
import ReactMarkdown from "react-markdown";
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
        <div className="max-w-[80%] px-4 py-3 bg-cyan-600 text-white rounded-2xl rounded-br-sm shadow-md">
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
        <div className="max-w-[80%] px-4 py-3 bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-2xl rounded-bl-sm shadow-md">
          <p className="text-sm whitespace-pre-wrap">{message.content}</p>
          <span className="text-xs text-slate-500 dark:text-slate-400 mt-1 block">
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
        <div className="max-w-[80%] px-4 py-3 bg-slate-100 dark:bg-slate-800 border border-cyan-400/40 dark:border-cyan-500/30 rounded-2xl rounded-bl-sm shadow-md">
          <div className="flex items-center gap-2 mb-2">
            <motion.div
              className="w-2 h-2 bg-cyan-500 rounded-full"
              animate={{ scale: [1, 1.2, 1] }}
              transition={{ duration: 1, repeat: Infinity }}
            />
            <span className="text-sm text-cyan-600 dark:text-cyan-400">
              {message.currentStep ? stepLabels[message.currentStep] || message.currentStep : "処理中..."}
            </span>
          </div>
          <div className="w-full h-2 bg-slate-300 dark:bg-slate-700 rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${message.progress || 0}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400 mt-2 block">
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
        <div className="max-w-[80%] px-4 py-3 bg-red-100 dark:bg-red-900/30 border border-red-400/50 dark:border-red-500/50 text-red-600 dark:text-red-400 rounded-2xl rounded-bl-sm shadow-md">
          <p className="text-sm">{message.content}</p>
          <span className="text-xs text-red-500/70 mt-1 block">
            {message.timestamp.toLocaleTimeString()}
          </span>
        </div>
      </motion.div>
    );
  }

  // プランメッセージ
  if (message.type === "plan" && message.planContent) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex justify-start mb-4"
      >
        <div className="max-w-[90%] w-full p-4 bg-purple-50 dark:bg-purple-900/20 border border-purple-400/40 dark:border-purple-500/30 rounded-2xl rounded-bl-sm shadow-md">
          <div className="flex items-center gap-2 mb-3">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="w-5 h-5 text-purple-600 dark:text-purple-400"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
              <line x1="16" y1="17" x2="8" y2="17" />
            </svg>
            <span className="text-sm font-medium text-purple-600 dark:text-purple-400">
              {message.content}
            </span>
          </div>
          <div className="bg-white dark:bg-slate-800 rounded-lg p-4 max-h-64 overflow-y-auto">
            <ReactMarkdown
              components={{
                h1: ({ children }) => (
                  <h1 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-2 mt-3 first:mt-0">
                    {children}
                  </h1>
                ),
                h2: ({ children }) => (
                  <h2 className="text-base font-semibold text-slate-800 dark:text-slate-100 mb-2 mt-3">
                    {children}
                  </h2>
                ),
                h3: ({ children }) => (
                  <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1 mt-2">
                    {children}
                  </h3>
                ),
                p: ({ children }) => (
                  <p className="text-sm text-slate-700 dark:text-slate-300 mb-2 leading-relaxed">
                    {children}
                  </p>
                ),
                ul: ({ children }) => (
                  <ul className="text-sm text-slate-700 dark:text-slate-300 list-disc list-inside mb-2 space-y-1">
                    {children}
                  </ul>
                ),
                ol: ({ children }) => (
                  <ol className="text-sm text-slate-700 dark:text-slate-300 list-decimal list-inside mb-2 space-y-1">
                    {children}
                  </ol>
                ),
                li: ({ children }) => (
                  <li className="text-sm text-slate-700 dark:text-slate-300">{children}</li>
                ),
                code: ({ children }) => (
                  <code className="bg-slate-200 dark:bg-slate-700 px-1 py-0.5 rounded text-xs font-mono text-purple-600 dark:text-purple-400">
                    {children}
                  </code>
                ),
                pre: ({ children }) => (
                  <pre className="bg-slate-200 dark:bg-slate-700 p-3 rounded-lg overflow-x-auto mb-2">
                    {children}
                  </pre>
                ),
                strong: ({ children }) => (
                  <strong className="font-semibold text-slate-800 dark:text-slate-100">
                    {children}
                  </strong>
                ),
              }}
            >
              {message.planContent}
            </ReactMarkdown>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400 mt-2 block">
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
        <div className="max-w-[90%] p-4 bg-slate-100 dark:bg-slate-800 border border-cyan-400/40 dark:border-cyan-500/30 rounded-2xl rounded-bl-sm shadow-md">
          <p className="text-sm text-cyan-600 dark:text-cyan-400 mb-3">動画が生成されました</p>
          <video
            controls
            className="w-full max-w-lg rounded-xl border border-cyan-400/30 dark:border-cyan-500/20"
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
          <span className="text-xs text-slate-500 dark:text-slate-400 mt-2 block">
            {message.timestamp.toLocaleTimeString()}
          </span>
        </div>
      </motion.div>
    );
  }

  return null;
}
