import express from 'express';
import Path from 'path';
import { fileURLToPath } from 'url';
import pkg from './package.json' with { type: 'json' };
import globalMiddleware from './src/middleware/global.js';
import { loadUser } from './src/middleware/auth.js';
import routes from './src/routes/router.js';
import session from 'express-session';

const __filename = fileURLToPath(import.meta.url);
const __dirname = Path.dirname(__filename);

const app = express();

const isProduction = process.env.NODE_ENV === 'production';

// Configure proxy trust for production hosting platforms such as Render.
if (isProduction) {
    app.set('trust proxy', 1);
}

// Configure the session secret.
// Production must use the SESSION_SECRET environment variable.
// Development and testing can use the fallback.
const sessionSecret =
    process.env.SESSION_SECRET ||
    (!isProduction ? 'kizuna-rail-development-secret' : undefined);

if (!sessionSecret) {
    throw new Error('SESSION_SECRET must be configured in production.');
}

// Parse incoming request bodies.
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Add version info to res.locals for access in templates.
app.use((req, res, next) => {
    res.locals.appVersion = pkg.version;
    next();
});

// Configure static files and EJS templates.
app.use(express.static(Path.join(__dirname, 'public')));
app.set('view engine', 'ejs');
app.set('views', Path.join(__dirname, 'src/views'));

// Configure session management.
app.use(
    session({
        secret: sessionSecret,
        resave: false,
        saveUninitialized: false,
        cookie: {
            httpOnly: true,
            secure: isProduction,
            sameSite: 'lax',
            maxAge: 1000 * 60 * 60 * 24 // 24 hours
        }
    })
);

app.use(globalMiddleware);
app.use(loadUser);
app.use('/', routes);

// Catch requests that did not match a route.
app.use((req, res, next) => {
    const err = new Error('Page Not Found');
    err.status = 404;
    next(err);
});

// Render the appropriate error page.
app.use((err, req, res, next) => {
    const status = err.status || 500;
    const template = status === 404 ? '404' : '500';

    const context = {
        title: status === 404 ? 'Page Not Found' : 'Server Error',
        error: err.message,
        stack: err.stack
    };

    return res.status(status).render(`errors/${template}`, context);
});

export default app;
