import { getDB, initDB } from "@/lib/db";

export type FolderItem = {
  id: number;
  user_id: number;
  name: string;
  created_at: string;
};

// 确保数据库表结构已初始化（只初始化一次）
let dbInitialized = false;
function ensureDBInitialized() {
  if (!dbInitialized) {
    initDB();
    dbInitialized = true;
  }
}

export async function listFolders(userId: number): Promise<FolderItem[]> {
  ensureDBInitialized();
  const db = getDB();
  return db.prepare(
    "SELECT * FROM folders WHERE user_id = ? ORDER BY created_at ASC"
  ).all(userId) as FolderItem[];
}

export async function createFolder(userId: number, name: string): Promise<FolderItem> {
  ensureDBInitialized();
  const db = getDB();
  const now = new Date().toISOString();
  const result = db.prepare(
    "INSERT INTO folders (user_id, name, created_at) VALUES (?, ?, ?)"
  ).run(userId, name, now);
  const id = result.lastInsertRowid as number;
  const folder = db.prepare("SELECT * FROM folders WHERE id = ?").get(id) as FolderItem;
  return folder;
}

export async function deleteFolder(userId: number, id: number) {
  ensureDBInitialized();
  const db = getDB();
  // 删除文件夹前，将该文件夹下的文档移到未分类（folder_id = NULL）
  db.prepare("UPDATE documents SET folder_id = NULL WHERE folder_id = ? AND user_id = ?").run(id, userId);
  // 删除文件夹
  db.prepare("DELETE FROM folders WHERE id = ? AND user_id = ?").run(id, userId);
}

export async function updateFolder(userId: number, id: number, name: string): Promise<FolderItem> {
  ensureDBInitialized();
  const db = getDB();
  db.prepare("UPDATE folders SET name = ? WHERE id = ? AND user_id = ?").run(name, id, userId);
  const folder = db.prepare("SELECT * FROM folders WHERE id = ?").get(id) as FolderItem;
  return folder;
}

export async function getFolderById(userId: number, id: number): Promise<FolderItem | null> {
  ensureDBInitialized();
  const db = getDB();
  const folder = db.prepare(
    "SELECT * FROM folders WHERE id = ? AND user_id = ?"
  ).get(id, userId) as FolderItem | undefined;
  return folder ?? null;
}

