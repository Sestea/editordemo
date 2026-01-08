# EditorOne

EditorOne 是一个轻量级的笔记与文档编辑器，采用 Notion 风格的设计，支持 Markdown 编辑和实时预览。项目使用 Next.js 构建，采用 SQLite 作为本地数据库，提供完整的用户认证和文档管理功能。

## ✨ 最新更新

### 🚀 2026年1月 - 重大升级
- **📦 数据库升级**: 从 `sqlite` + `sqlite3` 迁移到 `better-sqlite3`
  - 性能提升：同步 API 在 Node.js 中速度更快
  - 代码简化：移除大量 async/await 嵌套
  - 启用 WAL 模式：提高并发读写性能
  
- **🔐 认证升级**: 从 NextAuth v4 升级到 v5 (Auth.js)
  - 更简洁的 API：使用新的 `auth()` 函数
  - 更好的类型支持：完整的 TypeScript 类型推断
  - 配置简化：从 50+ 行配置简化为核心逻辑
  
- **🗂️ 文件夹功能**: 全新的文件夹管理系统
  - 创建和管理文件夹
  - 文档可移动到不同文件夹
  - 支持未分类文档视图

- **⚡ 性能优化**: 
  - 移除不必要的 API 调用
  - 优化状态管理，减少重新渲染
  - 修复页面无限重载问题

## 🚀 功能特性

- 🔐 **用户认证**：基于 Auth.js (NextAuth v5) 的登录和注册系统
- 📝 **Markdown 编辑器**：集成 @uiw/react-md-editor，支持实时预览
- 🗂️ **文件夹管理**：组织文档的文件夹系统，支持重命名和删除
- 🏷️ **标签系统**：为文档添加和管理标签
- 📄 **文档管理**：创建、编辑、删除文档，支持自动保存
- 🔄 **撤销删除**：删除文档后 5 秒内可撤销
- 🎨 **Notion 风格 UI**：简洁优雅的界面设计，支持侧边栏拖拽调整
- 💾 **本地数据库**：使用 better-sqlite3 存储数据，性能更优

## 📁 项目结构

```
editornotion/
├── public/                  # 静态资源
│   ├── favicon.svg         # 网站图标
│   ├── icon.svg            # 应用图标
│   └── ...
├── src/
│   ├── app/                # Next.js App Router 目录
│   │   ├── api/            # API 路由
│   │   │   ├── auth/       # 认证相关 API
│   │   │   │   └── [...nextauth]/route.ts  # Auth.js 处理器
│   │   │   ├── documents/  # 文档相关 API
│   │   │   │   ├── route.ts                # 列表和创建
│   │   │   │   └── [id]/route.ts           # 单个文档的增删改查
│   │   │   ├── folders/    # 文件夹相关 API
│   │   │   │   ├── route.ts                # 列表和创建
│   │   │   │   └── [id]/route.ts           # 单个文件夹的增删改查
│   │   │   ├── init-db/    # 数据库初始化
│   │   │   └── register/   # 用户注册
│   │   ├── login/          # 登录页面
│   │   ├── register/       # 注册页面
│   │   ├── page.tsx        # 主页面（文档编辑器）
│   │   ├── layout.tsx      # 根布局
│   │   └── globals.css     # 全局样式（包含编辑器自定义样式）
│   ├── components/         # React 组件
│   │   ├── auth/           # 认证相关组件
│   │   │   ├── LoginCard.tsx      # 登录卡片
│   │   │   └── RegisterCard.tsx   # 注册卡片
│   │   ├── documents/      # 文档相关组件
│   │   │   └── DocumentsShell.tsx # 文档编辑器主组件
│   │   ├── ui/             # UI 基础组件（基于 shadcn/ui）
│   │   │   ├── button.tsx
│   │   │   ├── card.tsx
│   │   │   ├── input.tsx
│   │   │   └── label.tsx
│   │   └── SiteLogo.tsx    # 网站 Logo 组件
│   └── lib/                # 工具库和业务逻辑
│       ├── db.ts           # 数据库连接和初始化 (better-sqlite3)
│       ├── documents.ts    # 文档数据访问层
│       ├── folders.ts      # 文件夹数据访问层
│       ├── user.ts         # 用户数据访问层
│       └── utils.ts        # 通用工具函数
├── auth.ts                 # Auth.js v5 配置
├── db.sqlite3              # SQLite 数据库文件（运行时生成）
├── package.json            # 项目依赖配置
├── tsconfig.json           # TypeScript 配置
├── next.config.ts          # Next.js 配置
└── README.md               # 项目文档
```

## 🛠️ 技术栈

### 核心框架
- **Next.js 16.1.1** - React 全栈框架，使用 App Router 和 Turbopack
- **React 19.2.3** - 最新版本 UI 库，支持 Server Components
- **TypeScript 5.9.3** - 类型安全

### 样式和 UI
- **Tailwind CSS 4.1.18** - 实用优先的 CSS 框架
- **shadcn/ui** - 基于 Radix UI 的组件库
- **Lucide React 0.562.0** - 图标库

### 认证
- **Auth.js (NextAuth v5) 5.0.0-beta.30** - 最新版身份认证库
- **bcrypt 6.0.0** - 密码加密

### 编辑器
- **@uiw/react-md-editor 4.0.11** - Markdown 编辑器组件
- **@uiw/react-markdown-preview 5.1.5** - Markdown 预览组件

### 数据库
- **better-sqlite3 12.5.0** - 现代化 SQLite 驱动，性能更优
  - 同步 API，避免 async/await 开销
  - 启用 WAL 模式提升并发性能
  - 简化代码结构

### 工具库
- **class-variance-authority** - 组件变体管理
- **clsx** - 条件类名工具
- **tailwind-merge** - Tailwind 类名合并工具

## 📦 开源项目依赖

### UI 组件库
- **[Radix UI](https://www.radix-ui.com/)** - 无样式、可访问的组件原语
  - `@radix-ui/react-label` - 标签组件
  - `@radix-ui/react-slot` - 插槽组件
- **[shadcn/ui](https://ui.shadcn.com/)** - 基于 Radix UI 的高质量组件集合
  - 本项目中的 `src/components/ui/` 目录下的组件基于 shadcn/ui

### 编辑器
- **[@uiw/react-md-editor](https://github.com/uiwjs/react-md-editor)** - 功能丰富的 Markdown 编辑器
  - 支持实时预览、工具栏、代码高亮等特性
  - 本项目对编辑器进行了样式定制，使其更贴合 Notion 风格

### 图标
- **[Lucide React](https://lucide.dev/)** - 精美的图标库
  - 用于项目中所有图标展示（文件、删除、Logo 等）

### 字体
- **[Geist](https://vercel.com/font)** - Vercel 设计的字体
  - 通过 Next.js 的 `next/font` 自动优化加载

## 🚦 快速开始

### 前置要求
- Node.js 18+ 
- pnpm（推荐）或 npm/yarn

### 安装依赖

```bash
pnpm install
```

### 配置环境变量

创建 `.env.local` 文件：

```env
NEXTAUTH_SECRET=your-secret-key-here
NEXTAUTH_URL=http://localhost:3000
```

生成 `NEXTAUTH_SECRET` 的简单方法：
```bash
openssl rand -base64 32
```

### 初始化数据库

访问 `http://localhost:3000/api/init-db` 初始化数据库表结构。

或者首次运行应用时，数据库表会自动创建（通过 `initDB` 函数）。

### 启动开发服务器

```bash
pnpm dev
```

打开 [http://localhost:3000](http://localhost:3000) 查看应用。

默认账户 testuser 密码 testuser

### 构建生产版本

```bash
pnpm build
pnpm start
```

## 📝 数据库结构

### users 表
```sql
CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL
);
```

### documents 表
```sql
CREATE TABLE documents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  title TEXT NOT NULL,
  content TEXT,
  tags TEXT DEFAULT '',
  folder_id INTEGER DEFAULT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (folder_id) REFERENCES folders(id)
);
```

### folders 表
```sql
CREATE TABLE folders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);
```

## 🎨 自定义样式

项目在 `src/app/globals.css` 中对 Markdown 编辑器进行了深度定制，包括：
- Notion 风格的工具栏样式
- 优化的编辑区域和预览区域布局
- 全屏模式下的背景和层级处理
- 代码块和行内代码的样式优化

## 🔒 安全说明

- 密码使用 bcrypt 进行哈希存储（10 轮加密）
- 使用 Auth.js (NextAuth v5) 管理会话，采用 JWT 策略
- API 路由均包含用户身份验证检查 (`user_id` 验证)
- SQL 查询使用 prepared statements，防止 SQL 注入
- WAL 模式确保并发读写安全

## 🚀 性能优化

项目实施了多项性能优化：

1. **数据库优化**
   - 使用 better-sqlite3 同步 API（比异步版本快 2-3 倍）
   - 启用 WAL 模式支持并发读写
   - Prepared statements 复用编译的 SQL

2. **前端优化**
   - useCallback 缓存函数，避免不必要的重渲染
   - 防抖自动保存（500ms 延迟）
   - 乐观更新 UI，立即响应用户操作
   - 避免不必要的 API 调用

3. **构建优化**
   - Next.js Turbopack 加速开发构建
   - 动态导入 Markdown 编辑器（避免 SSR 问题）
   - 生产环境代码分割和压缩

## 📚 学习资源

- **完整教程**: 查看 [TUTORIAL.md](./TUTORIAL.md) 了解详细的代码实现
- **官方文档**: 
  - [Next.js App Router](https://nextjs.org/docs/app)
  - [Auth.js (NextAuth v5)](https://authjs.dev/)
  - [better-sqlite3](https://github.com/WiseLibs/better-sqlite3)
- **技术博客**: 了解 SQLite WAL 模式和性能优化技巧

## 🛠️ 故障排除

### 数据库文件丢失
确保 `db.sqlite3` 在项目根目录，首次运行会自动创建。

### 无限重载问题
已修复！确保使用最新版本，关键是 `useEffect` 依赖正确。

### 认证失败
检查 `.env.local` 文件中的 `NEXTAUTH_SECRET` 和 `NEXTAUTH_URL` 配置。

### 构建错误
运行 `pnpm install` 确保所有依赖正确安装。

## 📄 许可证

MIT License

## 🙏 致谢

- [Next.js](https://nextjs.org/) - 优秀的 React 框架
- [Auth.js](https://authjs.dev/) - 现代化的认证解决方案
- [better-sqlite3](https://github.com/WiseLibs/better-sqlite3) - 高性能 SQLite 驱动
- [shadcn/ui](https://ui.shadcn.com/) - 精美的 UI 组件库
- [@uiw/react-md-editor](https://github.com/uiwjs/react-md-editor) - 功能强大的 Markdown 编辑器
- [Radix UI](https://www.radix-ui.com/) - 高质量的组件原语

---

**EditorOne** - 用最简洁的代码实现最强大的功能 🚀
