"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { signOut } from "next-auth/react";
import { Trash2, FileText, Folder, Plus, FolderPlus, Move, Pen, Pencil } from "lucide-react";
import dynamic from "next/dynamic";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SiteLogoCompact } from "@/components/SiteLogo";

type DocumentItem = {
  id: number;
  title: string;
  updated_at: string;
  content?: string | null;
  tags?: string | null;
  folder_id?: number | null;
};

type FolderItem = {
  id: number;
  name: string;
  created_at: string;
};

type DocumentsShellProps = {
  user: {
    id: string;
    username?: string;
  };
};

export function DocumentsShell({ user }: DocumentsShellProps) {
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<DocumentItem[]>([]);
  const [folders, setFolders] = useState<FolderItem[]>([]);
  const [creating, setCreating] = useState(false);
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [editorTitle, setEditorTitle] = useState("");
  const [editorContent, setEditorContent] = useState("");
  const [editorTags, setEditorTags] = useState("");
  const [isAddingTag, setIsAddingTag] = useState(false);
  const [newTagInput, setNewTagInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [loadingDoc, setLoadingDoc] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [lastDeleted, setLastDeleted] = useState<
    { title: string; content: string | null } | null
  >(null);
  const [showUndo, setShowUndo] = useState(false);
  const undoTimerRef = useRef<number | null>(null);
  const [folderToDelete, setFolderToDelete] = useState<FolderItem | null>(null);
  const [showCreateFolderDialog, setShowCreateFolderDialog] = useState(false);
  const [newFolderNameInput, setNewFolderNameInput] = useState("");
  const [showMoveDialog, setShowMoveDialog] = useState(false);
  const [docToMove, setDocToMove] = useState<DocumentItem | null>(null);
  const [showRenameFolderDialog, setShowRenameFolderDialog] = useState(false);
  const [folderToRename, setFolderToRename] = useState<FolderItem | null>(null);
  const [renameFolderNameInput, setRenameFolderNameInput] = useState("");

  // 侧栏宽度状态（始终从默认值开始，避免 hydration 错误）
  const [sidebarWidth, setSidebarWidth] = useState(256);
  const [isResizing, setIsResizing] = useState(false);
  const sidebarRef = useRef<HTMLDivElement>(null);
  const resizeStartX = useRef<number>(0);
  const resizeStartWidth = useRef<number>(256);

  const activeDoc = items.find((d) => d.id === activeId) ?? null;
  const userInitial = (user?.username || "U").charAt(0).toUpperCase();

  const fetchDocs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/documents");
      if (res.ok) {
        const data = await res.json();
        const list = data.items || [];
        setItems(list);
        // 只在初始加载且没有选中文档时才自动选择第一个
        if (list.length > 0) {
          setActiveId(prev => prev || list[0].id);
        }
      }
    } catch (error) {
      console.error("Failed to fetch documents:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchFolders = useCallback(async () => {
    try {
      const res = await fetch("/api/folders");
      if (res.ok) {
        const data = await res.json();
        setFolders(data.items || []);
      }
    } catch (error) {
      console.error("Failed to fetch folders:", error);
    }
  }, []);

  useEffect(() => {
    fetchDocs();
    fetchFolders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // 只在挂载时执行一次

  // 客户端挂载后从 localStorage 读取侧栏宽度（避免 hydration 错误）
  useEffect(() => {
    const saved = localStorage.getItem("sidebarWidth");
    if (saved) {
      const width = parseInt(saved, 10);
      if (!isNaN(width) && width >= 200 && width <= 500) {
        setSidebarWidth(width);
        resizeStartWidth.current = width;
      }
    }
  }, []); // 只在挂载时执行一次

  // 保存侧栏宽度到 localStorage
  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("sidebarWidth", sidebarWidth.toString());
    }
  }, [sidebarWidth]);

  // 拖拽调整宽度
  useEffect(() => {
    if (!isResizing) return;

    function handleMouseMove(e: MouseEvent) {
      const diff = e.clientX - resizeStartX.current;
      const newWidth = Math.max(200, Math.min(500, resizeStartWidth.current + diff));
      setSidebarWidth(newWidth);
    }

    function handleMouseUp() {
      setIsResizing(false);
    }

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
  }, [isResizing]);

  function handleResizeStart(e: React.MouseEvent) {
    e.preventDefault();
    setIsResizing(true);
    resizeStartX.current = e.clientX;
    resizeStartWidth.current = sidebarWidth;
  }

  // 选中文档后，加载文档内容
  useEffect(() => {
    if (!activeId) return;

    async function loadDoc() {
      setLoadingDoc(true);
      try {
        const res = await fetch(`/api/documents/${activeId}`);
        if (res.ok) {
          const doc = (await res.json()) as {
            title: string;
            content: string | null;
            tags?: string | null;
          };
          setEditorTitle(doc.title || "");
          setEditorContent(doc.content || "");
          setEditorTags(doc.tags || "");
        }
      } finally {
        setLoadingDoc(false);
        setSaveError(null);
      }
    }

    loadDoc();
  }, [activeId]);

  // 简单的防抖自动保存
  useEffect(() => {
    if (!activeId) return;
    const handle = setTimeout(async () => {
      setSaving(true);
      setSaveError(null);
      try {
        await fetch(`/api/documents/${activeId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: editorTitle || "未命名文档",
            content: editorContent,
            tags: editorTags,
          }),
        });
        setLastSavedAt(new Date().toLocaleString());
      } catch (e) {
        setSaveError("自动保存失败，请检查网络。");
      } finally {
        setSaving(false);
      }
    }, 600);

    return () => clearTimeout(handle);
  }, [activeId, editorTitle, editorContent, editorTags]);

  async function handleCreate(folderId: number | null = null) {
    setCreating(true);
    const res = await fetch("/api/documents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "未命名文档", folder_id: folderId }),
    });
    if (res.ok) {
      const doc = (await res.json()) as DocumentItem;
      // 新建的文档插入到列表最上方
      setItems((prev) => [doc, ...prev]);
      setActiveId(doc.id);
      setEditorTitle(doc.title || "");
      setEditorContent(doc.content ?? "");
      setEditorTags(doc.tags ?? "");
    }
    setCreating(false);
  }

  function handleCreateFolder() {
    setNewFolderNameInput("");
    setShowCreateFolderDialog(true);
  }

  async function handleConfirmCreateFolder() {
    const name = newFolderNameInput.trim();
    if (!name) {
      return;
    }
    setCreatingFolder(true);
    const res = await fetch("/api/folders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    if (res.ok) {
      const folder = (await res.json()) as FolderItem;
      setFolders((prev) => [...prev, folder]);
      setShowCreateFolderDialog(false);
      setNewFolderNameInput("");
    }
    setCreatingFolder(false);
  }

  async function handleDeleteFolder() {
    if (!folderToDelete) return;
    const res = await fetch(`/api/folders/${folderToDelete.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      const deletedFolderId = folderToDelete.id;
      setFolders((prev) => prev.filter((f) => f.id !== deletedFolderId));
      // 移除该文件夹下的文档
      setItems((prev) => prev.filter((doc) => doc.folder_id !== deletedFolderId));
    }
    setFolderToDelete(null);
  }

  function handleMoveDocument(doc: DocumentItem) {
    setDocToMove(doc);
    setShowMoveDialog(true);
  }

  async function handleConfirmMove(folderId: number | null) {
    if (!docToMove) return;
    const res = await fetch(`/api/documents/${docToMove.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ folder_id: folderId }),
    });
    if (res.ok) {
      // 更新本地状态
      setItems((prev) =>
        prev.map((doc) => (doc.id === docToMove.id ? { ...doc, folder_id: folderId } : doc))
      );
      setShowMoveDialog(false);
      setDocToMove(null);
    }
  }

  function handleRenameFolder(folder: FolderItem) {
    setFolderToRename(folder);
    setRenameFolderNameInput(folder.name);
    setShowRenameFolderDialog(true);
  }

  async function handleConfirmRenameFolder() {
    if (!folderToRename || !renameFolderNameInput.trim()) {
      return;
    }
    const res = await fetch(`/api/folders/${folderToRename.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: renameFolderNameInput.trim() }),
    });
    if (res.ok) {
      const updatedFolder = (await res.json()) as FolderItem;
      setFolders((prev) =>
        prev.map((f) => (f.id === updatedFolder.id ? updatedFolder : f))
      );
      setShowRenameFolderDialog(false);
      setFolderToRename(null);
      setRenameFolderNameInput("");
    }
  }

  async function handleDelete(id: number) {
    // 先读取文档内容，用于撤销时恢复
    let deletedTitle = "";
    let deletedContent: string | null = "";
    try {
      const resDoc = await fetch(`/api/documents/${id}`);
      if (resDoc.ok) {
        const doc = (await resDoc.json()) as { title: string; content: string | null };
        deletedTitle = doc.title || "未命名文档";
        deletedContent = doc.content ?? "";
      }
    } catch {
      // ignore
    }

    const res = await fetch(`/api/documents/${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setItems((prev) => prev.filter((d) => d.id !== id));
      if (activeId === id) {
        // 如果当前高亮的是被删除的文档，先清空高亮，避免高亮在不同文档之间闪动
        setActiveId(null);
        setEditorTitle("");
        setEditorContent("");
      }

      if (undoTimerRef.current) {
        window.clearTimeout(undoTimerRef.current);
      }
      setLastDeleted({ title: deletedTitle, content: deletedContent });
      setShowUndo(true);
      undoTimerRef.current = window.setTimeout(() => {
        setShowUndo(false);
        setLastDeleted(null);
        undoTimerRef.current = null;
      }, 5000);
    }
  }

  async function handleUndo() {
    if (!lastDeleted) return;
    if (undoTimerRef.current) {
      window.clearTimeout(undoTimerRef.current);
      undoTimerRef.current = null;
    }

    const res = await fetch("/api/documents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: lastDeleted.title,
        content: lastDeleted.content ?? "",
      }),
    });
    if (res.ok) {
      const doc = (await res.json()) as DocumentItem;
      setItems((prev) => [doc, ...prev]);
      setActiveId(doc.id);
      setEditorTitle(doc.title || "");
      setEditorContent(doc.content ?? "");
      setEditorTags(doc.tags ?? "");
    }

    setShowUndo(false);
    setLastDeleted(null);
  }

  const tagList = editorTags
    .split(",")
    .map((t) => t.trim())
    .filter((t) => t.length > 0);

  function startAddTag() {
    if (!activeId) return;
    setIsAddingTag(true);
    setNewTagInput("");
  }

  async function commitNewTag() {
    if (!activeId) {
      setIsAddingTag(false);
      setNewTagInput("");
      return;
    }
    const clean = newTagInput.trim().replace(/,/g, "");
    if (!clean) {
      setIsAddingTag(false);
      setNewTagInput("");
      return;
    }
    const next = Array.from(new Set([...tagList, clean]));
    const tagsStr = next.join(",");
    setEditorTags(tagsStr);
    setItems((prev) =>
      prev.map((d) => (d.id === activeId ? { ...d, tags: tagsStr } : d)),
    );
    setIsAddingTag(false);
    setNewTagInput("");
    try {
      await fetch(`/api/documents/${activeId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editorTitle || "未命名文档",
          content: editorContent,
          tags: tagsStr,
        }),
      });
    } catch {
      // ignore, 自动保存还会再尝试
    }
  }

  async function handleRemoveTag(tag: string) {
    if (!activeId) return;
    const next = tagList.filter((t) => t !== tag);
    const tagsStr = next.join(",");
    setEditorTags(tagsStr);
    setItems((prev) =>
      prev.map((d) => (d.id === activeId ? { ...d, tags: tagsStr } : d)),
    );
    try {
      await fetch(`/api/documents/${activeId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editorTitle || "未命名文档",
          content: editorContent,
          tags: tagsStr,
        }),
      });
    } catch {
      // ignore
    }
  }

  return (
    <div className="flex h-full gap-0">
      {/* 左侧文档侧栏 */}
      <aside
        ref={sidebarRef}
        className="flex flex-col border-r bg-white p-3 relative"
        style={{ width: `${sidebarWidth}px`, minWidth: "200px", maxWidth: "500px" }}
      >
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="mb-3 flex items-center justify-between">
            <SiteLogoCompact />
            <div className="flex items-center gap-1">
              <Button
                size="sm"
                variant="ghost"
                className="h-7 w-7 p-0 border border-zinc-200"
                onClick={handleCreateFolder}
                disabled={creatingFolder}
                title="新建文件夹"
              >
                <FolderPlus className="h-4 w-4" />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="h-7 w-7 p-0 border border-zinc-200"
                onClick={() => handleCreate(null)}
                disabled={creating}
                title="新建文档"
              >
                <Pen className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {loading ? (
            <div className="text-xs text-zinc-500">加载中…</div>
          ) : items.length === 0 && folders.length === 0 ? (
            <div className="rounded-md bg-zinc-50 p-3 text-xs text-zinc-500">
              还没有文档，点击右上角「新建」开始。
            </div>
          ) : (
            <div className="flex-1 space-y-2 overflow-auto pr-1 text-sm">
              {/* 未分类文档 */}
              {(() => {
                const uncategorizedDocs = items.filter((doc) => doc.folder_id === null || doc.folder_id === undefined);
                if (uncategorizedDocs.length > 0) {
                  return (
                    <div className="space-y-1">
                      <div className="flex items-center gap-1 px-1 py-0.5 text-[11px] font-medium text-zinc-500">
                        <Folder className="h-3 w-3" />
                        <span>未分类</span>
                      </div>
                      {uncategorizedDocs.map((doc) => {
                        const active = doc.id === activeDoc?.id;
                        return (
                          <div
                            key={doc.id}
                            className={`group flex w-full items-center gap-1 rounded-md px-1 py-1 text-xs transition ${
                              active
                                ? "bg-zinc-900 text-zinc-50"
                                : "text-zinc-700 hover:bg-zinc-100"
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => setActiveId(doc.id)}
                              className="flex flex-1 min-w-0 items-center gap-2 text-left"
                            >
                              <span
                                className={`flex h-6 w-6 items-center justify-center rounded-md ${
                                  active
                                    ? "bg-zinc-50/10 text-zinc-300"
                                    : "bg-zinc-900/5 text-zinc-500 group-hover:bg-zinc-900/10 group-hover:text-zinc-600"
                                }`}
                              >
                                <FileText className="h-3.5 w-3.5" />
                              </span>
                              <span className="block flex-1 min-w-0 truncate text-[13px] font-medium">
                                {doc.title || "未命名文档"}
                              </span>
                            </button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              className={`invisible h-6 w-6 flex-shrink-0 group-hover:visible ${
                                active
                                  ? "!text-zinc-50 hover:bg-zinc-700 hover:!text-zinc-50 focus-visible:!text-zinc-50"
                                  : "text-zinc-500 hover:bg-zinc-200 hover:text-zinc-600"
                              }`}
                              onClick={() => handleMoveDocument(doc)}
                              title="移动文档"
                            >
                              <Move className="h-3 w-3" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              className={`invisible h-6 w-6 flex-shrink-0 group-hover:visible ${
                                active
                                  ? "!text-zinc-50 hover:bg-zinc-700 hover:!text-red-400 focus-visible:!text-zinc-50"
                                  : "text-zinc-500 hover:bg-zinc-200 hover:text-red-500"
                              }`}
                              onClick={() => handleDelete(doc.id)}
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        );
                      })}
                    </div>
                  );
                }
                return null;
              })()}

              {/* 文件夹列表 */}
              {folders.map((folder) => {
                const folderDocs = items.filter((doc) => doc.folder_id === folder.id);
                return (
                  <div key={folder.id} className="space-y-1">
                    <div className="group flex items-center gap-1 px-1 py-0.5 text-[11px] font-medium text-zinc-500">
                      <Folder className="h-3 w-3" />
                      <span className="flex-1 truncate">{folder.name}</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        className="invisible h-5 w-5 p-0 group-hover:visible text-zinc-400 hover:text-zinc-600"
                        onClick={() => handleCreate(folder.id)}
                        disabled={creating}
                        title="在此文件夹内新建文档"
                      >
                        <Plus className="h-3 w-3" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        className="invisible h-5 w-5 p-0 group-hover:visible text-zinc-400 hover:text-zinc-600"
                        onClick={() => handleRenameFolder(folder)}
                        title="重命名文件夹"
                      >
                        <Pencil className="h-3 w-3" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        className="invisible h-5 w-5 p-0 group-hover:visible text-zinc-400 hover:text-red-500"
                        onClick={() => setFolderToDelete(folder)}
                        title="删除文件夹"
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                    {folderDocs.map((doc) => {
                      const active = doc.id === activeDoc?.id;
                      return (
                        <div
                          key={doc.id}
                          className={`group flex w-full items-center gap-1 rounded-md px-1 py-1 text-xs transition ${
                            active
                              ? "bg-zinc-900 text-zinc-50"
                              : "text-zinc-700 hover:bg-zinc-100"
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => setActiveId(doc.id)}
                            className="flex flex-1 min-w-0 items-center gap-2 text-left"
                          >
                            <span
                              className={`flex h-6 w-6 items-center justify-center rounded-md ${
                                active
                                  ? "bg-zinc-50/10 text-zinc-300"
                                  : "bg-zinc-900/5 text-zinc-500 group-hover:bg-zinc-900/10 group-hover:text-zinc-600"
                              }`}
                            >
                              <FileText className="h-3.5 w-3.5" />
                            </span>
                            <span className="block flex-1 min-w-0 truncate text-[13px] font-medium">
                              {doc.title || "未命名文档"}
                            </span>
                          </button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            className={`invisible h-6 w-6 flex-shrink-0 group-hover:visible ${
                              active
                                ? "!text-zinc-50 hover:bg-zinc-700 hover:!text-zinc-50 focus-visible:!text-zinc-50"
                                : "text-zinc-500 hover:bg-zinc-200 hover:text-zinc-600"
                            }`}
                            onClick={() => handleMoveDocument(doc)}
                            title="移动文档"
                          >
                            <Move className="h-3 w-3" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            className={`invisible h-6 w-6 flex-shrink-0 group-hover:visible ${
                              active
                                ? "!text-zinc-50 hover:bg-zinc-700 hover:!text-red-400 focus-visible:!text-zinc-50"
                                : "text-zinc-500 hover:bg-zinc-200 hover:text-red-500"
                            }`}
                            onClick={() => handleDelete(doc.id)}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="mt-3 border-t pt-3 text-xs text-zinc-600">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-zinc-900/5 text-[11px] font-medium text-zinc-600">
                {userInitial}
              </div>
              <span className="truncate max-w-[96px]">
                {user?.username || "未命名用户"}
              </span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-[11px] text-zinc-500 hover:text-red-500"
              onClick={() => signOut({ callbackUrl: "/login" })}
            >
              退出
            </Button>
          </div>
        </div>
        {/* 拖拽手柄 */}
        <div
          className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-zinc-300 transition-colors"
          onMouseDown={handleResizeStart}
        />
      </aside>

      {/* 右侧编辑区域 */}
      <section className="relative flex-1 p-4 overflow-hidden">
        {/* 背景层 */}
        <div className="absolute inset-0 bg-gradient-to-br from-zinc-50 via-white to-zinc-100" />
        <div className="absolute inset-0 opacity-30" style={{
          backgroundImage: `radial-gradient(circle at 20% 50%, rgba(120, 119, 198, 0.1) 0%, transparent 50%),
                           radial-gradient(circle at 80% 80%, rgba(255, 119, 198, 0.1) 0%, transparent 50%),
                           radial-gradient(circle at 40% 20%, rgba(99, 102, 241, 0.1) 0%, transparent 50%)`,
        }} />
        {activeDoc ? (
          <div className="relative flex h-full flex-col z-10">
            <input
              className="mb-3 w-full border-none bg-transparent text-xl font-semibold outline-none placeholder:text-zinc-400"
              placeholder="未命名文档"
              value={editorTitle}
              onChange={(e) => {
                const value = e.target.value;
                setEditorTitle(value);
                if (activeId) {
                  setItems((prev) =>
                    prev.map((d) =>
                      d.id === activeId ? { ...d, title: value || "未命名文档" } : d,
                    ),
                  );
                }
              }}
            />
            <div className="h-px w-full bg-black/7" />
            <div className="mt-2 flex flex-col gap-2 text-xs text-zinc-500">
              <div className="flex items-center justify-between">
                <span>
                  {loadingDoc
                    ? "正在加载文档内容…"
                    : saving
                    ? "正在自动保存…"
                    : saveError
                    ? saveError
                    : lastSavedAt
                    ? `${lastSavedAt} 已自动保存`
                    : "已自动保存"}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1">
                {tagList.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => handleRemoveTag(tag)}
                    className="flex items-center gap-1 rounded-full bg-zinc-900/5 px-2 py-0.5 text-[11px] text-zinc-600 hover:bg-zinc-900/10"
                  >
                    <span>#{tag}</span>
                    <span className="text-zinc-400">×</span>
                  </button>
                ))}
                {isAddingTag ? (
                  <input
                    type="text"
                    value={newTagInput}
                    autoFocus
                    onChange={(e) => setNewTagInput(e.target.value)}
                    onBlur={commitNewTag}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        commitNewTag();
                      } else if (e.key === "Escape") {
                        setIsAddingTag(false);
                        setNewTagInput("");
                      }
                    }}
                    className="h-6 rounded-full bg-zinc-900/5 px-2 py-0 text-[11px] text-zinc-700 outline-none border-none placeholder:text-zinc-400"
                    placeholder="输入标签后回车"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={startAddTag}
                    className="rounded-full bg-transparent px-2 py-0.5 text-[11px] text-zinc-400 hover:bg-zinc-900/5 hover:text-zinc-600"
                  >
                    + 标签
                  </button>
                )}
              </div>
            </div>
            <div className="mt-3 flex flex-1 min-h-0 overflow-hidden rounded-md text-sm backdrop-blur-md bg-white/70 border border-white/50 shadow-lg">
              <div className="flex flex-1 min-h-0" data-color-mode="light">
                <MDEditorWrapper value={editorContent} onChange={setEditorContent} />
              </div>
            </div>
          </div>
        ) : (
          <div className="relative flex h-full flex-col items-center justify-center gap-2 text-sm text-zinc-500 z-10">
            <div className="text-base font-medium text-zinc-700">
              选择左侧的文档，或者新建一个文档开始编辑
            </div>
          </div>
        )}
      </section>
      {showUndo && lastDeleted && (
        <div className="pointer-events-auto fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-full bg-zinc-900 px-4 py-2 text-sm text-zinc-50 shadow-lg">
          <span>已删除「{lastDeleted.title || "未命名文档"}」</span>
          <Button
            size="sm"
            variant="ghost"
            className="h-7 px-2 text-xs text-zinc-100 hover:bg-zinc-800 hover:text-zinc-100 focus-visible:text-zinc-100 active:text-zinc-100"
            onClick={handleUndo}
          >
            撤销
          </Button>
        </div>
      )}

      {/* 文件夹删除确认对话框 */}
      {folderToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl">
            <h3 className="mb-4 text-lg font-semibold text-zinc-900">确认删除文件夹</h3>
            <p className="mb-6 text-sm text-zinc-600">
              确定要删除文件夹「<span className="font-medium">{folderToDelete.name}</span>」吗？
              <br />
              文件夹内的文档将移动到「未分类」。
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setFolderToDelete(null)}>
                取消
              </Button>
              <Button variant="destructive" onClick={handleDeleteFolder}>
                删除
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* 创建文件夹对话框 */}
      {showCreateFolderDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl">
            <h3 className="mb-4 text-lg font-semibold text-zinc-900">新建文件夹</h3>
            <div className="mb-6">
              <Input
                type="text"
                placeholder="输入文件夹名称"
                value={newFolderNameInput}
                onChange={(e) => setNewFolderNameInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && newFolderNameInput.trim()) {
                    handleConfirmCreateFolder();
                  } else if (e.key === "Escape") {
                    setShowCreateFolderDialog(false);
                    setNewFolderNameInput("");
                  }
                }}
                autoFocus
                className="w-full"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button
                variant="ghost"
                onClick={() => {
                  setShowCreateFolderDialog(false);
                  setNewFolderNameInput("");
                }}
              >
                取消
              </Button>
              <Button
                onClick={handleConfirmCreateFolder}
                disabled={!newFolderNameInput.trim() || creatingFolder}
              >
                {creatingFolder ? "创建中..." : "创建"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* 移动文档对话框 */}
      {showMoveDialog && docToMove && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl">
            <h3 className="mb-4 text-lg font-semibold text-zinc-900">移动文档</h3>
            <p className="mb-4 text-sm text-zinc-600">
              选择要将「<span className="font-medium">{docToMove.title || "未命名文档"}</span>」移动到的文件夹：
            </p>
            <div className="mb-6 max-h-64 space-y-1 overflow-y-auto">
              {/* 未分类选项 */}
              <button
                type="button"
                onClick={() => handleConfirmMove(null)}
                className={`w-full rounded-md px-3 py-2 text-left text-sm transition ${
                  docToMove.folder_id === null || docToMove.folder_id === undefined
                    ? "bg-zinc-100 text-zinc-900"
                    : "text-zinc-700 hover:bg-zinc-50"
                }`}
              >
                <div className="flex items-center gap-2">
                  <Folder className="h-4 w-4" />
                  <span>未分类</span>
                </div>
              </button>
              {/* 文件夹列表 */}
              {folders.map((folder) => (
                <button
                  key={folder.id}
                  type="button"
                  onClick={() => handleConfirmMove(folder.id)}
                  className={`w-full rounded-md px-3 py-2 text-left text-sm transition ${
                    docToMove.folder_id === folder.id
                      ? "bg-zinc-100 text-zinc-900"
                      : "text-zinc-700 hover:bg-zinc-50"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Folder className="h-4 w-4" />
                    <span>{folder.name}</span>
                  </div>
                </button>
              ))}
            </div>
            <div className="flex justify-end gap-2">
              <Button
                variant="ghost"
                onClick={() => {
                  setShowMoveDialog(false);
                  setDocToMove(null);
                }}
              >
                取消
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* 重命名文件夹对话框 */}
      {showRenameFolderDialog && folderToRename && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl">
            <h3 className="mb-4 text-lg font-semibold text-zinc-900">重命名文件夹</h3>
            <div className="mb-6">
              <Input
                type="text"
                placeholder="输入文件夹名称"
                value={renameFolderNameInput}
                onChange={(e) => setRenameFolderNameInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && renameFolderNameInput.trim()) {
                    handleConfirmRenameFolder();
                  } else if (e.key === "Escape") {
                    setShowRenameFolderDialog(false);
                    setFolderToRename(null);
                    setRenameFolderNameInput("");
                  }
                }}
                autoFocus
                className="w-full"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button
                variant="ghost"
                onClick={() => {
                  setShowRenameFolderDialog(false);
                  setFolderToRename(null);
                  setRenameFolderNameInput("");
                }}
              >
                取消
              </Button>
              <Button
                onClick={handleConfirmRenameFolder}
                disabled={!renameFolderNameInput.trim()}
              >
                确定
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
type MDEditorWrapperProps = {
  value: string;
  onChange: (value: string) => void;
};

const MDEditor = dynamic(() => import("@uiw/react-md-editor"), {
  ssr: false,
});

function MDEditorWrapper({ value, onChange }: MDEditorWrapperProps) {
  return (
    <div className="flex flex-1 min-h-0 flex-col">
      <MDEditor
        value={value}
        onChange={(v) => onChange(v || "")}
        preview="live"
        height={"100%"}
        visibleDragbar={false}
        style={{ fontSize: 14 }}
      />
    </div>
  );
}

