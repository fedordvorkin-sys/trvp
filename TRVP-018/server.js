const { createApp } = require('./app');
const { createRepository } = require('./repository');

const repository = createRepository({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'trvp_018',
    allowPublicKeyRetrieval: (process.env.DB_HOST || '127.0.0.1') === '127.0.0.1'
});
const port = Number(process.env.PORT || 3000);

repository.read().then(() => {
    const server = createApp(repository).listen(port, '127.0.0.1', () => {
        console.log(`Сервер запущен: http://localhost:${port}`);
    });
    for (const signal of ['SIGINT', 'SIGTERM']) {
        process.on(signal, () => server.close(async () => {
            await repository.close();
            process.exit(0);
        }));
    }
}).catch(async error => {
    console.error('Ошибка подключения к MySQL:', error.message);
    await repository.close();
    process.exitCode = 1;
});
