# データベース初期化

`db/init/` 内の `.sql` は PostgreSQL コンテナの **初回起動時**（`postgres_data` ボリュームが空のとき）に自動実行されます。

## users テーブル

初回起動時に `02_seed_users.sql` でサンプルユーザー **100 万件** が投入されます（`generate_series` による一括 INSERT。初回起動は数十秒〜数分かかる場合があります）。

| 項目 | 内容 |
|------|------|
| name | `ユーザー 1` 〜 `ユーザー 1000000` |
| department | 開発部・人事部・営業部・総務部・企画部をローテーション |
| email | `user1@example.com` 〜 `user1000000@example.com` |
| created_at | 投入時点から `(id - 1)` 秒前の日時（行ごとに異なる） |

| カラム | 型 | 備考 |
|--------|-----|------|
| id | BIGSERIAL | 主キー（自動採番） |
| name | VARCHAR(255) | NOT NULL |
| department | VARCHAR(255) | NULL 可 |
| email | VARCHAR(255) | NOT NULL |
| created_at | TIMESTAMPTZ | NOT NULL、デフォルト `NOW()` |

初期状態では `department` / `created_at` にインデックスは付与されません。

## 既に DB を起動済みの場合

初期化 SQL は再実行されません。作り直すとき:

```bash
docker compose down -v
docker compose up --build
```

## 確認

```bash
docker compose exec db psql -U app -d app -c "\d users"
docker compose exec db psql -U app -d app -c "SELECT COUNT(*) FROM users;"
```
