const fs = require('node:fs');
const path = require('node:path');

class SQLProvider {
    constructor(folder) {
        this.scripts = new Map();
        for (const file of fs.readdirSync(folder)) {
            if (path.extname(file) === '.sql') {
                this.scripts.set(file, fs.readFileSync(path.join(folder, file), 'utf8').trim());
            }
        }
    }

    get(file) {
        if (!this.scripts.has(file)) throw new Error('SQL-файл не найден: ' + file);
        return this.scripts.get(file);
    }
}

module.exports = { SQLProvider };
