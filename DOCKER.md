# Docker 開発環境

## 構成

| サービス | 役割 | ホストからのアクセス |
|----------|------|----------------------|
| nginx | リバースプロキシ | http://localhost:8080 |
| frontend | React (Vite) | http://localhost:5173 |
| backend | Hono (Node.js) | http://localhost:3000 |
| db | PostgreSQL | localhost:5432 |

- フロント: `/` → Vite
- API: `/api/*` → Hono（例: `/api/health`）

## 起動

```bash
cp .env.example .env   # 任意（デフォルト値あり）
docker compose up --build
```

初回はイメージのビルドと `npm install` に数分かかることがあります。

## 停止

```bash
docker compose down
```

DB データを消す場合:

```bash
docker compose down -v
```

## 開発メモ

- `frontend/`・`backend/` はボリュームマウントされ、ホストの編集がコンテナに反映されます。
- `node_modules` は名前付きボリュームでコンテナ側に保持されます（ホストの OS と食い違わないため）。
