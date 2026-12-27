"""Build the optional, folder-only Finder Quick Action. Never install it."""
from pathlib import Path
from plistlib import dumps
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

BASE = Path(__file__).resolve().parent
DEST = BASE.parent / "dist" / "Finder-Blank-Note-Quick-Action.zip"
TITLE = "新建 Markdown 文档"
FINDER = "com.apple.finder"
FINDER_APP = "/System/Library/CoreServices/Finder.app"
SERVICE = {
    "NSBackgroundColorName": "background",
    "NSIconName": "NSTouchBarAddTemplate",
    "NSMenuItem": {"default": TITLE},
    "NSMessage": "runWorkflowAsService",
    "NSRequiredContext": {"NSApplicationIdentifier": FINDER},
    "NSSendFileTypes": ["public.folder"],
}


def workflow(script):
    params = {
        "COMMAND_STRING": script,
        "CheckedForUserDefaultShell": True,
        "inputMethod": 1,  # pass paths as separate arguments
        "shell": "/bin/sh",
        "source": "",
    }
    strings = {"Container": "List", "Types": ["com.apple.cocoa.string"]}
    action = {
        "AMAccepts": dict(strings, Optional=True),
        "AMActionVersion": "2.0.3",
        "AMApplication": ["Automator"],
        "AMParameterProperties": {key: {} for key in params},
        "AMProvides": strings,
        "ActionBundlePath": "/System/Library/Automator/Run Shell Script.action",
        "ActionName": "Run Shell Script",
        "ActionParameters": params,
        "BundleIdentifier": "com.apple.RunShellScript",
        "CFBundleVersion": "2.0.3",
        "CanShowSelectedItemsWhenRun": False,
        "CanShowWhenRun": True,
        "Category": ["AMCategoryUtilities"],
        "Class Name": "RunShellScriptAction",
        "InputUUID": "AFE27CD0-AA79-48DA-B9EB-9ED6E1530B90",
        "OutputUUID": "A9CDC75C-6E7B-40FE-960C-E7731C5FA74E",
        "UUID": "72981E72-7F78-4D2A-8DDE-83C34B3E568F",
        "arguments": {},
        "isViewVisible": 1,
        "location": "309.0, 309",
    }
    input_type = "com.apple.Automator.fileSystemObject.folder"
    no_output = "com.apple.Automator.nothing"
    metadata = {
        "applicationBundleID": FINDER,
        "applicationBundleIDsByPath": {FINDER_APP: FINDER},
        "applicationPath": FINDER_APP,
        "applicationPaths": [FINDER_APP],
        "inputTypeIdentifier": input_type,
        "outputTypeIdentifier": no_output,
        "presentationMode": 15,
        "processesInput": False,
        "serviceApplicationBundleID": FINDER,
        "serviceApplicationPath": FINDER_APP,
        "serviceInputTypeIdentifier": input_type,
        "serviceOutputTypeIdentifier": no_output,
        "serviceProcessesInput": False,
        "systemImageName": "doc.badge.plus",
        "useAutomaticInputType": False,
        "workflowTypeIdentifier": "com.apple.Automator.servicesMenu",
    }
    return {
        "AMApplicationBuild": "512",
        "AMApplicationVersion": "2.10",
        "AMDocumentVersion": "2",
        "actions": [{"action": action, "isViewVisible": 1}],
        "connectors": {},
        "workflowMetaData": metadata,
    }


def build():
    DEST.parent.mkdir(exist_ok=True)
    files = {
        "Info.plist": dumps({"NSServices": [SERVICE]}),
        "document.wflow": dumps(workflow((BASE / "request.sh").read_text(encoding="utf-8"))),
        "Resources/LICENSE": (BASE.parent / "LICENSE").read_bytes(),
    }
    with ZipFile(DEST, "w") as archive:
        for name, data in files.items():
            entry = ZipInfo(f"{TITLE}.workflow/Contents/{name}")
            entry.external_attr = 0o100644 << 16
            archive.writestr(entry, data, compress_type=ZIP_DEFLATED)
    print(DEST.name)


if __name__ == "__main__":
    build()
