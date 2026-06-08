#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR"

info() {
  echo "[setup] $*"
}

warn() {
  echo "[setup] 警告: $*" >&2
}

require_command() {
  if ! command -v "$1" >/dev/null 2>&1; then
    echo "[setup] エラー: コマンドが見つかりません: $1" >&2
    exit 1
  fi
}

if [[ "$(uname -s)" != "Linux" ]]; then
  echo "[setup] エラー: このスクリプトは Linux (Ubuntu 22.04 想定) 向けです。" >&2
  exit 1
fi

if [[ -r /etc/os-release ]]; then
  # shellcheck disable=SC1091
  . /etc/os-release
  if [[ "${ID:-}" != "ubuntu" ]]; then
    warn "Ubuntu 以外の環境です (${PRETTY_NAME:-unknown})。動作しない可能性があります。"
  elif [[ "${VERSION_ID:-}" != "22.04" ]]; then
    warn "Ubuntu 22.04 以外のバージョンです (${VERSION_ID:-unknown})。動作しない可能性があります。"
  fi
fi

if [[ "${EUID:-$(id -u)}" -eq 0 ]]; then
  echo "[setup] エラー: root ではなく通常ユーザーで実行してください。" >&2
  exit 1
fi

info "プロジェクトルート: ${ROOT_DIR}"

info "基本パッケージをインストールします..."
sudo apt-get update
sudo apt-get install -y ca-certificates curl gnupg git python3

install_docker_engine() {
  if command -v docker >/dev/null 2>&1; then
    info "Docker は既にインストール済みです: $(docker --version)"
    return
  fi

  info "Docker Engine をインストールします..."
  sudo install -m 0755 -d /etc/apt/keyrings
  if [[ ! -f /etc/apt/keyrings/docker.gpg ]]; then
    curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
    sudo chmod a+r /etc/apt/keyrings/docker.gpg
  fi

  if [[ ! -f /etc/apt/sources.list.d/docker.list ]]; then
    echo \
      "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu \
      $(. /etc/os-release && echo "${VERSION_CODENAME}") stable" | \
      sudo tee /etc/apt/sources.list.d/docker.list >/dev/null
  fi

  sudo apt-get update
  sudo apt-get install -y \
    docker-ce \
    docker-ce-cli \
    containerd.io \
    docker-buildx-plugin \
    docker-compose-plugin
}

install_docker_engine

if ! docker compose version >/dev/null 2>&1; then
  echo "[setup] エラー: docker compose が利用できません。" >&2
  exit 1
fi

info "Docker Compose: $(docker compose version)"

info "現在のユーザーを docker グループに追加します..."
if id -nG "$USER" | tr ' ' '\n' | grep -qx docker; then
  info "ユーザー ${USER} は既に docker グループに所属しています。"
else
  sudo usermod -aG docker "$USER"
  info "ユーザー ${USER} を docker グループに追加しました。"
fi

fix_docker_credentials() {
  local config="${HOME}/.docker/config.json"
  mkdir -p "${HOME}/.docker"

  python3 - <<'PY'
import json
from pathlib import Path

config_path = Path.home() / ".docker" / "config.json"
data = {}

if config_path.exists():
    text = config_path.read_text(encoding="utf-8").strip()
    if text:
        data = json.loads(text)

removed = []
for key in ("credsStore", "credHelpers"):
    if key in data:
        data.pop(key)
        removed.append(key)

config_path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

if removed:
    print(f"[setup] ~/.docker/config.json から削除しました: {', '.join(removed)}")
else:
    print("[setup] ~/.docker/config.json を確認しました（Docker Desktop 用設定はありません）")
PY
}

fix_docker_credentials

start_docker_daemon() {
  if command -v systemctl >/dev/null 2>&1 && systemctl is-system-running >/dev/null 2>&1; then
    info "Docker サービスを起動・有効化します (systemd)..."
    sudo systemctl enable --now docker
  else
    info "Docker サービスを起動します (service)..."
    sudo service docker start
  fi
}

start_docker_daemon

if [[ -f .env.example && ! -f .env ]]; then
  cp .env.example .env
  info ".env を .env.example から作成しました。"
elif [[ -f .env ]]; then
  info ".env は既に存在するためスキップしました。"
else
  warn ".env.example が見つかりません。.env は手動で作成してください。"
fi

info "セットアップが完了しました。"
echo
echo "次の手順を手動で実行してください:"
echo "  1. docker グループを反映するため、WSL / ターミナルを一度閉じて開き直す"
echo "     （または: newgrp docker）"
echo "  2. docker pull hello-world で動作確認（任意）"
echo "  3. docker compose up --build でアプリを起動"
echo "  4. ブラウザで http://localhost:8080 を開く"
echo

if ! id -nG "$USER" | tr ' ' '\n' | grep -qx docker; then
  warn "このシェルではまだ docker グループが有効になっていません。ターミナルを開き直してください。"
elif ! docker info >/dev/null 2>&1; then
  warn "docker コマンドがまだ使えません。ターミナルを開き直すか 'newgrp docker' を実行してください。"
else
  info "このシェルから docker コマンドが利用可能です。"
fi
