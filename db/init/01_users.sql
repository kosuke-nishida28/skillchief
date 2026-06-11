-- 初回起動時のみ実行（postgres データボリュームが空のとき）
CREATE TABLE users (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    department VARCHAR(255),
    email VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 最速
CREATE INDEX idx_users_department_created_at
ON users (department, created_at DESC);

-- departmentだけ
--CREATE INDEX idx_users_department
--ON users (department);

-- created_at DESC, department
--CREATE INDEX idx_users_created_at_department
--ON users (created_at DESC, department);