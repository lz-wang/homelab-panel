#!/usr/bin/env bash
# Inspect the binary inside one make dist archive. Execute only the native target.
set -euo pipefail

version=$1
os=$2
arch=$3
archive="dist/homelab-panel_${version}_${os}_${arch}"
scratch=$(mktemp -d)
trap 'rm -rf -- "$scratch"' EXIT
binary="$scratch/homelab-panel"
if [[ "$os" == windows ]]; then
    binary+=.exe
    unzip -q "$archive.zip" homelab-panel.exe -d "$scratch"
else
    tar -xzf "$archive.tar.gz" -C "$scratch" ./homelab-panel
    test -x "$binary"
fi

go version -m "$binary" > "$scratch/build-info"
grep -q "GOOS=$os$" "$scratch/build-info"
grep -q "GOARCH=$arch$" "$scratch/build-info"
grep -q 'CGO_ENABLED=0$' "$scratch/build-info"
if [[ "$os/$arch" == "$(go env GOHOSTOS)/$(go env GOHOSTARCH)" ]]; then
    test "$("$binary" version)" = "$version"
    "$binary" serve --help
fi
