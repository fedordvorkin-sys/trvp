const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { SQLProvider } = require('../../database/sql_provider');
const { selectDict, execute } = require('../../database/select');
const { fail, requiredText, specialization, existing } = require('../../common/validation');

const provider = new SQLProvider(path.join(__dirname, 'sql'));

function teamData(state, body, id) {
    if (!Array.isArray(body.members) || !body.members.length || body.members.length > 100) {
        fail(400, 'Укажите от 1 до 100 участников команды.');
    }
    return {
        id,
        projectName: requiredText(body.projectName, 'Наименование проекта', 180),
        specializationId: specialization(state, body.specializationId),
        mentorId: requiredText(body.mentorId, 'Наставник', 36),
        members: body.members.map(value => requiredText(value, 'ФИО участника', 150))
    };
}

function validateAssignment(state, team) {
    const mentor = existing(state.mentors, team.mentorId, 'Наставник');
    if (mentor.specializationId !== team.specializationId) {
        fail(409, 'Специализация проекта не соответствует специализации наставника.');
    }
    const count = state.teams.filter(item => item.mentorId === mentor.id && item.id !== team.id).length;
    if (count >= state.maxTeams) fail(409, `У наставника достигнут лимит команд (N = ${state.maxTeams}).`);
}

function createTeamModel(repository) {
    return {
        list: async mentorId => {
            const state = await repository.read();
            return mentorId ? state.teams.filter(team => team.mentorId === mentorId) : state.teams;
        },
        get: async id => existing((await repository.read()).teams, id, 'Команда'),
        create: body => repository.write(async (state, db) => {
            const team = teamData(state, body, randomUUID());
            validateAssignment(state, team);
            await db.createTeam(team);
            return team;
        }),
        update: (id, body) => repository.write(async (state, db) => {
            const old = existing(state.teams, id, 'Команда');
            if ('id' in body && body.id !== old.id) fail(400, 'ID команды нельзя изменить.');
            const team = teamData(state, body, old.id);
            validateAssignment(state, team);
            await db.updateTeam(team);
            return team;
        }),
        transfer: (id, body) => repository.write(async (state, db) => {
            const old = existing(state.teams, id, 'Команда');
            const team = { ...old, mentorId: requiredText(body.mentorId, 'Наставник', 36) };
            validateAssignment(state, team);
            await db.transferTeam(team);
            return team;
        }),
        remove: id => repository.write(async (state, db) => {
            existing(state.teams, id, 'Команда');
            await db.deleteTeam(id);
        })
    };
}

function createTeamStore(connection) {
    const query = (name, params) => execute(connection, provider.get(name), params);
    async function saveMembers(team) {
        await query('delete_members.sql', [team.id]);
        for (const [index, name] of team.members.entries()) {
            await query('insert_member.sql', [team.id, index + 1, name]);
        }
    }
    return {
        listTeams: async () => {
            const teams = await selectDict(connection, provider.get('select_teams.sql'));
            const members = await selectDict(connection, provider.get('select_members.sql'));
            const byTeam = new Map(teams.map(team => [team.id, { ...team, members: [] }]));
            for (const member of members) byTeam.get(member.teamId)?.members.push(member.fullName);
            return [...byTeam.values()];
        },
        createTeam: async team => {
            await query('insert_team.sql', [team.id, team.projectName, team.specializationId, team.mentorId]);
            await saveMembers(team);
        },
        updateTeam: async team => {
            await query('update_team.sql', [team.projectName, team.specializationId, team.mentorId, team.id]);
            await saveMembers(team);
        },
        transferTeam: team => query('transfer_team.sql', [team.mentorId, team.id]),
        deleteTeam: id => query('delete_team.sql', [id])
    };
}

module.exports = { createTeamModel, createTeamStore };
