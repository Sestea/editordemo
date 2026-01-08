import { getDB, initDB } from "@/lib/db";

export type DocumentItem = {
  id: number;
  user_id: number;
  title: string;
  content: string | null;
  created_at: string;
  updated_at: string;
  tags?: string | null;
  folder_id?: number | null;
};

// 确保数据库表结构已初始化（只初始化一次）
let dbInitialized = false;
function ensureDBInitialized() {
  if (!dbInitialized) {
    initDB();
    dbInitialized = true;
  }
}

export async function listDocuments(userId: number, folderId?: number | null): Promise<DocumentItem[]> {
  ensureDBInitialized();
  const db = getDB();
  if (folderId !== undefined) {
    // 如果指定了 folderId，查询该文件夹下的文档
    // folderId 为 null 时查询未分类文档
    return db.prepare(
      "SELECT * FROM documents WHERE user_id = ? AND folder_id IS ? ORDER BY updated_at DESC"
    ).all(userId, folderId === null ? null : folderId) as DocumentItem[];
  }
  // 查询所有文档
  return db.prepare("SELECT * FROM documents WHERE user_id = ? ORDER BY updated_at DESC").all(userId) as DocumentItem[];
}

export async function createDocument(
  userId: number,
  title: string,
  content: string = "",
  tags: string = "",
  folderId: number | null = null,
): Promise<DocumentItem> {
  ensureDBInitialized();
  const db = getDB();
  const now = new Date().toISOString();
  const result = db.prepare(
    "INSERT INTO documents (user_id, title, content, tags, folder_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
  ).run(userId, title, content, tags || "", folderId, now, now);
  const id = result.lastInsertRowid as number;
  const doc = db.prepare("SELECT * FROM documents WHERE id = ?").get(id) as DocumentItem;
  return doc;
}

export async function getDocumentById(userId: number, id: number): Promise<DocumentItem | null> {
  ensureDBInitialized();
  const db = getDB();
  const doc = db.prepare(
    "SELECT * FROM documents WHERE id = ? AND user_id = ?"
  ).get(id, userId) as DocumentItem | undefined;
  return doc ?? null;
}

export async function updateDocument(
  userId: number,
  id: number,
  fields: { title?: string; content?: string; tags?: string; folder_id?: number | null },
) {
  ensureDBInitialized();
  const db = getDB();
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
  if (fields.folder_id !== undefined) {
    sets.push("folder_id = ?");
    params.push(fields.folder_id);
  }

  if (sets.length === 0) return;

  params.push(now, id, userId);

  const sql = `UPDATE documents SET ${sets.join(", ")}, updated_at = ? WHERE id = ? AND user_id = ?`;
  db.prepare(sql).run(...params);
}

export async function updateDocumentTitle(userId: number, id: number, title: string) {
  const db = getDB();
  const now = new Date().toISOString();
  db.prepare(
    "UPDATE documents SET title = ?, updated_at = ? WHERE id = ? AND user_id = ?"
  ).run(title, now, id, userId);
}

export async function deleteDocument(userId: number, id: number) {
  ensureDBInitialized();
  const db = getDB();
  db.prepare("DELETE FROM documents WHERE id = ? AND user_id = ?").run(id, userId);
}


