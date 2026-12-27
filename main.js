const { Plugin, TFile, Notice, FileSystemAdapter, Platform, normalizePath, getLanguage } = require("obsidian");

const isChinese = () => getLanguage().startsWith("zh");
const label = () => isChinese() ? "新建 Markdown 文档" : "New Markdown document";

module.exports = class FinderBlankNote extends Plugin {
    onload() {
        // isDesktopOnly also includes Windows and Linux. Shared vaults may
        // sync the enabled plugin to a different operating system.
        if (!Platform.isMacOS) {
            new Notice(isChinese()
                ? "Finder Blank Note 仅支持 macOS。"
                : "Finder Blank Note requires macOS.");
            return;
        }
        this.pending = Promise.resolve();
        this.registerEvent(this.app.workspace.on("file-menu", (menu, file) => {
            // The file explorer already provides New note on folders.
            if (!(file instanceof TFile) || !file.parent) return;
            if (this.app.vault.getFileByPath(file.path) !== file) return;
            const parent = file.parent;
            menu.addItem(item => {
                item.setTitle(label()).setIcon("file-plus")
                    .onClick(() => this.run(() => this.createNote(parent, false)));
            });
        }));
        this.registerObsidianProtocolHandler(this.manifest.id, data =>
            this.run(() => this.fromFinder(data.request)));
    }

    run(action) {
        // Serialize quick clicks and simultaneous deliveries of one request.
        this.pending = this.pending.then(action).catch(() => {
            new Notice(isChinese()
                ? "未能新建笔记。请确认文件夹可写，或重新从访达发起操作。"
                : "Could not create a note. Check folder access or try again from Finder.");
        });
        return this.pending;
    }

    async fromFinder(token) {
        // A URL can only redeem a fresh, single-use request made by the Quick
        // Action. Never use an external URL parameter as a note path.
        const { vault } = this.app;
        const { adapter } = vault;
        if (!this.manifest.dir || !(adapter instanceof FileSystemAdapter) ||
            typeof token !== "string" || !/^[A-Za-z0-9]{16}$/.test(token)) return;
        const file = normalizePath(this.manifest.dir + "/.finder-blank-note." + token);
        const info = await adapter.stat(file);
        if (!info || info.type !== "file" || info.size < 1 || info.size > 8192) return;
        const age = Math.abs(Date.now() - info.mtime);
        const relative = await adapter.read(file);
        await adapter.remove(file);
        if (!Number.isFinite(age) || age > 120000) throw new Error("Expired request");
        if (relative !== "." && relative.split("/").some(part =>
            !part || part.startsWith(".") || /[\\\x00-\x1f]/.test(part))) throw new Error("Invalid folder");
        const folder = relative === "." ? vault.getRoot() : vault.getFolderByPath(relative);
        if (!folder || (relative !== "." && folder.path !== relative)) throw new Error("Missing vault folder");
        await this.createNote(folder, true);
    }

    async createNote(folder, fromFinder) {
        const { vault, workspace } = this.app;
        const prefix = folder.isRoot() ? "" : folder.path + "/";
        const base = isChinese() ? "未命名" : "Untitled";
        for (let i = 1; i <= 10000; i++) {
            const suffix = i === 1 ? "" : " " + i;
            const path = normalizePath(prefix + base + suffix + ".md");
            if (vault.getAbstractFileByPath(path) || await vault.adapter.exists(path)) continue;
            let note;
            try {
                note = await vault.create(path, "");
            } catch (error) {
                if (await vault.adapter.exists(path)) continue;
                throw error;
            }
            try {
                if (fromFinder && vault.adapter instanceof FileSystemAdapter) {
                    require("electron").shell.showItemInFolder(vault.adapter.getFullPath(note.path));
                } else {
                    await workspace.getLeaf("tab").openFile(note);
                }
            } catch {
                new Notice((isChinese() ? "已创建文档，请手动打开 " : "Note created. Open it manually at ") + note.path);
            }
            return;
        }
        throw new Error("No free file name");
    }
};
