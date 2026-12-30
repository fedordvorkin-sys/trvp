const mysql = require('mysql2/promise');

class DBContextManager {
    constructor(config, pool = mysql.createPool({ ...config, charset: 'utf8mb4', connectionLimit: 10 })) {
        this.pool = pool;
    }

    async transaction(operation) {
        const connection = await this.pool.getConnection();
        try {
            await connection.query('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ');
            await connection.beginTransaction();
            const result = await operation(connection);
            await connection.commit();
            return result;
        } catch (error) {
            await connection.rollback();
            throw error;
        } finally {
            connection.release();
        }
    }

    close() {
        return this.pool.end();
    }
}

module.exports = { DBContextManager };
