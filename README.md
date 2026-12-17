# 听屿

听屿音乐播放器的桌面端与界面源码。

## 配置

本仓库不包含部署服务器配置、账号凭据或 API 密钥。开发时可在本地创建 `.env.development.local`，设置 `VITE_API` 为你自己的 API 路径。

桌面端首次启动后，请在“更多 → 音乐站地址”中填写你自己的 HTTPS 站点地址。服务器地址只保存在本机设置中。

## 开发

安装 Node.js 依赖后运行 `npm install`，使用 `npm run dev` 启动桌面端开发环境。

Windows 桌面壳位于 `desktop-client`，使用 `npm install` 安装依赖，再运行 `npm run dist` 构建。
