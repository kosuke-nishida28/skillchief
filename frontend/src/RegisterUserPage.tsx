import { useEffect, useState, type FormEvent } from 'react';

type DepartmentsResponse = {
  departments: string[];
};

type CreatedUser = {
  id: string;
  name: string;
  department: string | null;
  email: string;
  created_at: string;
};

type CreateUserResponse = {
  user: CreatedUser;
};

const apiBase = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080/api';

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString('ja-JP');
}

export default function RegisterUserPage() {
  const [departments, setDepartments] = useState<string[]>([]);
  const [departmentsLoading, setDepartmentsLoading] = useState(true);
  const [name, setName] = useState('');
  const [department, setDepartment] = useState('');
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdUser, setCreatedUser] = useState<CreatedUser | null>(null);

  useEffect(() => {
    fetch(`${apiBase}/departments`)
      .then(async (res) => {
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        return res.json() as Promise<DepartmentsResponse>;
      })
      .then((data) => setDepartments(data.departments))
      .catch((err: unknown) => {
        setError(
          err instanceof Error
            ? `部署一覧の取得に失敗しました: ${err.message}`
            : '部署一覧の取得に失敗しました',
        );
      })
      .finally(() => setDepartmentsLoading(false));
  }, []);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      setError('氏名を入力してください。');
      setCreatedUser(null);
      return;
    }
    if (!trimmedEmail) {
      setError('メールアドレスを入力してください。');
      setCreatedUser(null);
      return;
    }

    setSubmitting(true);
    setError(null);
    setCreatedUser(null);

    fetch(`${apiBase}/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: JSON.stringify({
        name: trimmedName,
        department: department || null,
        email: trimmedEmail,
      }),
    })
      .then(async (res) => {
        const data = (await res.json()) as CreateUserResponse & { error?: string };
        if (!res.ok) {
          throw new Error(data.error ?? `HTTP ${res.status}`);
        }
        return data;
      })
      .then((data) => {
        setCreatedUser(data.user);
        setName('');
        setDepartment('');
        setEmail('');
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : 'Unknown error');
      })
      .finally(() => setSubmitting(false));
  };

  return (
    <main className="container">
      <h1>ユーザー登録</h1>
      <p className="search-hint">
        users テーブルに新しいユーザーを 1 件登録します。氏名とメールアドレスは必須です。
      </p>

      <form className="register-form" onSubmit={onSubmit}>
        <div className="form-field">
          <label htmlFor="user-name">氏名</label>
          <input
            id="user-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="name"
            required
          />
        </div>
        <div className="form-field">
          <label htmlFor="user-department">部署</label>
          <select
            id="user-department"
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            disabled={departmentsLoading}
          >
            <option value="">
              {departmentsLoading ? '読み込み中…' : '（未設定）'}
            </option>
            {departments.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>
        <div className="form-field">
          <label htmlFor="user-email">メールアドレス</label>
          <input
            id="user-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
          />
        </div>
        <button type="submit" className="search-button" disabled={submitting}>
          {submitting ? '登録中…' : '登録'}
        </button>
      </form>

      {error && <p className="error">登録に失敗しました: {error}</p>}
      {createdUser && (
        <section className="register-result" aria-live="polite">
          <h2>登録しました</h2>
          <dl>
            <div>
              <dt>ID</dt>
              <dd>{createdUser.id}</dd>
            </div>
            <div>
              <dt>氏名</dt>
              <dd>{createdUser.name}</dd>
            </div>
            <div>
              <dt>部署</dt>
              <dd>{createdUser.department ?? '—'}</dd>
            </div>
            <div>
              <dt>メール</dt>
              <dd>{createdUser.email}</dd>
            </div>
            <div>
              <dt>登録日時</dt>
              <dd>{formatDate(createdUser.created_at)}</dd>
            </div>
          </dl>
        </section>
      )}
    </main>
  );
}
