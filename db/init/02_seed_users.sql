-- 初回起動時のみ実行（01_users.sql の後）
-- generate_series で 100 万件を一括投入（個別 VALUES より高速）
INSERT INTO users (name, department, email, created_at)
SELECT
    'ユーザー ' || g::text AS name,
    (ARRAY['開発部', '人事部', '営業部', '総務部', '企画部'])[1 + ((g - 1) % 5)] AS department,
    'user' || g::text || '@example.com' AS email,
    NOW() - ((g - 1) || ' seconds')::interval AS created_at
FROM generate_series(1, 1000000) AS g;
