import { useCallback, useEffect, useRef, useState } from 'react';

export type User = {
  id: string;
  name: string;
  department: string | null;
  email: string;
  created_at: string;
};

type DepartmentsResponse = {
  departments: string[];
};

type UsersResponse = {
  users: User[];
};

const apiBase = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080/api';

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString('ja-JP');
}

function formatSeconds(ms: number): string {
  return `${(ms / 1000).toFixed(2)} 秒`;
}

type LoadTiming = {
  apiMs: number;
  dataReadyMs: number;
  displayMs: number;
};

function TimingStats({
  title,
  timing,
  users,
  searchQuery,
}: {
  title: string;
  timing: LoadTiming;
  users: User[];
  searchQuery: string;
}) {
  if (timing.displayMs <= 0) {
    return null;
  }

  return (
    <section className="timing-stats" aria-label={title}>
      <h2>{title}</h2>
      <dl>
        <div>
          <dt>検索条件（部署）</dt>
          <dd>{searchQuery}</dd>
        </div>
        <div>
          <dt>検索ボタン押下〜一覧表示まで</dt>
          <dd>{formatSeconds(timing.displayMs)}</dd>
        </div>
        <div>
          <dt>うち API 取得（通信・DB・JSON 解析）</dt>
          <dd>{formatSeconds(timing.apiMs)}</dd>
        </div>
        <div>
          <dt>うち データ反映まで（React state 更新まで）</dt>
          <dd>{formatSeconds(timing.dataReadyMs)}</dd>
        </div>
        <div>
          <dt>うち 描画処理（state 反映後〜表示）</dt>
          <dd>{formatSeconds(timing.displayMs - timing.dataReadyMs)}</dd>
        </div>
        <div>
          <dt>表示件数</dt>
          <dd>{users.length.toLocaleString('ja-JP')} 件（最大 100 件）</dd>
        </div>
      </dl>
    </section>
  );
}

export default function UsersPage() {
  const [departments, setDepartments] = useState<string[]>([]);
  const [selectedDepartment, setSelectedDepartment] = useState('');
  const [activeDepartment, setActiveDepartment] = useState('');
  const [users, setUsers] = useState<User[]>([]);
  const [departmentsLoading, setDepartmentsLoading] = useState(true);
  const [searchLoading, setSearchLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [timing, setTiming] = useState<LoadTiming | null>(null);
  const loadStartedAt = useRef(0);
  const requestId = useRef(0);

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

  const runSearch = useCallback(() => {
    if (!selectedDepartment) {
      setValidationError('部署を選択してください。');
      return;
    }

    setValidationError(null);
    const currentRequest = ++requestId.current;
    loadStartedAt.current = performance.now();
    setSearchLoading(true);
    setError(null);
    setTiming(null);
    setUsers([]);
    setActiveDepartment(selectedDepartment);

    const params = new URLSearchParams({ department: selectedDepartment });

    fetch(`${apiBase}/users?${params}`)
      .then(async (res) => {
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const data = (await res.json()) as UsersResponse;
        const apiMs = performance.now() - loadStartedAt.current;
        return { data, apiMs };
      })
      .then(({ data, apiMs }) => {
        if (currentRequest !== requestId.current) {
          return;
        }
        setUsers(data.users);
        setTiming({
          apiMs,
          dataReadyMs: performance.now() - loadStartedAt.current,
          displayMs: 0,
        });
      })
      .catch((err: unknown) => {
        if (currentRequest !== requestId.current) {
          return;
        }
        setError(err instanceof Error ? err.message : 'Unknown error');
        setUsers([]);
        setTiming(null);
      })
      .finally(() => {
        if (currentRequest === requestId.current) {
          setSearchLoading(false);
        }
      });
  }, [selectedDepartment]);

  useEffect(() => {
    if (searchLoading || error || !timing || timing.displayMs > 0) {
      return;
    }

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const displayMs = performance.now() - loadStartedAt.current;
        setTiming((prev) => (prev ? { ...prev, displayMs } : prev));
      });
    });
  }, [searchLoading, error, users, timing?.dataReadyMs]);

  const hasSearched = activeDepartment.length > 0;
  const showResults = hasSearched && !searchLoading;

  return (
    <main className="container">
      <h1>ユーザー検索</h1>

      <form
        className="search-form"
        onSubmit={(e) => {
          e.preventDefault();
          runSearch();
        }}
        role="search"
      >
        <label htmlFor="department-search">部署で検索</label>
        <div className="search-row">
          <select
            id="department-search"
            value={selectedDepartment}
            onChange={(e) => {
              setSelectedDepartment(e.target.value);
              setValidationError(null);
            }}
            disabled={departmentsLoading || departments.length === 0}
          >
            <option value="">
              {departmentsLoading ? '読み込み中…' : '部署を選択'}
            </option>
            {departments.map((department) => (
              <option key={department} value={department}>
                {department}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="search-button"
            disabled={searchLoading || departmentsLoading}
          >
            検索
          </button>
        </div>
        <p className="search-hint">
          登録されている部署を選択して検索します。登録日時の新しい順に最大 100
          件を表示し、検索ボタン押下後の一覧表示までの時間を計測します。
        </p>
      </form>

      {validationError && <p className="error">{validationError}</p>}
      {timing && (
        <TimingStats
          title="検索時間"
          timing={timing}
          users={users}
          searchQuery={activeDepartment}
        />
      )}

      {searchLoading && <p>検索中…</p>}
      {error && <p className="error">{error}</p>}
      {!hasSearched && !searchLoading && !validationError && !departmentsLoading && (
        <p className="search-prompt">部署を選択し、検索ボタンを押してください。</p>
      )}
      {showResults && !error && users.length === 0 && (
        <p>「{activeDepartment}」に一致するユーザーは見つかりませんでした。</p>
      )}
      {showResults && !error && users.length > 0 && (
        <div className="table-wrap">
          <table className="users-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>氏名</th>
                <th>部署</th>
                <th>メール</th>
                <th>登録日時</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <td>{user.id}</td>
                  <td>{user.name}</td>
                  <td>{user.department ?? '—'}</td>
                  <td>{user.email}</td>
                  <td>{formatDate(user.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
