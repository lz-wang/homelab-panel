"""Validate the exact release file set and publish without overwriting assets."""
import argparse
import hashlib
import json
import os
import re
import subprocess
import tempfile
from pathlib import Path


def archives(version):
    return {
        f"homelab-panel_{version}_{system}_{arch}." + ("zip" if system == "windows" else "tar.gz")
        for system in ("linux", "darwin", "windows")
        for arch in ("amd64", "arm64")
    }


def digest(path):
    result = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            result.update(chunk)
    return result.hexdigest()


def validate(folder, version):
    if not re.fullmatch(r"(0|[1-9][0-9]*)(\.(0|[1-9][0-9]*)){2}", version):
        raise SystemExit("Invalid release version")
    names = archives(version)
    expected = names | {name + ".sha256" for name in names} | {"checksums.txt"}
    if {path.name for path in folder.iterdir()} != expected:
        raise SystemExit("Missing or unexpected release files")
    files = [folder / name for name in sorted(expected)]
    if any(p.is_symlink() or not p.is_file() or not p.stat().st_size for p in files):
        raise SystemExit("Invalid release file")
    sums = []
    for name in names:
        line = f"{digest(folder / name)}  {name}"
        if (folder / (name + ".sha256")).read_text().splitlines() != [line]:
            raise SystemExit(f"Checksum mismatch for {name}")
        sums.append(line)
    if sorted((folder / "checksums.txt").read_text().splitlines()) != sorted(sums):
        raise SystemExit("Invalid checksums.txt")
    return files


def existing(repo, tag):
    result = subprocess.run(
        ["gh", "api", f"repos/{repo}/releases/tags/{tag}"], capture_output=True, text=True
    )
    if result.returncode:
        if "(HTTP 404)" in result.stderr:
            return None
        raise SystemExit("Cannot read the release")
    release = json.loads(result.stdout)
    if release["tag_name"] != tag or release["draft"] or release["prerelease"]:
        raise SystemExit("Unexpected release state")
    return release


def missing(files, release, repo, tag):
    local = {path.name: path for path in files}
    remote = {asset["name"] for asset in release["assets"]}
    if remote - local.keys() or len(remote) != len(release["assets"]):
        raise SystemExit("Unexpected remote release files")
    if remote:
        with tempfile.TemporaryDirectory() as tmp:
            subprocess.run(["gh", "release", "download", tag, "--repo", repo, "--dir", tmp], check=True)
            if {p.name for p in Path(tmp).iterdir()} != remote:
                raise SystemExit("Remote release changed during verification")
            for name in remote:
                if digest(Path(tmp) / name) != digest(local[name]):
                    raise SystemExit(f"Refusing to replace {name}")
    return [path for path in files if path.name not in remote]


def publish(files, repo, tag, options):
    release = existing(repo, tag)
    if release is None:
        subprocess.run(["gh", "release", "create", tag, "--repo", repo, *options, *files], check=True)
    else:
        pending = missing(files, release, repo, tag)
        if not pending:
            print("Verified existing release")
            return release
        subprocess.run(["gh", "release", "upload", tag, "--repo", repo, *pending], check=True)
    release = existing(repo, tag)
    if release is None or missing(files, release, repo, tag):
        raise SystemExit("Incomplete upload")
    return release


def sync_notes(release, repo, tag, notes_file):
    notes = notes_file.read_text().strip()

    def matches(info):
        return info and info["name"] == tag and (info["body"] or "").strip() == notes

    if not matches(release):
        subprocess.run(["gh", "release", "edit", tag, "--repo", repo, "--title", tag,
                        "--notes-file", notes_file], check=True)
        if not matches(existing(repo, tag)):
            raise SystemExit("Release notes differ from CHANGELOG")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path)
    parser.add_argument("version")
    parser.add_argument("--tag")
    parser.add_argument("--repo", default=os.getenv("GITHUB_REPOSITORY"))
    parser.add_argument("--notes-file", type=Path)
    args = parser.parse_args()
    files = validate(args.folder, args.version)
    if args.tag:
        if args.tag != f"v{args.version}" or not args.repo:
            parser.error("Release tag or repository does not match")
        if not args.notes_file or not args.notes_file.read_text().strip():
            parser.error("Release notes required")
        options = ["--title", args.tag, "--notes-file", args.notes_file, "--verify-tag"]
        release = publish(files, args.repo, args.tag, options)
        sync_notes(release, args.repo, args.tag, args.notes_file)
