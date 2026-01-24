import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  deleteDoc,
  query,
  orderBy,
  limit,
  Timestamp,
  updateDoc,
  addDoc,
  writeBatch,
} from "firebase/firestore";
import { db } from "./firebase";
import {
  GenerationSession,
  ChatMessage,
  JobStatus,
  SessionPhase,
  PlanInfo,
} from "@/app/type/apiTypes";

// Firestore用のセッションデータ型（Date→Timestampに変換）
interface FirestoreSession {
  generationId: number | null;
  title: string;
  status: string;
  phase: string;
  jobId: string | null;
  videoId: string | null;
  planContent: string | null;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// Firestore用のメッセージデータ型
interface FirestoreMessage {
  type: string;
  content: string;
  videoId: string | null;
  status: string | null;
  currentStep: string | null;
  progress: number | null;
  planContent: string | null;
  createdAt: Timestamp;
}

// ユーザーのセッションコレクションへの参照を取得
const getUserSessionsRef = (userId: string) => {
  if (!db) throw new Error("Firestore is not initialized");
  return collection(db, "users", userId, "sessions");
};

// セッションのドキュメント参照を取得
const getSessionDocRef = (userId: string, sessionId: string) => {
  if (!db) throw new Error("Firestore is not initialized");
  return doc(db, "users", userId, "sessions", sessionId);
};

// メッセージのコレクション参照を取得
const getMessagesRef = (userId: string, sessionId: string) => {
  if (!db) throw new Error("Firestore is not initialized");
  return collection(db, "users", userId, "sessions", sessionId, "messages");
};

/**
 * セッションを作成または更新
 */
export async function saveSession(
  userId: string,
  session: GenerationSession
): Promise<string> {
  // セッションIDを決定（generationIdがあればそれを使用、なければ一時ID）
  const sessionId = session.generationId?.toString() || `temp_${Date.now()}`;

  const sessionData: FirestoreSession = {
    generationId: session.generationId,
    title: session.title,
    status: session.status,
    phase: session.phase || "idle",
    jobId: session.jobId || null,
    videoId: session.videoId || null,
    planContent: session.plan ? JSON.stringify(session.plan) : null,
    createdAt: Timestamp.fromDate(session.createdAt),
    updatedAt: Timestamp.now(),
  };

  await setDoc(getSessionDocRef(userId, sessionId), sessionData);
  return sessionId;
}

/**
 * ジョブIDをキーとしてセッションを保存（フル生成の初期段階用）
 */
export async function saveSessionWithJobId(
  userId: string,
  session: GenerationSession,
  jobId: string
): Promise<string> {
  const sessionId = `job_${jobId}`;

  const sessionData: FirestoreSession = {
    generationId: null, // まだ確定していない
    title: session.title,
    status: session.status,
    phase: session.phase || "generating",
    jobId: jobId,
    videoId: null,
    planContent: null,
    createdAt: Timestamp.fromDate(session.createdAt),
    updatedAt: Timestamp.now(),
  };

  await setDoc(getSessionDocRef(userId, sessionId), sessionData);
  return sessionId;
}

/**
 * セッションを更新（部分更新）
 */
export async function updateSession(
  userId: string,
  sessionId: string,
  updates: Partial<{
    generationId: number | null;
    title: string;
    status: JobStatus | "idle";
    phase: SessionPhase;
    jobId: string | null;
    videoId: string | null;
    plan: PlanInfo | null;
  }>
): Promise<void> {
  const updateData: Record<string, unknown> = {
    updatedAt: Timestamp.now(),
  };

  if (updates.generationId !== undefined) {
    updateData.generationId = updates.generationId;
  }
  if (updates.title !== undefined) {
    updateData.title = updates.title;
  }
  if (updates.status !== undefined) {
    updateData.status = updates.status;
  }
  if (updates.phase !== undefined) {
    updateData.phase = updates.phase;
  }
  if (updates.jobId !== undefined) {
    updateData.jobId = updates.jobId;
  }
  if (updates.videoId !== undefined) {
    updateData.videoId = updates.videoId;
  }
  if (updates.plan !== undefined) {
    updateData.planContent = updates.plan ? JSON.stringify(updates.plan) : null;
  }

  await updateDoc(getSessionDocRef(userId, sessionId), updateData);
}

/**
 * セッションを取得
 */
export async function getSession(
  userId: string,
  sessionId: string
): Promise<GenerationSession | null> {
  const docSnap = await getDoc(getSessionDocRef(userId, sessionId));

  if (!docSnap.exists()) {
    return null;
  }

  const data = docSnap.data() as FirestoreSession;
  const messages = await getMessages(userId, sessionId);

  return {
    generationId: data.generationId,
    title: data.title,
    status: data.status as JobStatus | "idle",
    phase: data.phase as SessionPhase,
    jobId: data.jobId,
    videoId: data.videoId || undefined,
    plan: data.planContent ? JSON.parse(data.planContent) : undefined,
    createdAt: data.createdAt.toDate(),
    messages,
  };
}

/**
 * ユーザーの全セッションを取得
 */
export async function getUserSessions(
  userId: string,
  limitCount: number = 50
): Promise<GenerationSession[]> {
  const sessionsRef = getUserSessionsRef(userId);
  const q = query(sessionsRef, orderBy("updatedAt", "desc"), limit(limitCount));
  const querySnapshot = await getDocs(q);

  const sessions: GenerationSession[] = [];

  for (const docSnap of querySnapshot.docs) {
    const data = docSnap.data() as FirestoreSession;
    // メッセージは遅延ロード（一覧では取得しない）
    sessions.push({
      generationId: data.generationId,
      title: data.title,
      status: data.status as JobStatus | "idle",
      phase: data.phase as SessionPhase,
      jobId: data.jobId,
      videoId: data.videoId || undefined,
      plan: data.planContent ? JSON.parse(data.planContent) : undefined,
      createdAt: data.createdAt.toDate(),
      messages: [], // 遅延ロード
    });
  }

  return sessions;
}

/**
 * セッションを削除
 */
export async function deleteSession(
  userId: string,
  sessionId: string
): Promise<void> {
  // メッセージも一緒に削除
  const messagesRef = getMessagesRef(userId, sessionId);
  const messagesSnapshot = await getDocs(messagesRef);

  const batch = writeBatch(db!);

  messagesSnapshot.docs.forEach((doc) => {
    batch.delete(doc.ref);
  });

  batch.delete(getSessionDocRef(userId, sessionId));

  await batch.commit();
}

/**
 * メッセージを追加
 */
export async function addMessage(
  userId: string,
  sessionId: string,
  message: ChatMessage
): Promise<string> {
  const messageData: FirestoreMessage = {
    type: message.type,
    content: message.content,
    videoId: message.videoId || null,
    status: message.status || null,
    currentStep: message.currentStep || null,
    progress: message.progress ?? null,
    planContent: message.planContent || null,
    createdAt: Timestamp.fromDate(message.timestamp),
  };

  const docRef = await addDoc(
    getMessagesRef(userId, sessionId),
    messageData
  );

  return docRef.id;
}

/**
 * メッセージを取得
 */
export async function getMessages(
  userId: string,
  sessionId: string
): Promise<ChatMessage[]> {
  const messagesRef = getMessagesRef(userId, sessionId);
  const q = query(messagesRef, orderBy("createdAt", "asc"));
  const querySnapshot = await getDocs(q);

  return querySnapshot.docs.map((doc) => {
    const data = doc.data() as FirestoreMessage;
    return {
      id: doc.id,
      type: data.type as ChatMessage["type"],
      content: data.content,
      timestamp: data.createdAt.toDate(),
      videoId: data.videoId || undefined,
      status: data.status as ChatMessage["status"],
      currentStep: data.currentStep as ChatMessage["currentStep"],
      progress: data.progress ?? undefined,
      planContent: data.planContent || undefined,
    };
  });
}

/**
 * 進行中のジョブを持つセッションを取得（リロード時の復元用）
 */
export async function getSessionsWithActiveJobs(
  userId: string
): Promise<GenerationSession[]> {
  const sessions = await getUserSessions(userId);
  return sessions.filter(
    (s) =>
      s.jobId &&
      (s.status === "pending" || s.status === "running" || s.phase === "planning" || s.phase === "generating")
  );
}

/**
 * ジョブIDでセッションを検索
 */
export async function getSessionByJobId(
  userId: string,
  jobId: string
): Promise<GenerationSession | null> {
  const sessions = await getUserSessions(userId);
  const session = sessions.find((s) => s.jobId === jobId);

  if (!session) {
    return null;
  }

  // メッセージをロード
  const sessionId = session.generationId?.toString() || "";
  if (sessionId) {
    const messages = await getMessages(userId, sessionId);
    return { ...session, messages };
  }

  return session;
}

/**
 * セッションIDを更新（tempからgenerationIdへの移行）
 */
export async function migrateSessionId(
  userId: string,
  oldSessionId: string,
  newGenerationId: number
): Promise<void> {
  const oldSession = await getSession(userId, oldSessionId);
  if (!oldSession) return;

  const newSessionId = newGenerationId.toString();

  // 新しいIDでセッションを保存
  await saveSession(userId, {
    ...oldSession,
    generationId: newGenerationId,
  });

  // メッセージを新しいセッションにコピー
  for (const message of oldSession.messages) {
    await addMessage(userId, newSessionId, message);
  }

  // 古いセッションを削除
  if (oldSessionId !== newSessionId) {
    await deleteSession(userId, oldSessionId);
  }
}

/**
 * ジョブセッションを正式なgeneration_idセッションに移行
 */
export async function migrateJobSessionToGenerationId(
  userId: string,
  jobId: string,
  newGenerationId: number,
  updates: {
    status: JobStatus | "idle";
    phase: SessionPhase;
    videoId?: string;
  }
): Promise<void> {
  const oldSessionId = `job_${jobId}`;
  const newSessionId = newGenerationId.toString();

  // 古いセッションを取得
  const docSnap = await getDoc(getSessionDocRef(userId, oldSessionId));

  if (!docSnap.exists()) {
    // ジョブセッションが見つからない場合は新規作成
    const sessionData: FirestoreSession = {
      generationId: newGenerationId,
      title: `セッション ${newGenerationId}`,
      status: updates.status,
      phase: updates.phase,
      jobId: null, // 完了したのでnullに
      videoId: updates.videoId || null,
      planContent: null,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
    };
    await setDoc(getSessionDocRef(userId, newSessionId), sessionData);
    return;
  }

  const oldData = docSnap.data() as FirestoreSession;

  // 新しいセッションを作成
  const newSessionData: FirestoreSession = {
    generationId: newGenerationId,
    title: oldData.title,
    status: updates.status,
    phase: updates.phase,
    jobId: null, // 完了したのでnullに
    videoId: updates.videoId || null,
    planContent: null,
    createdAt: oldData.createdAt,
    updatedAt: Timestamp.now(),
  };

  await setDoc(getSessionDocRef(userId, newSessionId), newSessionData);

  // メッセージをコピー
  const messagesRef = getMessagesRef(userId, oldSessionId);
  const messagesSnapshot = await getDocs(query(messagesRef, orderBy("createdAt", "asc")));

  for (const msgDoc of messagesSnapshot.docs) {
    const msgData = msgDoc.data();
    await addDoc(getMessagesRef(userId, newSessionId), msgData);
  }

  // 古いジョブセッションを削除
  await deleteSession(userId, oldSessionId);
}
