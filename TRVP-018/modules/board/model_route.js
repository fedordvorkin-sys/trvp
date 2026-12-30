const path = require('node:path');
const { SQLProvider } = require('../../database/sql_provider');
const { selectDict } = require('../../database/select');

const provider = new SQLProvider(path.join(__dirname, 'sql'));

function createBoardStore(connection) {
    return {
        lockSettings: () => selectDict(connection, provider.get('lock_settings.sql')),
        readSettings: async () => {
            const settings = await selectDict(connection, provider.get('select_settings.sql'));
            if (!settings.length) throw new Error('В таблице app_settings отсутствует настройка N');
            return settings[0].maxTeams;
        },
        listSpecializations: () => selectDict(connection, provider.get('select_specializations.sql'))
    };
}

function createBoardModel(repository) {
    return {
        getBoard: () => repository.read(),
        getSpecializations: async () => (await repository.read()).specializations
    };
}

module.exports = { createBoardStore, createBoardModel };
