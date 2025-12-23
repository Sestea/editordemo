# EditorOne 代码实现教程

本教程将详细解释 EditorOne 项目的代码实现原理，帮助你理解每个功能是如何工作的。

## 📚 目录

1. [项目架构概览](#项目架构概览)
2. [认证系统实现](#认证系统实现)
3. [数据库设计与操作](#数据库设计与操作)
4. [文档管理功能](#文档管理功能)
5. [编辑器集成](#编辑器集成)
6. [UI 组件与交互](#ui-组件与交互)
7. [状态管理与数据流](#状态管理与数据流)
8. [高级功能实现](#高级功能实现)

---

## 项目架构概览

### 技术栈选择的原因

- **Next.js App Router**: 提供服务器组件和客户端组件的混合渲染，API 路由与页面路由统一管理
- **SQLite**: 轻量级本地数据库，无需额外服务，适合个人项目
- **NextAuth.js**: 处理认证逻辑，JWT 策略适合无状态 API
- **@uiw/react-md-editor**: 功能完整的 Markdown 编辑器，支持实时预览

### 文件结构说明

```
src/
├── app/                    # Next.js App Router
│   ├── api/               # API 路由（后端逻辑）
│   ├── login/             # 登录页面
│   ├── register/          # 注册页面
│   └── page.tsx           # 主页面（文档编辑器）
├── components/            # React 组件
│   ├── auth/             # 认证相关组件
│   ├── documents/        # 文档管理组件
│   └── ui/               # 基础 UI 组件（shadcn/ui）
└── lib/                   # 工具函数和业务逻辑
    ├── db.ts             # 数据库连接
    ├── documents.ts      # 文档数据访问层
    └── user.ts           # 用户数据访问层
```

---

## 认证系统实现

### 1. 用户注册流程

**文件**: `src/app/api/register/route.ts`

```typescript
// 1. 接收 POST 请求
export async function POST(req: NextRequest) {
  // 2. 从请求体获取用户名和密码
  const { username, password } = await req.json();
  
  // 3. 调用 createUser 创建用户（密码会被 bcrypt 加密）
  await createUser(username, password);
  
  // 4. 返回成功响应
  return NextResponse.json({ ok: true }, { status: 201 });
}
```

**关键点**:
- `bcrypt.hash(password, 10)`: 使用 bcrypt 加密密码，10 是加密轮数（越高越安全但越慢）
- 密码永远不会以明文形式存储或传输

### 2. 用户登录流程

**文件**: `src/app/api/auth/[...nextauth]/route.ts`

```typescript
// NextAuth 配置
export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      // 1. 定义登录表单字段
      credentials: {
        username: { label: "Username", type: "text" },
        password: { label: "Password", type: "password" }
      },
      // 2. 验证用户凭证
      authorize: async (credentials) => {
        // 3. 调用 validateUser 验证用户名和密码
        const user = await validateUser(
          credentials.username, 
          credentials.password
        );
        // 4. 如果验证成功，返回用户信息（会被编码到 JWT 中）
        if (user) {
          return { id: user.id + '', username: user.username };
        }
        return null; // 验证失败
      }
    })
  ],
  session: {
    strategy: 'jwt' // 使用 JWT 而不是数据库会话
  }
};
```

**登录验证过程** (`src/lib/user.ts`):

```typescript
export async function validateUser(username: string, password: string) {
  // 1. 从数据库查找用户
  const user = await findUser(username);
  if (!user) return null;
  
  // 2. 使用 bcrypt.compare 比较明文密码和哈希密码
  const valid = await bcrypt.compare(password, user.password);
  
  // 3. 返回用户对象或 null
  return valid ? user : null;
}
```

**为什么使用 JWT**:
- 无状态：服务器不需要存储会话信息
- 可扩展：适合分布式系统
- 性能：不需要每次请求都查数据库

### 3. 会话保护

**文件**: `src/app/page.tsx`

```typescript
export default async function Home() {
  // 1. 在服务器端检查会话
  const session = await getServerSession(authOptions as any);
  
  // 2. 如果没有会话，重定向到登录页
  if (!session) {
    redirect("/login");
  }
  
  // 3. 有会话则渲染主页面
  return <DocumentsShell user={session.user as any} />;
}
```

**为什么在服务器端检查**:
- 防止未授权用户看到页面内容
- SEO 友好（如果未来需要）
- 减少客户端 JavaScript 包大小

---

## 数据库设计与操作

### 1. 数据库初始化

**文件**: `src/lib/db.ts`

```typescript
export async function initDB() {
  const db = await getDB();
  
  // 1. 创建 users 表
  await db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,  -- UNIQUE 确保用户名唯一
      password TEXT NOT NULL
    );
  `);
  
  // 2. 创建 documents 表
  await db.exec(`
    CREATE TABLE IF NOT EXISTS documents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      content TEXT,
      tags TEXT DEFAULT '',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)  -- 外键约束
    );
  `);
  
  // 3. 兼容旧版本：尝试添加 tags 字段（如果已存在会失败，忽略即可）
  try {
    await db.exec(`ALTER TABLE documents ADD COLUMN tags TEXT DEFAULT ''`);
  } catch (e) {
    // 列已存在，忽略错误
  }
}
```

**设计要点**:
- `PRIMARY KEY AUTOINCREMENT`: 自动递增的主键
- `FOREIGN KEY`: 确保数据完整性，删除用户时可以选择级联删除文档
- `DEFAULT CURRENT_TIMESTAMP`: 自动记录创建/更新时间

### 2. 自动初始化机制

**文件**: `src/lib/documents.ts`

```typescript
// 使用模块级变量确保只初始化一次
let dbInitialized = false;

async function ensureDBInitialized() {
  if (!dbInitialized) {
    await initDB();
    dbInitialized = true;
  }
}

// 每个数据库操作函数都先调用这个函数
export async function listDocuments(userId: number) {
  await ensureDBInitialized(); // 确保表已创建
  const db = await getDB();
  return db.all("SELECT * FROM documents WHERE user_id = ?", userId);
}
```

**为什么这样做**:
- 避免重复初始化
- 确保表结构存在后再操作
- 懒加载：只在需要时初始化

### 3. 参数化查询（防止 SQL 注入）

```typescript
// ❌ 危险：直接拼接字符串
const sql = `SELECT * FROM documents WHERE user_id = ${userId}`;

// ✅ 安全：使用参数化查询
const sql = `SELECT * FROM documents WHERE user_id = ?`;
await db.all(sql, userId);
```

**SQLite 的 `?` 占位符**:
- 自动转义特殊字符
- 防止 SQL 注入攻击
- 类型安全

---

## 文档管理功能

### 1. 文档列表获取

**API 路由**: `src/app/api/documents/route.ts`

```typescript
export async function GET() {
  // 1. 获取当前用户会话
  const session = await getServerSession(authOptions as any);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }
  
  // 2. 提取用户 ID
  const userId = Number(session.user.id);
  
  // 3. 查询该用户的所有文档
  const docs = await listDocuments(userId);
  
  // 4. 返回文档列表
  return NextResponse.json({ items: docs });
}
```

**数据访问层**: `src/lib/documents.ts`

```typescript
export async function listDocuments(userId: number): Promise<DocumentItem[]> {
  const db = await getDB();
  // ORDER BY updated_at DESC: 按更新时间倒序排列（最新的在前）
  return db.all(
    "SELECT * FROM documents WHERE user_id = ? ORDER BY updated_at DESC",
    userId
  );
}
```

### 2. 文档创建

**前端**: `src/components/documents/DocumentsShell.tsx`

```typescript
async function handleCreate() {
  setCreating(true); // 1. 设置加载状态
  
  // 2. 发送 POST 请求创建文档
  const res = await fetch("/api/documents", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title: "未命名文档" }),
  });
  
  if (res.ok) {
    const doc = await res.json();
    // 3. 将新文档添加到列表顶部
    setItems((prev) => [doc, ...prev]);
    // 4. 自动选中新文档
    setActiveId(doc.id);
  }
  
  setCreating(false);
}
```

**后端**: `src/app/api/documents/route.ts`

```typescript
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions as any);
  const userId = Number(session.user.id);
  
  const { title, content } = await req.json();
  const safeTitle = (title || "").trim() || "未命名文档";
  
  // 创建文档并返回
  const doc = await createDocument(userId, safeTitle, content ?? "");
  return NextResponse.json(doc, { status: 201 });
}
```

### 3. 自动保存机制

**实现**: `src/components/documents/DocumentsShell.tsx`

```typescript
// 使用 useEffect 监听编辑器内容变化
useEffect(() => {
  if (!activeId) return; // 没有选中文档时不保存
  
  // 防抖：600ms 后才执行保存
  const handle = setTimeout(async () => {
    setSaving(true);
    try {
      await fetch(`/api/documents/${activeId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editorTitle || "未命名文档",
          content: editorContent,
        }),
      });
      setLastSavedAt(new Date().toLocaleString());
    } catch (e) {
      setSaveError("自动保存失败，请检查网络。");
    } finally {
      setSaving(false);
    }
  }, 600); // 600ms 延迟
  
  // 清理函数：如果内容继续变化，取消之前的定时器
  return () => clearTimeout(handle);
}, [activeId, editorTitle, editorContent]);
```

**防抖（Debounce）原理**:
- 用户停止输入 600ms 后才保存
- 避免频繁的 API 请求
- 提升性能和用户体验

### 4. 文档更新

**后端**: `src/lib/documents.ts`

```typescript
export async function updateDocument(
  userId: number,
  id: number,
  fields: { title?: string; content?: string; tags?: string }
) {
  const db = await getDB();
  const now = new Date().toISOString();
  
  // 动态构建 SQL SET 子句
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
  
  if (sets.length === 0) return; // 没有要更新的字段
  
  // 添加 updated_at 和 WHERE 条件参数
  params.push(now, id, userId);
  
  // 执行更新
  const sql = `UPDATE documents SET ${sets.join(", ")}, updated_at = ? WHERE id = ? AND user_id = ?`;
  await db.run(sql, ...params);
}
```

**设计要点**:
- 只更新提供的字段（部分更新）
- `user_id` 检查确保用户只能更新自己的文档
- 自动更新 `updated_at` 时间戳

---

## 编辑器集成

### 1. Markdown 编辑器组件

**文件**: `src/components/documents/DocumentsShell.tsx`

```typescript
// 动态导入，避免 SSR 问题（编辑器需要浏览器 API）
const MDEditor = dynamic(() => import("@uiw/react-md-editor"), {
  ssr: false, // 禁用服务器端渲染
});

function MDEditorWrapper({ value, onChange }: MDEditorWrapperProps) {
  return (
    <MDEditor
      value={value}                    // 编辑器内容
      onChange={(v) => onChange(v || "")}  // 内容变化回调
      preview="live"                   // 实时预览模式
      height="100%"                    // 填满容器高度
      visibleDragbar={false}          // 隐藏拖拽调整条
      style={{ fontSize: 14 }}        // 自定义样式
    />
  );
}
```

**为什么使用动态导入**:
- `@uiw/react-md-editor` 依赖浏览器 API（如 `document`）
- 服务器端无法执行，会导致错误
- `ssr: false` 确保只在客户端渲染

### 2. 编辑器样式定制

**文件**: `src/app/globals.css`

```css
/* 覆盖编辑器默认样式，使其更贴合 Notion 风格 */
.w-md-editor {
  border-radius: 0.5rem !important;
  border: none !important;
  background: transparent !important;
}

.w-md-editor-toolbar {
  background: transparent !important;
  border-bottom: 1px solid rgb(228 228 231 / 0.5) !important;
}

.w-md-editor-toolbar li button:hover {
  background-color: rgb(39 39 42 / 0.06) !important;
  color: rgb(24 24 27) !important;
}
```

**`!important` 的使用**:
- 编辑器组件有自己的样式优先级
- 需要使用 `!important` 覆盖默认样式
- 这是第三方组件样式定制的常见做法

---

## UI 组件与交互

### 1. 侧栏文档列表

**文件**: `src/components/documents/DocumentsShell.tsx`

```typescript
{items.map((doc) => {
  const active = doc.id === activeDoc?.id; // 判断是否当前选中
  
  return (
    <div
      key={doc.id}
      className={`group flex w-full items-center gap-1 rounded-md px-1 py-1 text-xs transition ${
        active
          ? "bg-zinc-900 text-zinc-50"      // 选中状态：深色背景
          : "text-zinc-700 hover:bg-zinc-100" // 未选中：浅色背景，hover 效果
      }`}
    >
      {/* 文档图标 */}
      <span className={/* ... */}>
        <FileText className="h-3.5 w-3.5" />
      </span>
      
      {/* 文档标题 */}
      <span className="block flex-1 min-w-0 truncate">
        {doc.title || "未命名文档"}
      </span>
      
      {/* 删除按钮（只在 hover 时显示） */}
      <Button
        className={`invisible group-hover:visible`}
        onClick={() => handleDelete(doc.id)}
      >
        <Trash2 className="h-3 w-3" />
      </Button>
    </div>
  );
})}
```

**CSS 类说明**:
- `group`: Tailwind 的组功能，子元素可以使用 `group-hover:`
- `truncate`: 文本过长时显示省略号
- `min-w-0`: 允许 flex 子元素缩小到内容宽度以下

### 2. 删除与撤销功能

```typescript
async function handleDelete(id: number) {
  // 1. 先读取文档内容（用于撤销时恢复）
  let deletedTitle = "";
  let deletedContent: string | null = "";
  try {
    const resDoc = await fetch(`/api/documents/${id}`);
    if (resDoc.ok) {
      const doc = await resDoc.json();
      deletedTitle = doc.title || "未命名文档";
      deletedContent = doc.content ?? "";
    }
  } catch {
    // ignore
  }
  
  // 2. 删除文档
  const res = await fetch(`/api/documents/${id}`, {
    method: "DELETE",
  });
  
  if (res.ok) {
    // 3. 从列表中移除
    setItems((prev) => prev.filter((d) => d.id !== id));
    
    // 4. 如果删除的是当前文档，清空编辑器
    if (activeId === id) {
      setActiveId(null);
      setEditorTitle("");
      setEditorContent("");
    }
    
    // 5. 保存删除信息，显示撤销提示
    setLastDeleted({ title: deletedTitle, content: deletedContent });
    setShowUndo(true);
    
    // 6. 5 秒后自动隐藏撤销提示
    undoTimerRef.current = window.setTimeout(() => {
      setShowUndo(false);
      setLastDeleted(null);
    }, 5000);
  }
}

async function handleUndo() {
  if (!lastDeleted) return;
  
  // 重新创建被删除的文档
  const res = await fetch("/api/documents", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      title: lastDeleted.title,
      content: lastDeleted.content ?? "",
    }),
  });
  
  if (res.ok) {
    const doc = await res.json();
    setItems((prev) => [doc, ...prev]);
    setActiveId(doc.id);
    // 恢复编辑器内容
    setEditorTitle(doc.title || "");
    setEditorContent(doc.content ?? "");
  }
  
  setShowUndo(false);
  setLastDeleted(null);
}
```

**设计思路**:
- 删除前保存内容，而不是从数据库恢复（更简单）
- 使用 `useRef` 存储定时器 ID，便于清理
- 撤销时重新创建文档，保持 ID 连续性

### 3. 标签系统

```typescript
// 标签列表：从逗号分隔字符串转换为数组
const tagList = editorTags
  .split(",")
  .map((t) => t.trim())
  .filter((t) => t.length > 0);

// 添加标签
async function commitNewTag() {
  const clean = newTagInput.trim().replace(/,/g, "");
  if (!clean) return;
  
  // 使用 Set 去重
  const next = Array.from(new Set([...tagList, clean]));
  const tagsStr = next.join(",");
  
  // 更新状态
  setEditorTags(tagsStr);
  setItems((prev) =>
    prev.map((d) => (d.id === activeId ? { ...d, tags: tagsStr } : d))
  );
  
  // 保存到服务器
  await fetch(`/api/documents/${activeId}`, {
    method: "PUT",
    body: JSON.stringify({ tags: tagsStr }),
  });
}
```

**数据存储格式**:
- 使用逗号分隔字符串：`"work,idea,2025"`
- 简单、易实现，适合轻量级应用
- 如果需要复杂查询，可以改为单独的表

---

## 状态管理与数据流

### 1. 状态结构

```typescript
// 文档列表状态
const [items, setItems] = useState<DocumentItem[]>([]);

// 当前选中的文档 ID
const [activeId, setActiveId] = useState<number | null>(null);

// 编辑器内容状态
const [editorTitle, setEditorTitle] = useState("");
const [editorContent, setEditorContent] = useState("");
const [editorTags, setEditorTags] = useState("");

// UI 状态
const [loading, setLoading] = useState(true);
const [saving, setSaving] = useState(false);
const [creating, setCreating] = useState(false);
```

**为什么分开存储**:
- `items`: 文档列表（用于侧栏显示）
- `editorTitle/Content/Tags`: 编辑器内容（用于编辑和自动保存）
- 分离关注点，便于管理

### 2. 数据同步

```typescript
// 当编辑器标题变化时，同步更新列表中的标题
onChange={(e) => {
  const value = e.target.value;
  setEditorTitle(value);
  
  // 同步更新 items 中的标题
  if (activeId) {
    setItems((prev) =>
      prev.map((d) =>
        d.id === activeId ? { ...d, title: value || "未命名文档" } : d
      )
    );
  }
}}
```

**为什么需要同步**:
- 侧栏显示的是 `items` 中的标题
- 编辑器修改的是 `editorTitle`
- 必须同步才能实时看到变化

### 3. 文档加载流程

```typescript
// 1. 用户点击侧栏文档
useEffect(() => {
  if (!activeId) return;
  
  async function loadDoc() {
    setLoadingDoc(true);
    try {
      // 2. 从服务器获取完整文档内容
      const res = await fetch(`/api/documents/${activeId}`);
      if (res.ok) {
        const doc = await res.json();
        // 3. 更新编辑器状态
        setEditorTitle(doc.title || "");
        setEditorContent(doc.content || "");
        setEditorTags(doc.tags ?? "");
      }
    } finally {
      setLoadingDoc(false);
    }
  }
  
  loadDoc();
}, [activeId]); // 依赖 activeId，切换文档时重新加载
```

**为什么切换文档时要重新加载**:
- 侧栏列表可能不包含完整内容（为了性能）
- 确保编辑器显示的是最新内容
- 避免显示上一个文档的内容

---

## 高级功能实现

### 1. 侧栏宽度拖拽

```typescript
// 状态
const [sidebarWidth, setSidebarWidth] = useState(256);
const [isResizing, setIsResizing] = useState(false);
const resizeStartX = useRef<number>(0);
const resizeStartWidth = useRef<number>(256);

// 开始拖拽
function handleResizeStart(e: React.MouseEvent) {
  e.preventDefault();
  setIsResizing(true);
  resizeStartX.current = e.clientX;        // 记录起始鼠标位置
  resizeStartWidth.current = sidebarWidth; // 记录起始宽度
}

// 拖拽过程
useEffect(() => {
  if (!isResizing) return;
  
  function handleMouseMove(e: MouseEvent) {
    // 计算鼠标移动距离
    const diff = e.clientX - resizeStartX.current;
    // 计算新宽度（限制在 200-500px）
    const newWidth = Math.max(200, Math.min(500, resizeStartWidth.current + diff));
    setSidebarWidth(newWidth);
  }
  
  function handleMouseUp() {
    setIsResizing(false);
  }
  
  // 监听全局鼠标事件（即使鼠标移出元素）
  document.addEventListener("mousemove", handleMouseMove);
  document.addEventListener("mouseup", handleMouseUp);
  document.body.style.cursor = "col-resize";
  document.body.style.userSelect = "none";
  
  // 清理
  return () => {
    document.removeEventListener("mousemove", handleMouseMove);
    document.removeEventListener("mouseup", handleMouseUp);
    document.body.style.cursor = "";
    document.body.style.userSelect = "";
  };
}, [isResizing]);
```

**关键点**:
- 使用 `document` 监听事件，确保拖拽时鼠标移出元素也能响应
- `useRef` 存储起始值，避免闭包问题
- 清理函数确保事件监听器被正确移除

### 2. Toast 通知

```typescript
// 删除后的撤销提示
{showUndo && lastDeleted && (
  <div className="fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-full bg-zinc-900 px-4 py-2 text-sm text-zinc-50 shadow-lg">
    <span>已删除「{lastDeleted.title || "未命名文档"}」</span>
    <Button onClick={handleUndo}>撤销</Button>
  </div>
)}
```

**定位技巧**:
- `fixed`: 相对于视口定位
- `left-1/2`: 左边缘在 50% 位置
- `-translate-x-1/2`: 向左移动自身宽度的 50%（实现居中）

### 3. 错误处理

```typescript
// 自动保存错误处理
try {
  await fetch(`/api/documents/${activeId}`, {
    method: "PUT",
    body: JSON.stringify({ title, content }),
  });
  setLastSavedAt(new Date().toLocaleString());
} catch (e) {
  setSaveError("自动保存失败，请检查网络。");
} finally {
  setSaving(false);
}
```

**最佳实践**:
- 使用 `try-catch` 捕获网络错误
- `finally` 确保状态总是被重置
- 向用户显示友好的错误信息

---

## 常见问题解答

### Q1: 为什么使用 `useEffect` 而不是直接在事件处理函数中保存？

**A**: 防抖需要。如果直接在 `onChange` 中保存，每次输入都会触发请求。使用 `useEffect` + `setTimeout` 可以实现防抖。

### Q2: 为什么文档列表和编辑器内容分开存储？

**A**: 
- 列表只需要标题和 ID（性能考虑）
- 编辑器需要完整内容
- 分离状态便于管理

### Q3: 如何确保用户只能访问自己的文档？

**A**: 所有 API 路由都检查 `user_id`：
```typescript
const userId = Number(session.user.id);
await db.run("DELETE FROM documents WHERE id = ? AND user_id = ?", id, userId);
```
即使传入错误的 `id`，`user_id` 不匹配也不会删除。

### Q4: 为什么使用 `localStorage` 而不是数据库存储用户偏好？

**A**: 
- 侧栏宽度是 UI 偏好，不需要服务器同步
- `localStorage` 更简单、更快
- 减少数据库查询

### Q5: 如何扩展功能（如文件夹）？

**A**: 
1. 修改数据库表结构（添加 `folder_id` 字段）
2. 更新 `DocumentItem` 类型
3. 修改 API 路由支持文件夹参数
4. 更新 UI 组件显示文件夹层级

---

## 学习建议

1. **从简单到复杂**: 先理解认证和文档列表，再学习自动保存和标签
2. **动手实践**: 尝试修改代码，观察效果
3. **阅读文档**: Next.js、React、SQLite 的官方文档
4. **调试技巧**: 使用浏览器 DevTools 的 Network 和 React DevTools

---

## 下一步学习方向

1. **性能优化**: 
   - 虚拟滚动（文档列表很长时）
   - 图片懒加载
   - 代码分割

2. **功能扩展**:
   - 文档搜索
   - 文件夹系统
   - 导出功能（PDF、Markdown）

3. **安全性**:
   - 输入验证和清理
   - XSS 防护
   - CSRF 保护

4. **测试**:
   - 单元测试（Jest）
   - 集成测试（Playwright）
   - E2E 测试

---

希望这个教程能帮助你理解 EditorOne 的实现原理！如有疑问，可以随时提问。

