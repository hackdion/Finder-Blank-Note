#!/bin/sh
# Automator supplies the selection as argv. Do not evaluate folder names as code.
set -eu
umask 077
unset CDPATH
export LC_ALL=C
[ "$#" -eq 1 ] && [ -d "$1" ] || { echo 'Select one vault folder.' >&2; exit 1; }
case "$1" in
    *[[:cntrl:]]*|*\\*) echo 'Unsupported folder name.' >&2; exit 1 ;;
    /*) ;;
    *) echo 'Expected an absolute path.' >&2; exit 1 ;;
esac
folder=$(cd -P -- "$1" && printf '%s.' "$PWD")
folder=${folder%.}
case "$folder" in *[[:cntrl:]]*|*\\*) echo 'Unsupported folder name.' >&2; exit 1 ;; esac
vault="$folder"
plugin='.obsidian/plugins/finder-blank-note'
while [ "$vault" != / ] && [ ! -d "$vault/.obsidian" ]; do
    vault=$(/usr/bin/dirname "$vault")
done
dir="$vault/$plugin"
if [ "$vault" = / ] || [ ! -f "$dir/main.js" ] || [ ! -f "$dir/manifest.json" ] ||
    [ -L "$vault/.obsidian" ] || [ -L "$vault/.obsidian/plugins" ] || [ -L "$dir" ]; then
    echo 'Select a folder inside a vault with Finder Blank Note enabled.' >&2
    exit 1
fi
if [ "$vault" = "$folder" ]; then
    relative=.
else
    relative=${folder#"$vault"/}
    case "/$relative/" in */.*) echo 'Choose a visible folder.' >&2; exit 1 ;; esac
fi
# Do not put file paths or note contents in the URL. Encode the vault name.
name=${vault##*/}
encoded=$(printf '%s' "$name" | /usr/bin/hexdump -v -e '1/1 "%02X"' | /usr/bin/sed -E 's/(..)/%\1/g')
path=$(/usr/bin/mktemp "$dir/.finder-blank-note.XXXXXXXXXXXXXXXX")
trap '/bin/rm -f "$path"' EXIT
printf '%s' "$relative" > "$path"
/usr/bin/open -g "obsidian://finder-blank-note?vault=$encoded&request=${path##*.}"
# The plugin consumes the request immediately or at the end of app startup.
# If it is disabled, do not leave a pending path behind.
for i in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15; do
    [ -e "$path" ] || exit 0
    /bin/sleep 1
done
[ ! -e "$path" ] || { echo 'Open the vault, enable Finder Blank Note and retry.' >&2; exit 1; }
