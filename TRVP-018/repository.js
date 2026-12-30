const { DBContextManager } = require('./database/DBcm');
const { createMentorStore } = require('./modules/mentors/model_route');
const { createTeamStore } = require('./modules/teams/model_route');
const { createBoardStore } = require('./modules/board/model_route');

function createRepository(config, context = new DBContextManager(config)) {
    function transaction(operation, write = false) {
        return context.transaction(async connection => {
            const board = createBoardStore(connection);
            const mentors = createMentorStore(connection);
            const teams = createTeamStore(connection);
            if (write) await board.lockSettings();
            const state = {
                maxTeams: await board.readSettings(),
                specializations: await board.listSpecializations(),
                mentors: await mentors.listMentors(),
                teams: await teams.listTeams()
            };
            return operation(state, { ...mentors, ...teams });
        });
    }
    return {
        read: () => transaction(state => state),
        write: operation => transaction(operation, true),
        close: () => context.close()
    };
}

module.exports = { createRepository };
