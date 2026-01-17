# 雪碧图生成工具

一个简单易用的在线雪碧图（Sprite）生成工具，支持上传 ZIP 包自动生成雪碧图和对应的 CSS 代码。

## 功能特性

- 📦 **批量处理**：支持上传 ZIP 文件，批量处理多张图片
- 🎨 **自动生成**：自动合成雪碧图，无需手动排列
- 📝 **CSS 输出**：自动生成每个图标的 CSS 代码
- 📋 **一键复制**：支持复制单个 CSS、所有 CSS 或 Base64 编码
- 🖼️ **实时预览**：生成后可预览雪碧图和每个图标
- 💾 **多种下载**：支持下载 PNG 雪碧图或使用 Base64 编码

## 技术栈

- **后端**：Node.js + Express
- **雪碧图生成**：spritesmith
- **前端**：原生 HTML/CSS/JavaScript
- **文件处理**：adm-zip

## 安装运行

### 环境要求

- Node.js >= 16.x

### 安装依赖

```bash
npm install
```

### 启动服务

```bash
npm start
```

服务将运行在 `http://localhost:3000`

### 开发模式

```bash
npm run dev
```

## 使用说明

1. 准备包含图标的 ZIP 文件（支持 PNG、JPG、JPEG、GIF）
2. 上传到页面（拖拽或点击上传）
3. 等待处理完成
4. 复制 CSS 代码或下载图片

## 限制

- 文件大小限制：最大 50MB
- 图片数量：最多 500 张

## 项目结构

```
spritesmith_tool/
├── public/              # 前端静态资源
│   ├── index.html      # 主页面
│   ├── styles.css      # 样式文件
│   └── app.js          # 前端逻辑
├── src/                # 后端源码
│   ├── routes/         # 路由
│   ├── services/       # 业务逻辑
│   └── server.js       # 服务入口
└── temp/               # 临时文件目录
```

## License

ISC
