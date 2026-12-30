const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { SQLProvider } = require('../../database/sql_provider');
const { selectDict, execute } = require('../../database/select');
const { fail, requiredText, specialization, existing } = require('../../common/validation');

const provider = new SQLProvider(path.join(__dirname, 'sql'));

function mentorData(state, body, id) {
    return {
        id,
        fullName: requiredText(body.fullName, 'ФИО наставника', 150),
        specializationId: specialization(state, body.specializationId)
    };
}

function createMentorModel(repository) {
    return {
        list: async () => (await repository.read()).mentors,
        get: async id => existing((await repository.read()).mentors, id, 'Наставник'),
        create: body => repository.write(async (state, db) => {
            const mentor = mentorData(state, body, randomUUID());
            await db.createMentor(mentor);
            return mentor;
        }),
        update: (id, body) => repository.write(async (state, db) => {
            const old = existing(state.mentors, id, 'Наставник');
            if ('id' in body && body.id !== old.id) fail(400, 'ID наставника нельзя изменить.');
            const mentor = mentorData(state, body, old.id);
            if (state.teams.some(team => team.mentorId === old.id && team.specializationId !== mentor.specializationId)) {
                fail(409, 'Нельзя изменить специализацию наставника: у него есть команды другой специализации.');
            }
            await db.updateMentor(mentor);
            return mentor;
        }),
        remove: id => repository.write(async (state, db) => {
            existing(state.mentors, id, 'Наставник');
            await db.deleteMentor(id);
        })
    };
}

function createMentorStore(connection) {
    return {
        listMentors: () => selectDict(connection, provider.get('select_mentors.sql')),
        createMentor: mentor => execute(connection, provider.get('insert_mentor.sql'), [mentor.id, mentor.fullName, mentor.specializationId]),
        updateMentor: mentor => execute(connection, provider.get('update_mentor.sql'), [mentor.fullName, mentor.specializationId, mentor.id]),
        deleteMentor: id => execute(connection, provider.get('delete_mentor.sql'), [id])
    };
}

module.exports = { createMentorModel, createMentorStore };
