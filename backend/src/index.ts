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

serve({ fetch: app.fetch, port }, (info) => {
  console.log(`Backend listening on http://localhost:${info.port}`);
});
