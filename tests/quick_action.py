"""Run the packaged macOS action against fixtures without opening an app."""
from pathlib import Path
from plistlib import dumps, loads
from subprocess import run
from tempfile import TemporaryDirectory
from urllib.parse import parse_qs, urlsplit
from zipfile import ZipFile
import re

root = Path(__file__).resolve().parents[1]
with TemporaryDirectory() as directory:
    tmp = Path(directory).resolve()
    with ZipFile(root / "dist" / "Finder-Blank-Note-Quick-Action.zip") as archive:
        assert archive.testzip() is None
        archive.extractall(tmp)
    bundle = next(tmp.glob("*.workflow"))
    service = loads((bundle / "Contents/Info.plist").read_bytes())["NSServices"]
    assert len(service) == 1 and service[0]["NSSendFileTypes"] == ["public.folder"]
    assert (bundle / "Contents/Resources/LICENSE").read_bytes() == (root / "LICENSE").read_bytes()
    doc = bundle / "Contents/document.wflow"
    data = loads(doc.read_bytes())
    assert len(data["actions"]) == 1
    params = data["actions"][0]["action"]["ActionParameters"]
    script = params["COMMAND_STRING"]
    assert script == (root / "macos/request.sh").read_text()
    assert script.count("/usr/bin/open -g ") == 1
    # Capture the URI and move the pending request aside as a mock receiver.
    params["COMMAND_STRING"] = script.replace("/usr/bin/open -g ", 'printf "%s" > "$dir/uri" ')
    params["COMMAND_STRING"] = params["COMMAND_STRING"].replace(
        "# The plugin consumes", '/bin/mv "$path" "$dir/received"\n# The plugin consumes')
    doc.write_bytes(dumps(data))

    def invoke(path):
        return run(["/usr/bin/automator", "-i", str(path), str(bundle)],
                   capture_output=True, text=True, timeout=25)

    assert invoke(tmp).returncode != 0
    vault = tmp / "测试 & Demo+"
    plugin = vault / ".obsidian/plugins/finder-blank-note"
    plugin.mkdir(parents=True)
    for item in ("manifest.json", "main.js"):
        (plugin / item).touch()
    for name in (".", "引用 #1 & $ (abc)'"):
        target = vault / name
        target.mkdir(exist_ok=True)
        result = invoke(target)
        assert result.returncode == 0, result.stderr
        uri = urlsplit((plugin / "uri").read_text())
        assert uri.scheme == "obsidian" and uri.netloc == "finder-blank-note"
        query = parse_qs(uri.query)
        assert set(query) == {"vault", "request"}
        assert query["vault"] == [vault.name]
        assert re.fullmatch("[A-Za-z0-9]{16}", query["request"][0])
        assert (plugin / "received").read_text() == name
        assert not list(plugin.glob(".finder-blank-note.*"))
    assert invoke(plugin).returncode != 0
    print("Quick Action OK. Checked archive, folder filtering, UTF-8, request and cleanup.")
