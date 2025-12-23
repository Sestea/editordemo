"use client";

import { Sparkles } from "lucide-react";

export function SiteLogo() {
  return (
    <div className="flex items-center gap-2">
      <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-br from-zinc-900 to-zinc-700 shadow-sm">
        <Sparkles className="h-5 w-5 text-zinc-50" />
      </div>
      <div className="flex flex-col leading-tight">
        <span className="text-xl font-semibold tracking-tight text-zinc-900">
          EditorOne
        </span>
        <span className="text-xs text-zinc-400">
          轻量级笔记与文档空间
        </span>
      </div>
    </div>
  );
}

export function SiteLogoCompact() {
  return (
    <div className="flex items-center gap-2">
      <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-gradient-to-br from-zinc-900 to-zinc-700 shadow-sm">
        <Sparkles className="h-4 w-4 text-zinc-50" />
      </div>
      <span className="text-sm font-semibold tracking-tight text-zinc-800">
        EditorOne
      </span>
    </div>
  );
}


