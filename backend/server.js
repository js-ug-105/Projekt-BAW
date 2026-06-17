import express from 'express';
import pg from 'pg';
import { createClient } from 'redis';
import cors from 'cors';
import fs from 'fs';
import session from 'express-session';
import { RedisStore } from 'connect-redis';
import passport from 'passport';
import { Strategy as GitHubStrategy } from 'passport-github2';

const app = express();
app.use(cors({ origin: process.env.APP_URL || 'http://localhost:8080', credentials: true }));
app.use(express.json());

// ── Secrets ────────────────────────────────────────────────────────────────
const dbPassword    = fs.readFileSync(process.env.DB_PASSWORD_FILE,    'utf8').trim();
const redisPassword = fs.readFileSync(process.env.REDIS_PASSWORD_FILE, 'utf8').trim();
const sessionSecret = fs.readFileSync(process.env.SESSION_SECRET_FILE, 'utf8').trim();

// ── PostgreSQL ─────────────────────────────────────────────────────────────
const pool = new pg.Pool({
  user:     process.env.DB_USER,
  host:     process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: dbPassword,
  port:     5432,
});

// ── Redis ──────────────────────────────────────────────────────────────────
const redisClient = createClient({
  url: `redis://:${redisPassword}@${process.env.REDIS_HOST}:6379`,
});
await redisClient.connect().catch(console.error);

// ── Session store (Redis) ──────────────────────────────────────────────────
app.use(session({
  store: new RedisStore({ client: redisClient }),
  secret: sessionSecret,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: false,          // true jeśli HTTPS
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 dni
  },
}));

// ── Passport / GitHub OAuth ────────────────────────────────────────────────
passport.use(new GitHubStrategy(
  {
    clientID:     process.env.GITHUB_CLIENT_ID,
    clientSecret: process.env.GITHUB_CLIENT_SECRET,
    callbackURL:  process.env.GITHUB_CALLBACK_URL || 'http://localhost:8080/auth/github/callback',
  },
  async (_accessToken, _refreshToken, profile, done) => {
    try {
      // Upsert użytkownika — zapisujemy github_id i nazwę
      const result = await pool.query(
        `INSERT INTO users (github_id, username, avatar_url)
         VALUES ($1, $2, $3)
         ON CONFLICT (github_id) DO UPDATE
           SET username   = EXCLUDED.username,
               avatar_url = EXCLUDED.avatar_url
         RETURNING *`,
        [profile.id, profile.username, profile.photos?.[0]?.value ?? null],
      );
      return done(null, result.rows[0]);
    } catch (err) {
      return done(err);
    }
  },
));

passport.serializeUser((user, done) => done(null, user.id));
passport.deserializeUser(async (id, done) => {
  try {
    const result = await pool.query('SELECT * FROM users WHERE id = $1', [id]);
    done(null, result.rows[0] ?? false);
  } catch (err) {
    done(err);
  }
});

app.use(passport.initialize());
app.use(passport.session());

// ── DB Schema ──────────────────────────────────────────────────────────────
await pool.query(`
  CREATE TABLE IF NOT EXISTS users (
    id         SERIAL PRIMARY KEY,
    github_id  VARCHAR(64) UNIQUE NOT NULL,
    username   VARCHAR(255) NOT NULL,
    avatar_url TEXT
  );

  CREATE TABLE IF NOT EXISTS tasks (
    id        SERIAL PRIMARY KEY,
    user_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title     VARCHAR(255) NOT NULL,
    completed BOOLEAN DEFAULT false
  );
`);

// ── Auth middleware ────────────────────────────────────────────────────────
function requireAuth(req, res, next) {
  if (req.isAuthenticated()) return next();
  res.status(401).json({ error: 'Unauthorized' });
}

// ── Auth routes ────────────────────────────────────────────────────────────
app.get('/auth/github',
  passport.authenticate('github', { scope: ['read:user'] }),
);

app.get('/auth/github/callback',
  passport.authenticate('github', { failureRedirect: '/?error=auth_failed' }),
  (_req, res) => res.redirect('/'),
);

app.get('/auth/logout', (req, res, next) => {
  req.logout((err) => {
    if (err) return next(err);
    res.redirect('/');
  });
});

app.get('/auth/me', (req, res) => {
  if (!req.isAuthenticated()) return res.status(401).json({ user: null });
  const { id, username, avatar_url } = req.user;
  res.json({ user: { id, username, avatar_url } });
});

// ── Health ─────────────────────────────────────────────────────────────────
app.get('/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    await redisClient.ping();
    res.status(200).json({ status: 'OK', database: 'connected', redis: 'connected' });
  } catch (err) {
    res.status(500).json({ status: 'ERROR', error: err.message });
  }
});

// ── Tasks API (chronione) ──────────────────────────────────────────────────
app.get('/api/tasks', requireAuth, async (req, res) => {
  const cacheKey = `tasks_cache:${req.user.id}`;
  const cached = await redisClient.get(cacheKey);
  if (cached) {
    res.setHeader('X-Cache', 'HIT');
    return res.json(JSON.parse(cached));
  }

  const result = await pool.query(
    'SELECT * FROM tasks WHERE user_id = $1 ORDER BY id',
    [req.user.id],
  );
  await redisClient.setEx(cacheKey, 60, JSON.stringify(result.rows));
  res.setHeader('X-Cache', 'MISS');
  res.json(result.rows);
});

app.post('/api/tasks', requireAuth, async (req, res) => {
  const { title } = req.body;
  if (!title?.trim()) return res.status(400).json({ error: 'Tytuł jest wymagany' });

  const result = await pool.query(
    'INSERT INTO tasks (user_id, title) VALUES ($1, $2) RETURNING *',
    [req.user.id, title.trim()],
  );
  await redisClient.del(`tasks_cache:${req.user.id}`);
  res.status(201).json(result.rows[0]);
});

app.put('/api/tasks/:id', requireAuth, async (req, res) => {
  const { id } = req.params;
  const { title, completed } = req.body;
  try {
    // WHERE user_id = $3 zapobiega edycji cudzych zadań
    const result = await pool.query(
      'UPDATE tasks SET title = $1, completed = $2 WHERE id = $3 AND user_id = $4 RETURNING *',
      [title, completed, id, req.user.id],
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Nie znaleziono zadania' });
    await redisClient.del(`tasks_cache:${req.user.id}`);
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/tasks/:id', requireAuth, async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query(
      'DELETE FROM tasks WHERE id = $1 AND user_id = $2 RETURNING id',
      [id, req.user.id],
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Nie znaleziono zadania' });
    await redisClient.del(`tasks_cache:${req.user.id}`);
    res.json({ message: 'Zadanie usunięte pomyślnie' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Server start ───────────────────────────────────────────────────────────
const server = app.listen(3000, () => {
  console.log('Serwer działa na porcie 3000');
});

// ── Graceful Shutdown ──────────────────────────────────────────────────────
process.on('SIGTERM', async () => {
  console.log('SIGTERM received. Shutting down gracefully...');
  server.close(async () => {
    await pool.end();
    await redisClient.quit();
    console.log('Connections closed. Process exited.');
    process.exit(0);
  });
});
