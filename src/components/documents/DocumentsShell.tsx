"use client";

import { useEffect, useRef, useState } from "react";
import { signOut } from "next-auth/react";
import { Trash2, FileText } from "lucide-react";
import dynamic from "next/dynamic";
import { Button } from "@/components/ui/button";
import { SiteLogoCompact } from "@/components/SiteLogo";

type DocumentItem = {
  id: number;
  title: string;
  updated_at: string;
  content?: string | null;
  tags?: string | null;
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
  const [creating, setCreating] = useState(false);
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

  const activeDoc = items.find((d) => d.id === activeId) ?? null;
  const userInitial = (user?.username || "U").charAt(0).toUpperCase();

  async function fetchDocs() {
    setLoading(true);
    const res = await fetch("/api/documents");
    if (res.ok) {
      const data = await res.json();
      const list = data.items || [];
      setItems(list);
      if (list.length > 0 && !activeId) {
        setActiveId(list[0].id);
      }
    }
    setLoading(false);
  }

  useEffect(() => {
    fetchDocs();
  }, []);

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

  async function handleCreate() {
    setCreating(true);
    const res = await fetch("/api/documents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "未命名文档" }),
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
      <aside className="flex w-64 flex-col border-r bg-white p-3">
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="mb-3 flex items-center justify-between">
            <SiteLogoCompact />
            <Button size="sm" className="h-7 px-2 text-xs" onClick={handleCreate} disabled={creating}>
              {creating ? "创建中…" : "新建"}
            </Button>
          </div>

          {loading ? (
            <div className="text-xs text-zinc-500">加载中…</div>
          ) : items.length === 0 ? (
            <div className="rounded-md bg-zinc-50 p-3 text-xs text-zinc-500">
              还没有文档，点击右上角「新建」开始。
            </div>
          ) : (
            <div className="flex-1 space-y-1 overflow-auto pr-1 text-sm">
              {items.map((doc) => {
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
                      onClick={() => handleDelete(doc.id)}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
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
      </aside>

      {/* 右侧编辑区域 */}
      <section className="flex-1 p-4">
        {activeDoc ? (
          <div className="flex h-full flex-col">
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
            <div className="h-px w-full bg-zinc-100" />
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
            <div className="mt-3 flex flex-1 min-h-0 overflow-hidden rounded-md bg-zinc-50 text-sm">
              <div className="flex flex-1 min-h-0" data-color-mode="light">
                <MDEditorWrapper value={editorContent} onChange={setEditorContent} />
              </div>
            </div>
          </div>
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-sm text-zinc-500">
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

