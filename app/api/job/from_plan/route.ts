import { NextRequest, NextResponse } from "next/server";

const API_URL = process.env.API_URL;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // /api/animation エンドポイントを呼び出し（同期版）
    // プランから動画を生成
    const response = await fetch(`${API_URL}/api/animation`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        generation_id: body.generation_id,
        content: body.content,
        enhance_prompt: body.enhance_prompt || "",
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      return NextResponse.json(
        { error: error || "動画生成に失敗しました" },
        { status: response.status }
      );
    }

    const data = await response.json();

    // ジョブ形式のレスポンスに変換
    return NextResponse.json({
      ok: data.ok,
      video_id: data.video_id,
      generation_id: body.generation_id,
      video_path: data.video_path,
      message: data.message,
    });
  } catch (error) {
    console.error("Generate from plan error:", error);
    return NextResponse.json(
      { error: "サーバーエラーが発生しました" },
      { status: 500 }
    );
  }
}
