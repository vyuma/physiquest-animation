"use client";

import { useState } from "react";

export default function ChatComponent() {
        const [videoUrl, setVideoUrl] = useState<string | null>(null);
        const [loading, setLoading] = useState(false);
        const [error, setError] = useState<string | null>(null);
        const [userPrompt, setUserPrompt] = useState("");
        const generateVideo = async () => {
        setLoading(true);
        setError(null);
        setVideoUrl(null);

        const videoId = "test"; // 固定値 (本番では適切に設定)

        try {
            // 1. プロンプトを送信
            const videoResponse = await fetch(`http://localhost:8000/api/prompt`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ user_prompt: userPrompt, video_id: videoId }),
            });

            if (!videoResponse.ok) {
                throw new Error("動画生成に失敗しました。");
            }

            const blob = await videoResponse.blob();
            const url = URL.createObjectURL(blob);
            setVideoUrl(url);
        } catch (err) {
            setError((err as Error).message);
        } finally {
            setLoading(false);
        }
    };
    return (
        <div className="text-center p-5">
            <h2 className="text-slate-800 dark:text-white text-xl font-bold mb-4">動画生成</h2>
            <input
                type="text"
                value={userPrompt}
                onChange={(e) => setUserPrompt(e.target.value)}
                placeholder="プロンプトを入力してください"
                className="p-2 w-4/5 mb-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-800 dark:text-white placeholder-slate-400"
            />
            <br />
            <button
                onClick={generateVideo}
                disabled={loading}
                className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg disabled:bg-slate-400 disabled:cursor-not-allowed transition-colors"
            >
                {loading ? "生成中..." : "動画を生成"}
            </button>

            {error && <p className="text-red-500 mt-2">{error}</p>}

            {videoUrl && (
                <div className="mt-4">
                    <video controls width="400" className="mx-auto rounded-xl border border-cyan-400/40 dark:border-cyan-500/30">
                        <source src={videoUrl} type="video/mp4" />
                        お使いのブラウザは video タグをサポートしていません。
                    </video>
                </div>
            )}
        </div>
    );
}