# 听屿

听屿是一款面向个人音乐库的桌面与移动端音乐播放器。它提供音乐发现、搜索、播放、歌词、收藏、最近播放和本地音乐管理，并配有 Windows 桌面客户端。

本仓库包含听屿界面与客户端源码。运行时需要连接兼容的音乐服务。

## 界面预览

### 桌面首页

![听屿桌面首页](docs/screenshots/desktop-home.jpg)

### 唱片播放页与歌词

![听屿唱片播放页](docs/screenshots/desktop-player.jpg)

### 移动端首页

![听屿移动端首页](docs/screenshots/mobile-home.jpg)

## 功能

- 音乐发现、精选歌单、排行榜、新碟上架和分类浏览
- 跨平台歌曲、专辑、歌单与 MV 搜索
- 唱片式播放页、歌词显示、播放队列、收藏与最近播放
- 本地音乐浏览和播放
- 深色与浅色主题、搜索历史和播放设置
- Windows 桌面窗口、系统托盘、媒体按键和桌面播放控件
- 桌面客户端可在设置中保存音乐站地址，地址只保存在本机

## 项目结构

| 路径 | 内容 |
| --- | --- |
| `src/` | 桌面应用主进程、界面与音乐功能源码 |
| `resources/` | 应用图标、静态资源和网页清单 |
| `desktop-client/` | Windows 桌面客户端外壳 |
| `scripts/` | 构建、检查和开发脚本 |
| `tests/` | 单元测试与集成测试 |

## 环境要求

- Node.js 24
- npm
- Windows 桌面端开发与打包需要 Windows 环境

## 开发运行

克隆仓库后，在项目根目录安装依赖：

```sh
npm install
```

创建本地环境文件。示例会启用听屿界面，并将音乐请求发到同源 `/api` 路径：

```sh
cp .env.example .env.development.local
```

在 Windows PowerShell 中也可以使用：

```powershell
Copy-Item .env.example .env.development.local
```

开发模式会向同源 `/api` 路径发送音乐服务请求。请在本地开发服务中为该路径配置兼容接口。

启动桌面开发环境：

```sh
npm run dev
```

仅启动 Web 界面：

```sh
npm run dev:web
```

## Windows 桌面客户端

桌面外壳位于 `desktop-client/`。进入该目录安装依赖并构建：

```sh
cd desktop-client
npm install
npm run dist
```

首次启动后，从客户端设置中填写音乐站点并完成连接。

## 常用命令

| 命令 | 用途 |
| --- | --- |
| `npm run dev` | 启动桌面开发环境 |
| `npm run dev:web` | 启动 Web 开发环境 |
| `npm run build` | 构建桌面应用 |
| `npm run typecheck` | 检查主进程和界面类型 |
| `npm test` | 运行测试 |
| `npm run build:win` | 构建 Windows 安装包 |

## 开源许可

本项目基于 Alger Music Player 开发，原项目采用 MIT 许可证，许可文本见 `LICENSE`。第三方依赖按各自许可证使用。
