#!/usr/bin/env python3
"""
Sync landing/censor-studio.zip with the latest commit from
https://github.com/Abrar-Husain-870/Censor-Studio.git (branch: main).

Safe to run locally, in Netlify build commands, or in GitHub Actions.
"""

from __future__ import annotations

import argparse
import json
import os
import shutil
import stat
import subprocess
import tempfile
import zipfile
from datetime import datetime, timezone
from pathlib import Path

APP_REPO_URL = "https://github.com/Abrar-Husain-870/Censor-Studio.git"
APP_BRANCH = "main"

ROOT_DIR = Path(__file__).resolve().parent.parent
LANDING_DIR = ROOT_DIR / "landing"
ZIP_PATH = LANDING_DIR / "censor-studio.zip"
STATE_PATH = LANDING_DIR / ".app-sync.json"

EXCLUDED_DIRS = {
    ".git",
    ".github",
    ".venv",
    "venv",
    "__pycache__",
    ".pytest_cache",
    ".mypy_cache",
    "landing",
    "node_modules",
}

EXCLUDED_FILES = {".DS_Store", "Thumbs.db"}


def _handle_remove_readonly(func, path, exc_info):
    os.chmod(path, stat.S_IWRITE)
    func(path)


def get_remote_sha() -> str:
    result = subprocess.run(
        ["git", "ls-remote", APP_REPO_URL, f"refs/heads/{APP_BRANCH}"],
        capture_output=True,
        text=True,
        check=True,
    )
    line = result.stdout.strip().splitlines()[0]
    return line.split()[0]


def read_synced_state() -> dict:
    if not STATE_PATH.exists():
        return {}
    try:
        return json.loads(STATE_PATH.read_text(encoding="utf-8"))
    except (json.JSONDecodeError, OSError):
        return {}


def build_zip_from_repo(clone_dir: Path, out_zip: Path) -> int:
    tmp_zip = out_zip.with_suffix(".zip.tmp")
    file_count = 0

    with zipfile.ZipFile(tmp_zip, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
        for current_root, dirs, files in os.walk(clone_dir):
            dirs[:] = sorted(d for d in dirs if d not in EXCLUDED_DIRS)
            files.sort()

            rel_root = Path(current_root).relative_to(clone_dir)
            for filename in files:
                if filename in EXCLUDED_FILES or filename.endswith((".pyc", ".pyo")):
                    continue

                src_file = Path(current_root) / filename
                arc_name = Path("censor-studio") / rel_root / filename
                info = zipfile.ZipInfo.from_file(src_file, arcname=arc_name.as_posix())
                info.compress_type = zipfile.ZIP_DEFLATED
                # Preserve executable permissions for .sh scripts
                if filename.endswith(".sh"):
                    info.external_attr = (0o755 & 0xFFFF) << 16

                with src_file.open("rb") as fh:
                    zf.writestr(info, fh.read())
                file_count += 1

    tmp_zip.replace(out_zip)
    return file_count


def sync_app_zip(force: bool = False) -> bool:
    LANDING_DIR.mkdir(parents=True, exist_ok=True)
    remote_sha = get_remote_sha()
    state = read_synced_state()

    if not force and ZIP_PATH.exists() and state.get("commit") == remote_sha:
        print(f"censor-studio.zip is already up to date ({remote_sha[:7]}).")
        return False

    print(f"Syncing Censor-Studio ({APP_BRANCH} @ {remote_sha[:7]}) -> {ZIP_PATH} ...")
    tmp_dir = Path(tempfile.mkdtemp(prefix="censor-studio-sync-"))
    try:
        subprocess.run(
            [
                "git",
                "clone",
                "--depth",
                "1",
                "--branch",
                APP_BRANCH,
                APP_REPO_URL,
                str(tmp_dir),
            ],
            check=True,
        )
        file_count = build_zip_from_repo(tmp_dir, ZIP_PATH)
    finally:
        shutil.rmtree(tmp_dir, onerror=_handle_remove_readonly)

    state_payload = {
        "repo": APP_REPO_URL,
        "branch": APP_BRANCH,
        "commit": remote_sha,
        "files": file_count,
        "sizeBytes": ZIP_PATH.stat().st_size,
        "updatedAt": datetime.now(timezone.utc).isoformat(),
    }
    STATE_PATH.write_text(json.dumps(state_payload, indent=2) + "\n", encoding="utf-8")
    print(f"Updated censor-studio.zip ({file_count} files, {ZIP_PATH.stat().st_size:,} bytes).")
    return True


def main() -> None:
    parser = argparse.ArgumentParser(description="Sync landing/censor-studio.zip from Censor-Studio repo.")
    parser.add_argument("--force", action="store_true", help="Rebuild ZIP even if commit SHA matches.")
    args = parser.parse_args()
    sync_app_zip(force=args.force)


if __name__ == "__main__":
    main()

