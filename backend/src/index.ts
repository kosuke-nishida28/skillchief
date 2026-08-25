import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import pg from 'pg';

const { Pool } = pg;
const port = Number(process.env.PORT ?? 3000);
const databaseUrl =
  process.env.DATABASE_URL ?? 'postgresql://app:app@db:5432/app';

const pool = new Pool({ connectionString: databaseUrl });
const app = new Hono();

app.get('/health', async (c) => {
  try {
    await pool.query('SELECT 1');
    return c.json({ status: 'ok', database: 'connected' });
  } catch {
    return c.json({ status: 'degraded', database: 'disconnected' }, 503);
  }
});

app.get('/', (c) => c.json({ message: 'Hono API (dev)' }));

app.get('/departments', async (c) => {
  try {
    const result = await pool.query<{ department: string }>(
      `SELECT DISTINCT department
       FROM users
       WHERE department IS NOT NULL
       ORDER BY department`,
    );
    return c.json({ departments: result.rows.map((row) => row.department) });
  } catch {
    return c.json({ error: 'Failed to fetch departments' }, 500);
  }
});

app.get('/users', async (c) => {
  const department = c.req.query('department')?.trim();

  if (!department) {
    return c.json({ error: 'department is required' }, 400);
  }

  try {
    const result = await pool.query<{
      id: string;
      name: string;
      department: string | null;
      email: string;
      created_at: Date;
    }>(
      `SELECT id, name, department, email, created_at
       FROM users
       WHERE department = $1
       ORDER BY created_at DESC
       LIMIT 100`,
      [department],
    );
    return c.json({ users: result.rows });
  } catch {
    return c.json({ error: 'Failed to fetch users' }, 500);
  }
});

app.post('/users', async (c) => {
  const contentType = c.req.header('content-type') ?? '';
  if (!contentType.toLowerCase().startsWith('application/json')) {
    return c.json(
      { error: '何らかの理由により登録に失敗しました。' },
      415,
    );
  }

  let body: { name?: unknown; department?: unknown; email?: unknown };
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: 'Invalid JSON body' }, 400);
  }

  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const department =
    typeof body.department === 'string' ? body.department.trim() : '';

  if (!name) {
    return c.json({ error: 'name is required' }, 400);
  }
  if (!email) {
    return c.json({ error: 'email is required' }, 400);
  }

  try {
    const result = await pool.query<{
      id: string;
      name: string;
      department: string | null;
      email: string;
      created_at: Date;
    }>(
      `INSERT INTO users (name, department, email)
       VALUES ($1, $2, $3)
       RETURNING id, name, department, email, created_at`,
      [name, department || null, email],
    );
    return c.json({ user: result.rows[0] }, 201);
  } catch {
    return c.json({ error: 'Failed to create user' }, 500);
  }
});

serve({ fetch: app.fetch, port }, (info) => {
  console.log(`Backend listening on http://localhost:${info.port}`);
});
