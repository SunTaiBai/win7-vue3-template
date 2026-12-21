# 离线安装与排错

先在联网机器上准备依赖缓存，再把源码和缓存一起带到离线环境，验证安装与构建。

## 联网机准备

选择与目标机同系统、同架构的联网机器。先确认 Node 18.20.4 和 npm 10.7.0 均能启动。用干净源码目录准备独立缓存，包含 .npmrc 与 package-lock.json。

```bat
node -p "process.version + ' ' + process.platform + ' ' + process.arch"
npm -v
npm ci --cache .npm-cache --no-audit --no-fund
npm cache verify --cache .npm-cache
certutil -hashfile package-lock.json SHA256
```

复制源码、锁文件、点文件和完整 .npm-cache 到新的空目录。缓存已被 Git 忽略，需随交付介质单独复制。排除 node_modules、dist、.git 和本地私有环境文件。不要跨平台复用原生包。

## 断网机复验

```bat
certutil -hashfile package-lock.json SHA256
npm ci --offline --cache .npm-cache --no-audit --no-fund
node -e "console.log(require('esbuild').transformSync('let x=1').code)"
node -e "console.log(require('rollup').VERSION)"
npm run check
npm run build
npm run preview
```

核对前后哈希，访问本机 4173，检查 Network 只有本机资源。另开 CMD 运行 npm run dev，访问 5173，编辑页面文字确认热更新，再恢复。用 Chrome 105 和 Chromium 92 分别硬刷新深色页面，切换主题，检查表格、弹窗和下拉层。逐台记录 OS、架构、浏览器、版本与错误。

## 故障定位

- ENOTCACHED 时记录日志中缺少的包、版本和 tarball URL，核对缓存路径、npm 版本与锁文件。回同平台联网机用原锁在新缓存重跑准备步骤，整包替换交付缓存，再在空目录测试。
- Windows x64 应检查 @esbuild/win32-x64@0.25.12 和 @rollup/rollup-win32-x64-msvc@4.71.1。使用 npm ls 查看依赖链，确认未省略 optional 依赖。若原生模块加载失败，核对系统架构、运行库和 DLL 错误。其他平台的 optional 包被跳过通常正常。
- Windows 7 超出 Node 18 官方支持范围。若现有运行时或原生包无法启动，请保留原始报错，可在可用构建机生成 dist 部署到静态服务器，并单独验证旧浏览器。该路径不能证明 Win7 可开发。
