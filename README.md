# Finder Blank Note (macOS)

**仅支持 macOS 上的 Obsidian 桌面版。** Windows、Linux、iOS 和 Android 均不支持。若插件随库同步到其他桌面系统，1.0.1 起只提示系统不兼容，不会注册菜单或处理链接。

**macOS only.** Requires Obsidian for Mac 1.14.4 or later. Windows, Linux, iOS and Android are unsupported.

在 Mac 上打开 Obsidian，右键点击文件列表里的**任一文件**，选择 **新建 Markdown 文档**。插件在同一文件夹创建空白的 `未命名.md`，并在新标签页中打开。已有同名文件时依次使用 `未命名 2.md`、`未命名 3.md`。

右键点击**文件夹**时，直接用 Obsidian 自带的「新建笔记」。插件不会在文件夹菜单里再加一个。

## 安装

1. 从 [GitHub Releases](https://github.com/hackdion/Finder-Blank-Note/releases/latest) 下载同一版本的 `main.js` 和 `manifest.json`。
2. 将这两个文件放进目标库的 `.obsidian/plugins/finder-blank-note/`。
3. 重新加载 Obsidian，在「设置 → 第三方插件」中启用 **Finder Blank Note (macOS)**。需要 Mac 版 1.14.4 或更高版本。

## 在 macOS 访达中使用（可选）

1. 下载[访达快速操作 ZIP](https://github.com/hackdion/Finder-Blank-Note/releases/download/1.0.0/Finder-Blank-Note-Quick-Action.zip)。此独立组件沿用 1.0.0 版，兼容 1.0.1。解压后可用「自动操作」检查[脚本](macos/request.sh)。
2. 双击「新建 Markdown 文档.workflow」安装快速操作。也可以将它放入 `~/Library/Services/`。
3. 在访达里右键点击库内的**单个文件夹**，选择「快速操作 → 新建 Markdown 文档」。创建后会在访达中选中新文件。按回车改名，双击用系统默认编辑器打开。

快速操作需要库使用默认的 `.obsidian` 配置目录并启用本插件。请确保库已在 Obsidian 中打开，文件夹可写且已下载到本机。安装插件不会自动安装系统服务或改变默认编辑器。要移除快速操作，可单独移走 `~/Library/Services/新建 Markdown 文档.workflow`。

如需在**访达窗口空白处**右键，或在库外创建文件，请使用独立的 [Finder New Markdown](https://github.com/hackdion/Finder-New-Markdown)。已有该扩展时，可以跳过上面的快速操作。

## 隐私和权限

插件无需联网、付费或登录，不收集使用数据。它在当前库内创建空白文件，不读取笔记正文。访达快速操作只在手动触发时运行本地 shell 脚本。脚本从所选目录向上查找库，检查插件是否已安装，然后在插件目录短暂写入包含目标相对路径的请求文件。同步软件可能同步该文件。

脚本用本机 `obsidian://finder-blank-note` 链接传递库名和一次性请求编号。插件只接受有对应请求文件、在有效期内且指向库内现有可见目录的请求。请求会在读取后移除。脚本通常在 15 秒内清理未处理的请求。

## English

On macOS, right-click a **file** in the file explorer and choose **New Markdown document**. The new note opens in a new tab beside the source file in the same folder. The default name is `Untitled.md`, followed by `Untitled 2.md`, and so on. On folders, use the built-in **New note** action.

For manual installation, copy `main.js` and `manifest.json` from the same [release](https://github.com/hackdion/Finder-Blank-Note/releases/latest) into `.obsidian/plugins/finder-blank-note/` in your vault. Reload the app and enable **Finder Blank Note (macOS)** in **Settings → Community plugins**.

**Optional Finder integration.** Unzip the [standalone Quick Action](https://github.com/hackdion/Finder-Blank-Note/releases/download/1.0.0/Finder-Blank-Note-Quick-Action.zip) (unchanged since 1.0.0), review [the shell script](macos/request.sh), then install the workflow in `~/Library/Services/`. Open a vault with the default configuration folder and this plugin enabled. In Finder, right-click a single folder inside that vault and choose **Quick Actions → 新建 Markdown 文档**. Finder selects the new note. Remove the workflow to uninstall the service.

**Privacy.** No network calls, analytics, fees, account, automatic service installation or changes to file associations. The optional macOS workflow checks the selected folder and its ancestors for a vault and the plugin files. It writes the relative folder path to a short-lived file in the plugin directory, which your sync provider may replicate. Only the vault name and a one-time request ID are passed via a local URI. The plugin checks that the folder is in the vault, consumes the request and reveals the new file using Finder. It does not read note contents.

## Build and test

`main.js` is the complete plugin source and release file. No bundler or package installation is needed. Run the plugin tests with Node.js 20 or newer. Building and testing the optional Quick Action requires Python 3 and macOS with Automator.

```sh
node --test tests/plugin.test.js
python3 macos/package.py
python3 tests/quick_action.py
```

The workflow test runs a temporary copy with a local test receiver. It does not install a service or open your vault.

## License

[MIT + NO CLAUDE (MITNC-1.0)](LICENSE) applies to this code and documentation. This custom license excludes the parties and uses defined in its terms.

<!-- hackdion-sponsor:start -->

---

<a name="sponsor"></a>

## ☕ 支持作者 · Sponsor

如果这个项目帮到了你，欢迎请我喝杯咖啡。谢谢你的支持！

<p align="center">
  <a href="https://paypal.me/hackdion"><strong>💙 Support via PayPal</strong></a>
</p>

<p align="center">
  <img src="https://raw.githubusercontent.com/hackdion/github-open-source-suite/refs/heads/main/docs/sponsor/wechat.png" alt="微信支付 · WeChat Pay" width="260">
  <img src="https://raw.githubusercontent.com/hackdion/github-open-source-suite/refs/heads/main/docs/sponsor/alipay.png" alt="支付宝 · Alipay" width="235">
</p>

<p align="center">
  <a href="https://github.com/hackdion/github-open-source-suite/blob/main/docs/sponsor/wechat.png">微信支付 · WeChat Pay</a>
  &nbsp; · &nbsp;
  <a href="https://github.com/hackdion/github-open-source-suite/blob/main/docs/sponsor/alipay.png">支付宝 · Alipay</a>
</p>

<!-- hackdion-sponsor:end -->
