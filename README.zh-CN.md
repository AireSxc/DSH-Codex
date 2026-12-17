# DSH-Codex

**简体中文** · [English](README.md) · [下载 ZIP](https://github.com/AireSxc/DSH-Codex/archive/refs/heads/main.zip)

这个非官方 MCP 桥接工具让 DeepSeek Harness 桌面版调用本机 Codex，完成代码审查与问答。每次调用都会启动独立的 Codex App Server，通过标准输入输出通信，并将最终回答返回 DSH。

本包适用于使用 ~/.dsh/profiles/desktop/cordis.patch.yml 和 mcp-manager 的 DSH Desktop。参考环境为 macOS、DSH 0.2.2-rc.5、Codex 0.177.4。Windows 脚本未经实机验证。无需 npm 安装。只需传输压缩包，请勿传输自己的账号或配置目录。

## 准备

在目标电脑安装并启动一次 DeepSeek Harness 桌面版，然后完全退出。安装支持 app-server 的 Codex 并在目标机登录。Mac 自动检查 ChatGPT.app 内置路径、Codex.app 和 PATH。Windows 需有可运行的 codex.exe。先解压，再在包含 setup.cjs 的目录打开终端。

## macOS

    sh install.command
    sh install.command test

如果找不到 Codex，第一条改为以下命令，换成实际路径。

    CODEX_BIN="/完整路径/codex" sh install.command

## Windows PowerShell

    .\install.cmd
    .\install.cmd test

若 codex.exe 不在 PATH，先执行以下命令，换成实际路径。

    $env:CODEX_BIN = 'C:\实际路径\codex.exe'

若找不到 node，请安装 Node.js 22.19 以上版本并重新打开终端。两个平台也可用 node setup.cjs、node setup.cjs test、node setup.cjs uninstall。

## 验证

test 会直接通过桥接程序向已登录的 Codex 发一道算术题，预期为 703，会使用账号额度。它不经过 DSH 聊天界面。重启 DSH，开新对话发送以下内容，并展开工具调用记录核对参数和结果。

> 请实际调用 `mcp__codex__ask`，让 Codex 计算 43 × 17。直接返回工具原文，调用失败请报告错误。

预期结果为 **731**。仅凭答案无法确认工具是否被调用。

每次为只读临时会话，默认目录为空工作目录。审查代码时，让 DSH 在 cwd 参数传入项目的绝对路径。只读模式仍可读取文件，问题及相关代码可能发给 Codex 服务。仅对可信项目使用。不会接管桌面窗口，也不会保存独立审计日志。

## 配置和卸载

安装程序将桥接文件、安装前后配置快照写入 DSH 桌面配置目录下的 local-codex-portable。快照可能含其他服务的敏感配置，请勿分享。安装成功后可移走解压目录。若升级后运行路径变化，可卸载后重装。

完全退出 DSH，在解压目录执行 macOS 的 sh install.command uninstall 或 Windows 的 .\install.cmd uninstall。安装后配置没变时会恢复原文件、归档插件目录。若配置已变化，请仅在 DSH 的 MCP 管理界面移除本次新增的 codex 服务，保留其他改动。

如果已有同名服务，请先核对用途，不要覆盖。如果安装器无法合并特殊 YAML，可在支持手动添加 MCP 的 DSH 中选 stdio，服务名填 codex，命令填 Node 可执行文件绝对路径，两个参数依次填解压后的 codex.cjs 绝对路径、Codex 可执行文件绝对路径，工作目录选择空文件夹，超时设为 300000 毫秒。手动添加需保留脚本，使用 DSH 对话测试并在同一界面移除。
