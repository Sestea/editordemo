import { getDB, initDB } from "@/lib/db";

export type FolderItem = {
  id: number;
  user_id: number;
  name: string;
  created_at: string;
};

// 确保数据库表结构已初始化（只初始化一次）
let dbInitialized = false;
async function ensureDBInitialized() {
  if (!dbInitialized) {
    await initDB();
    dbInitialized = true;
  }
}

export async function listFolders(userId: number): Promise<FolderItem[]> {
  await ensureDBInitialized();
  const db = await getDB();
  return db.all<FolderItem[]>(
    "SELECT * FROM folders WHERE user_id = ? ORDER BY created_at ASC",
    userId
  );
}

export async function createFolder(userId: number, name: string): Promise<FolderItem> {
  await ensureDBInitialized();
  const db = await getDB();
  const now = new Date().toISOString();
  const result = await db.run(
    "INSERT INTO folders (user_id, name, created_at) VALUES (?, ?, ?)",
    userId,
    name,
    now
  );
  const id = result.lastID as number;
  const folder = await db.get<FolderItem>("SELECT * FROM folders WHERE id = ?", id);
  // @ts-expect-error sqlite typings
  return folder;
}

export async function deleteFolder(userId: number, id: number) {
  await ensureDBInitialized();
  const db = await getDB();
  // 删除文件夹前，将该文件夹下的文档移到未分类（folder_id = NULL）
  await db.run("UPDATE documents SET folder_id = NULL WHERE folder_id = ? AND user_id = ?", id, userId);
  // 删除文件夹
  await db.run("DELETE FROM folders WHERE id = ? AND user_id = ?", id, userId);
}

export async function updateFolder(userId: number, id: number, name: string): Promise<FolderItem> {
  await ensureDBInitialized();
  const db = await getDB();
  await db.run("UPDATE folders SET name = ? WHERE id = ? AND user_id = ?", name, id, userId);
  const folder = await db.get<FolderItem>("SELECT * FROM folders WHERE id = ?", id);
  // @ts-expect-error sqlite typings
  return folder;
}

export async function getFolderById(userId: number, id: number): Promise<FolderItem | null> {
  await ensureDBInitialized();
  const db = await getDB();
  const folder = await db.get<FolderItem>(
    "SELECT * FROM folders WHERE id = ? AND user_id = ?",
    id,
    userId
  );
  return (folder as FolderItem | null) ?? null;
}

