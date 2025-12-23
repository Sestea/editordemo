import { getDB, initDB } from "@/lib/db";

export type DocumentItem = {
  id: number;
  user_id: number;
  title: string;
  content: string | null;
  created_at: string;
  updated_at: string;
  tags?: string | null;
};

// 确保数据库表结构已初始化（只初始化一次）
let dbInitialized = false;
async function ensureDBInitialized() {
  if (!dbInitialized) {
    await initDB();
    dbInitialized = true;
  }
}

export async function listDocuments(userId: number): Promise<DocumentItem[]> {
  await ensureDBInitialized();
  const db = await getDB();
  return db.all<DocumentItem[]>("SELECT * FROM documents WHERE user_id = ? ORDER BY updated_at DESC", userId);
}

export async function createDocument(
  userId: number,
  title: string,
  content: string = "",
  tags: string = "",
): Promise<DocumentItem> {
  await ensureDBInitialized();
  const db = await getDB();
  const now = new Date().toISOString();
  const result = await db.run(
    "INSERT INTO documents (user_id, title, content, tags, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)",
    userId,
    title,
    content,
    tags || "",
    now,
    now,
  );
  const id = result.lastID as number;
  const doc = await db.get<DocumentItem>("SELECT * FROM documents WHERE id = ?", id);
  // @ts-expect-error sqlite typings
  return doc;
}

export async function getDocumentById(userId: number, id: number): Promise<DocumentItem | null> {
  await ensureDBInitialized();
  const db = await getDB();
  const doc = await db.get<DocumentItem>(
    "SELECT * FROM documents WHERE id = ? AND user_id = ?",
    id,
    userId,
  );
  return (doc as DocumentItem | null) ?? null;
}

export async function updateDocument(
  userId: number,
  id: number,
  fields: { title?: string; content?: string; tags?: string },
) {
  await ensureDBInitialized();
  const db = await getDB();
  const now = new Date().toISOString();
  const sets: string[] = [];
  const params: any[] = [];

  if (fields.title !== undefined) {
    sets.push("title = ?");
    params.push(fields.title);
  }
  if (fields.content !== undefined) {
    sets.push("content = ?");
    params.push(fields.content);
  }
  if (fields.tags !== undefined) {
    sets.push("tags = ?");
    params.push(fields.tags);
  }

  if (sets.length === 0) return;

  params.push(now, id, userId);

  const sql = `UPDATE documents SET ${sets.join(", ")}, updated_at = ? WHERE id = ? AND user_id = ?`;
  await db.run(sql, ...params);
}

export async function updateDocumentTitle(userId: number, id: number, title: string) {
  const db = await getDB();
  const now = new Date().toISOString();
  await db.run(
    "UPDATE documents SET title = ?, updated_at = ? WHERE id = ? AND user_id = ?",
    title,
    now,
    id,
    userId,
  );
}

export async function deleteDocument(userId: number, id: number) {
  await ensureDBInitialized();
  const db = await getDB();
  await db.run("DELETE FROM documents WHERE id = ? AND user_id = ?", id, userId);
}


