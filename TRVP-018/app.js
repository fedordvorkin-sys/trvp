const express = require('express');
const path = require('node:path');
const { HttpError } = require('./common/validation');
const { createMentorRouter } = require('./modules/mentors/route');
const { createTeamRouter } = require('./modules/teams/route');
const { createBoardRouter } = require('./modules/board/route');

function createApp(repository) {
    const app = express();
    app.disable('x-powered-by');
    app.use(express.json({ limit: '128kb' }));
    const api = express.Router();
    app.use('/api', api);
    api.use((req, res, next) => {
        res.set('Cache-Control', 'no-store');
        if (['POST', 'PUT', 'PATCH'].includes(req.method) && (!req.body || typeof req.body !== 'object' || Array.isArray(req.body))) {
            return next(new HttpError(400, 'Ожидается JSON-объект.'));
        }
        next();
    });

    api.use(createBoardRouter(repository));
    api.use('/mentors', createMentorRouter(repository));
    api.use('/teams', createTeamRouter(repository));
    api.use((req, res) => res.status(404).json({ message: 'Маршрут API не найден.' }));
    app.get('/', (req, res) => res.redirect('/mentors'));
    app.get('/mentors', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
    app.get('/teams', (req, res) => res.sendFile(path.join(__dirname, 'public', 'teams.html')));
    app.use(express.static(path.join(__dirname, 'public')));
    app.use((err, req, res, next) => {
        if (err instanceof HttpError) return res.status(err.status).json({ message: err.message });
        if (err.type === 'entity.parse.failed') return res.status(400).json({ message: 'Некорректный JSON.' });
        console.error(err);
        res.status(500).json({ message: 'Не удалось выполнить операцию. Проверьте подключение к базе данных.' });
    });
    return app;
}

module.exports = { createApp };
