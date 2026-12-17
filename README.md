# DSH-Codex

[简体中文](README.zh-CN.md) · **English** · [Download ZIP / 下载安装包](https://github.com/AireSxc/DSH-Codex/archive/refs/heads/main.zip)

让 DeepSeek Harness 桌面版通过 `mcp__codex__ask` 调用本机 Codex，进行只读代码审查和问答。每次请求使用独立的临时会话。[查看中文安装、验证及卸载步骤](README.zh-CN.md)。

Ask Codex to review code or answer a question from DeepSeek Harness (DSH) Desktop. This unofficial MCP bridge starts a local Codex App Server over standard input and output. Each call starts a fresh read-only session and returns the final answer to DSH. It does not control an open desktop window or resume its chats.

## Before you install

1. Launch DSH Desktop once, then quit it completely. The installer expects a desktop profile with `cordis.patch.yml` and support for `mcp-manager`.
2. Sign in to Codex on this computer. The executable must support `app-server --stdio`. On macOS the installer checks ChatGPT.app, Codex.app and your PATH. On Windows it looks for `codex.exe`.
3. [Download the ZIP](https://github.com/AireSxc/DSH-Codex/archive/refs/heads/main.zip), extract it, and open a terminal in the folder containing `setup.cjs`. The launchers try DSH’s Node runtime first. If unavailable, install Node.js 22.19 or later. No npm packages are needed.

Tested on macOS with DSH 0.2.2-rc.5 and Codex 0.177.4. **Windows support is untested.**

## Install and test

**macOS**

```sh
sh install.command
sh install.command test
```

**Windows PowerShell**

```powershell
.\install.cmd
.\install.cmd test
```

If detection fails, set `CODEX_BIN` to the absolute path of the executable before installing. Use `export CODEX_BIN="/path/to/codex"` on macOS or `$env:CODEX_BIN = 'C:\path\to\codex.exe'` in PowerShell.

The test sends a real arithmetic question through the bridge and uses your Codex quota. Expect **703**. This checks the bridge independently of DSH. To verify the full path, restart DSH and send this in a new chat:

> Call `mcp__codex__ask` to calculate 43 × 17. Return the raw tool response. If the tool fails, report the error.

Expand the tool call and check its arguments and response. The expected result is **731**. The answer alone cannot verify tool use.

## Review a project

Ask DSH to pass an absolute project path as `cwd`. Without it, the bridge starts in an empty working directory. Example tool arguments:

```json
{
  "cwd": "/absolute/path/to/project",
  "prompt": "Review the error handling in this project. Cite files and line numbers."
}
```

Read-only sessions can still read files. Prompts and relevant code may be sent to the Codex service. Use only projects you are authorized to share. The bridge does not keep a separate audit log.

## Configuration and removal

The installer saves configuration snapshots and the bridge in `local-codex-portable` under the DSH desktop profile. Keep that directory private. Snapshots may contain secrets for other services.

Quit DSH and run `sh install.command uninstall` on macOS or `.\install.cmd uninstall` on Windows. If the configuration is unchanged, the installer restores the original file and archives the bridge directory. Otherwise, remove only the added `codex` MCP entry to preserve later edits.

For custom YAML, add a stdio server named `codex` manually. Use the absolute path to Node as the command. Pass the full paths to `codex.cjs` and the Codex executable as two separate arguments, in that order. Choose an empty working directory and a 300000 ms timeout. Keep the script in place and verify through DSH chat.
