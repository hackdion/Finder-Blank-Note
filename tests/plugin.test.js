const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { runInNewContext } = require("node:vm");
const source = readFileSync(require.resolve("../main.js"), "utf8");
const manifest = require("../manifest.json");
const token = "a2345B7890123456";

function fixture(lang = "zh-CN", mac = true) {
    const calls = { opened: [], revealed: [], notices: [] };
    const files = new Map();
    const root = { path: "/", isRoot: () => true };
    const folder = { path: "资料 #1", isRoot: () => false };
    class TFile {}
    const sample = Object.assign(new TFile(), { parent: folder, path: folder.path + "/demo.md" });
    class FileSystemAdapter {
        async exists(path) { return files.has(path); }
        getFullPath(path) { return "/test/" + path; }
        async stat(path) { return files.has(path) ? { type: "file", size: files.get(path).length, mtime: Date.now() } : null; }
        async read(path) { return files.get(path); }
        async remove(path) { assert.ok(files.delete(path)); }
    }
    const vault = {
        adapter: new FileSystemAdapter(),
        getRoot: () => root,
        getFolderByPath: path => path === folder.path ? folder : null,
        getFileByPath: path => path === sample.path ? sample : null,
        getAbstractFileByPath: () => null, // simulate a file not yet indexed
        async create(path, body) {
            assert.equal(files.has(path), false);
            assert.equal(body, "");
            files.set(path, body);
            return { path };
        },
    };
    class Plugin {
        registerEvent() {}
        registerObsidianProtocolHandler(id, handler) {
            assert.equal(id, manifest.id);
            this.protocol = handler;
        }
    }
    const api = {
        Platform: { isMacOS: mac }, Plugin, TFile, FileSystemAdapter,
        Notice: class { constructor(text) { calls.notices.push(text); } },
        normalizePath: path => path, getLanguage: () => lang,
    };
    const deps = { obsidian: api, electron: { shell: { showItemInFolder: p => calls.revealed.push(p) } } };
    const mod = {};
    runInNewContext(source, { module: mod, require: id => deps[id] });
    const plugin = new mod.exports();
    plugin.manifest = { ...manifest, dir: ".obsidian/plugins/" + manifest.id };
    plugin.app = { vault, workspace: {
        on(event, handler) { assert.equal(event, "file-menu"); plugin.menu = handler; },
        getLeaf: () => ({ openFile: async note => calls.opened.push(note.path) }),
    } };
    plugin.onload();
    function items(file) {
        const result = [];
        plugin.menu({ addItem(setup) {
            const item = {
                setTitle(text) { this.title = text; return this; },
                setIcon() { return this; },
                onClick(fn) { this.click = fn; return this; },
            };
            setup(item);
            result.push(item);
        } }, file, "file-explorer");
        return result;
    }
    const marker = plugin.manifest.dir + "/.finder-blank-note." + token;
    return { plugin, vault, marker, sample, folder, files, calls, items };
}

test("one file action, no duplicate on folders, no overwrites during rapid clicks", async () => {
    const { sample, folder, items, files, calls } = fixture();
    assert.equal(items(folder).length, 0);
    const menu = items(sample);
    assert.equal(menu.length, 1);
    assert.equal(menu[0].title, "新建 Markdown 文档");
    files.set("资料 #1/未命名.md", "original");
    await Promise.all([menu[0].click(), menu[0].click()]);
    assert.equal(files.get("资料 #1/未命名.md"), "original");
    assert.deepEqual(calls.opened, ["资料 #1/未命名 2.md", "资料 #1/未命名 3.md"]);
    assert.deepEqual(calls.notices, []);
});

for (const language of ["en", "zh-CN"]) {
    test("other platforms register no menu or URI handler (" + language + ")", () => {
        const { plugin, files, calls } = fixture(language, false);
        assert.equal(plugin.menu, undefined);
        assert.equal(plugin.protocol, undefined);
        assert.equal(files.size, 0);
        assert.equal(calls.notices.length, 1);
        assert.match(calls.notices[0], /macOS/);
    });
}

test("manifest declares desktop support and clearly states macOS only", () => {
    assert.equal(manifest.isDesktopOnly, true);
    assert.match(manifest.name, /macOS/);
    assert.match(manifest.description, /macOS only/);
    assert.equal(require("../versions.json")[manifest.version], manifest.minAppVersion);
});

test("English macOS file menu opens an English note", async () => {
    const { items, sample, calls } = fixture("en");
    await items(sample)[0].click();
    assert.deepEqual(calls.opened, ["资料 #1/Untitled.md"]);
});

for (const path of [".", "资料 #1"]) {
    test("Finder request works once in " + path, async () => {
        const { plugin, files, marker, calls } = fixture();
        files.set(marker, path);
        const send = () => plugin.protocol({ request: token, path: "ignored" });
        await Promise.all([send(), send()]);
        assert.equal(files.has(marker), false);
        assert.equal(files.size, 1);
        assert.deepEqual(calls.revealed, ["/test/" + (path === "." ? "" : path + "/") + "未命名.md"]);
        assert.deepEqual(calls.opened, []);
    });
}

test("URLs alone, expired requests and unsafe or unknown paths do not create notes", async () => {
    const { plugin, files, marker, vault } = fixture();
    for (const request of [undefined, token, "../" + token, ".", 45]) {
        await plugin.protocol({ request, path: "." });
    }
    for (const path of ["../escape", "/outside", ".obsidian", "a/../b", "x\\y", "a\nb", "unknown"]) {
        files.set(marker, path);
        await plugin.protocol({ request: token });
        assert.equal(files.size, 0);
    }
    files.set(marker, ".");
    vault.adapter.stat = async () => ({ type: "file", size: 1, mtime: 1 });
    await plugin.protocol({ request: token });
    assert.equal(files.size, 0);
});

test("write failure stops without trying another directory", async () => {
    const { vault, sample, items, calls, files } = fixture();
    let attempts = 0;
    vault.create = async () => { attempts++; throw new Error("read only"); };
    await items(sample)[0].click();
    assert.equal(attempts, 1);
    assert.equal(files.size, 0);
    assert.equal(calls.notices.length, 1);
});
