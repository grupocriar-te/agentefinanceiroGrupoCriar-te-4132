import { Hono } from 'hono';
import { cors } from "hono/cors"
import { passwordResetRoutes } from './routes/password-reset';
import { adminRoutes } from './routes/admin';
import { authRoutes } from './routes/auth';

const app = new Hono()
  .basePath('api');

app.use(cors({
  origin: "*"
}))

app.get('/ping', (c) => c.json({ message: `Pong! ${Date.now()}` }));

// Auth routes
app.route('/', authRoutes);

// Password reset routes
app.route('/', passwordResetRoutes);

// Admin routes
app.route('/', adminRoutes);

export default app;
