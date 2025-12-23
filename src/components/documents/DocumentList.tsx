"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

type DocumentItem = {
  id: number;
  title: string;
  updated_at: string;
};

export function DocumentList() {
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<DocumentItem[]>([]);
  const [creating, setCreating] = useState(false);

  async function fetchDocs() {
    setLoading(true);
    const res = await fetch("/api/documents");
    if (res.ok) {
      const data = await res.json();
      setItems(data.items || []);
    }
    setLoading(false);
  }

  useEffect(() => {
    fetchDocs();
  }, []);

  async function handleCreate() {
    setCreating(true);
    const res = await fetch("/api/documents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "未命名文档" }),
    });
    if (res.ok) {
      await fetchDocs();
    }
    setCreating(false);
  }

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">文档列表</h2>
        <Button size="sm" onClick={handleCreate} disabled={creating}>
          {creating ? "创建中..." : "新建文档"}
        </Button>
      </div>

      {loading ? (
        <div className="text-sm text-zinc-500">加载中…</div>
      ) : items.length === 0 ? (
        <Card className="flex items-center justify-between px-4 py-6">
          <div className="space-y-1">
            <div className="text-sm font-medium">还没有任何文档</div>
            <div className="text-xs text-zinc-500">
              点击右上角「新建文档」开始你的第一篇记录。
            </div>
          </div>
        </Card>
      ) : (
        <div className="space-y-2">
          {items.map((doc) => (
            <Card
              key={doc.id}
              className="flex cursor-pointer items-center justify-between px-4 py-3 transition hover:bg-zinc-50"
              onClick={() => {
                // 预留：将来可跳转到 /docs/[id]
              }}
            >
              <div>
                <div className="text-sm font-medium">{doc.title || "未命名文档"}</div>
                <div className="mt-1 text-xs text-zinc-500">
                  最近更新：{new Date(doc.updated_at).toLocaleString()}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}




