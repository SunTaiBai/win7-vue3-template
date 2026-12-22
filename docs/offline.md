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
npm ls vite esbuild tsx rollup
node -e "console.log(require('esbuild').transformSync('let x=1').code)"
node -e "console.log(require('rollup/package.json').name, require('rollup').VERSION, require('rollup/parseAst').parseAst('let x=1').type)"
npm run check
npm run build
npm run preview
```

核对前后哈希，访问本机 4173，检查 Network 只有本机资源。用真实 Chromium 72 和较新内核分别打开生产首页，切换深色后硬刷新。从首页进入主题实验室，检查组件搜索、表格、弹窗和下拉层，并确认控制台没有异常。逐台记录 OS、架构、浏览器、版本与错误。

另开 CMD 运行 npm run dev，访问 5173，编辑页面文字确认热更新，再恢复。开发服务的模块转换与生产构建不同，最低浏览器版本使用生产预览验收。

## 故障定位

- ENOTCACHED 时记录日志中缺少的包、版本和 tarball URL，核对缓存路径、npm 版本与锁文件。回同平台联网机用原锁在新缓存重跑准备步骤，整包替换交付缓存，再在空目录测试。
- Windows x64 需要 `@esbuild/win32-x64@0.21.5`。保留 npm 的可选依赖。若提示 `esbuild.exe` 被占用，请先关闭本项目的开发和文档服务再安装。
- Rollup 解析检查应输出 `@rollup/wasm-node 4.71.1 Program`。若仍提示缺少 `@rollup/rollup-win32-x64-msvc`，确认已同步 `package.json` 的 `overrides` 和锁文件，再重新安装。旧版缓存需要补齐 WASM 包和 tsx 4.16.5。
- Windows 7 超出 Node 18 官方支持范围。若现有运行时或原生包无法启动，请保留原始报错，可在可用构建机生成 dist 部署到静态服务器，并单独验证旧浏览器。该路径不能证明 Win7 可开发。
