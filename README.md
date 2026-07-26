# 環境構築手順

## 前提

- Windows 11
- PowerShellを**管理者権限**で起動してください。

---

## 1. WSLのインストール

### インストール状況の確認

```powershell
wsl --status
```

### WSLが未インストールの場合

```powershell
wsl --install
```

### 使用可能なディストリビューションの確認

```powershell
wsl --list --online
```

### Ubuntuのインストール

```powershell
wsl --install -d Ubuntu
```

---

## 2. プロジェクトのセットアップ（WSL上で実施）

### 作業ディレクトリの作成

```bash
mkdir -p work/webapp
cd work/webapp
```

### リポジトリのクローン

```bash
git clone https://github.com/kosuke-nishida28/skillchief .
```

### セットアップスクリプトの実行

```bash
./setup.sh
```

> [!NOTE]
> Dockerのインストールなどが実行されます。  
> メッセージが表示された場合は、一度WSLを終了して再度起動してください。

### アプリケーションの起動

```bash
cd work/webapp
docker compose up --build
```

---

## 3. 動作確認

ブラウザで以下へアクセスしてください。

```
http://localhost:8080
```

---

# 補足

## インストールディレクトリ

`username` の部分はWindowsのログインユーザー名に置き換えてください。

```text
\\wsl.localhost\Ubuntu\home\username\work\webapp
```

---

## DBを初期化する

```bash
docker compose down -v
```

---

## DBへ接続する

```bash
docker compose exec db psql -U app -d app
```

---

# ソースコード構成

## DB初期化SQL

```
db/init/
├── 01_user.sql
└── 02_seed_users.sql
```

## API

```
backend/src/index.ts
```

## フロントエンド

```
frontend/src/UserPage.tsx
```