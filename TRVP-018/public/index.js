const $ = selector => document.querySelector(selector);
let state = { mentors: [], teams: [], specializations: [], maxTeams: 0 };
let dialogAction = null;
let busy = false;
const page = document.body.dataset.page;
const teamsPage = page === 'teams';

function el(tag, className, value) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (value !== undefined) node.textContent = value;
    return node;
}

function button(label, className, action, tooltip = label) {
    const node = el('button', className, label);
    node.type = 'button';
    node.title = tooltip;
    node.addEventListener('click', action);
    return node;
}

async function api(url, method = 'GET', body) {
    const options = { method };
    if (body !== undefined) {
        options.headers = { 'Content-Type': 'application/json' };
        options.body = JSON.stringify(body);
    }
    const response = await fetch('/api' + url, options);
    if (response.status === 204) return null;
    const result = await response.json();
    if (!response.ok) throw new Error(result.message || 'Ошибка запроса');
    return result;
}

function notice(message, error = false) {
    const node = $('#notice');
    node.hidden = false;
    node.className = error ? 'error' : '';
    node.textContent = message;
}

function specName(id) {
    return state.specializations.find(item => item.id === id)?.name || 'Не указана';
}

function mentorTeams(id) {
    return state.teams.filter(team => team.mentorId === id);
}

function specializationOptions(select, selected) {
    for (const spec of state.specializations) {
        const option = new Option(spec.name, String(spec.id), false, spec.id === selected);
        select.append(option);
    }
}

function mentorIdFromUrl() {
    return new URLSearchParams(location.search).get('mentorId') || '';
}

function setMentorFilter(id, replace = false) {
    const url = new URL(location.href);
    if (id) url.searchParams.set('mentorId', id);
    else url.searchParams.delete('mentorId');
    if (url.href !== location.href) {
        if (replace) history.replaceState(null, '', url);
        else history.pushState(null, '', url);
    }
    $('#mentor-filter').value = id;
}

function mentorOptions(select, selected, withDetails = true) {
    for (const mentor of state.mentors) {
        const count = mentorTeams(mentor.id).length;
        const label = withDetails ? `${mentor.fullName} · ${specName(mentor.specializationId)} (${count}/${state.maxTeams})` : mentor.fullName;
        select.append(new Option(label, mentor.id, false, mentor.id === selected));
    }
}

function syncMentorFilter() {
    const id = mentorIdFromUrl();
    const filter = $('#mentor-filter');
    if (id && !state.mentors.some(mentor => mentor.id === id)) {
        setMentorFilter('', true);
        notice('Указанный в ссылке наставник не найден.', true);
    } else {
        filter.value = id;
    }
}

async function refresh() {
    const add = $(teamsPage ? '#add-team' : '#add-mentor');
    const list = $(teamsPage ? '#team-list' : '#mentor-list');
    try {
        state = await api('/board');
        add.disabled = teamsPage && !state.mentors.length;
        const filter = $('#specialization-filter');
        const selected = filter.value;
        filter.replaceChildren(new Option('Все специализации', ''));
        specializationOptions(filter, Number(selected));
        filter.value = selected;
        if (teamsPage) {
            const mentorFilter = $('#mentor-filter');
            mentorFilter.replaceChildren(new Option('Все наставники', ''));
            mentorOptions(mentorFilter, mentorIdFromUrl(), false);
            syncMentorFilter();
        }
        render();
        return true;
    } catch (error) {
        notice('Не удалось загрузить данные: ' + error.message, true);
        list.replaceChildren(emptyRow('Проверьте сервер и обновите страницу.', teamsPage ? 5 : 4));
        $('#visible-count').textContent = '';
        add.disabled = true;
        return false;
    }
}

function render() {
    $('#mentor-count').textContent = state.mentors.length;
    $('#team-count').textContent = state.teams.length;
    $('#free-count').textContent = state.mentors.reduce((sum, mentor) => sum + Math.max(0, state.maxTeams - mentorTeams(mentor.id).length), 0);
    $('#max-teams').textContent = state.maxTeams;
    const search = $('#search').value.toLowerCase().trim();
    const filter = $('#specialization-filter').value;
    if (teamsPage) {
        renderTeams(search, filter);
        return;
    }
    const visible = state.mentors.filter(mentor =>
        (!filter || mentor.specializationId === Number(filter)) &&
        (!search || mentor.fullName.toLowerCase().includes(search) || mentorTeams(mentor.id).some(team =>
            team.projectName.toLowerCase().includes(search) || team.members.some(member => member.toLowerCase().includes(search))
        ))
    );
    const list = $('#mentor-list');
    list.replaceChildren();
    $('#visible-count').textContent = visible.length + ' из ' + state.mentors.length;
    for (const mentor of visible) list.append(mentorRow(mentor));
    if (!visible.length) list.append(emptyRow(state.mentors.length ? 'Ничего не найдено.' : 'Наставников пока нет.', 4));
}

function renderTeams(search, filter) {
    const mentorId = $('#mentor-filter').value;
    const mentor = state.mentors.find(item => item.id === mentorId);
    const details = $('#mentor-details');
    details.hidden = !mentor;
    if (mentor) {
        const count = mentorTeams(mentor.id).length;
        details.textContent = `Наставник: ${mentor.fullName}. Специализация: ${specName(mentor.specializationId)}. Команд: ${count} из ${state.maxTeams}.`;
        if (count >= state.maxTeams) details.append(el('strong', 'limit', ' Лимит достигнут.'));
    }
    const visible = state.teams.filter(team => {
        const owner = state.mentors.find(item => item.id === team.mentorId);
        return (!mentorId || team.mentorId === mentorId) &&
            (!filter || team.specializationId === Number(filter)) &&
            (!search || team.projectName.toLowerCase().includes(search) ||
                team.members.some(member => member.toLowerCase().includes(search)) ||
                owner?.fullName.toLowerCase().includes(search));
    });
    const list = $('#team-list');
    list.replaceChildren();
    for (const team of visible) list.append(teamCard(team));
    if (!visible.length) list.append(emptyRow('Нет команд по заданным условиям.', 5));
    $('#visible-count').textContent = visible.length + ' из ' + state.teams.length;
}

function emptyRow(message, columns) {
    const row = el('tr');
    const cell = el('td', 'empty', message);
    cell.colSpan = columns;
    row.append(cell);
    return row;
}

function mentorRow(mentor) {
    const row = el('tr');
    const name = el('td', '', mentor.fullName);
    name.append(el('small', 'record-id', 'ID: ' + mentor.id));
    const open = el('a', 'button', 'Команды');
    open.href = '/teams?mentorId=' + encodeURIComponent(mentor.id);
    const count = mentorTeams(mentor.id).length;
    const actions = el('td', 'actions');
    actions.append(
        open,
        button('Изменить', 'button', () => mentorDialog(mentor)),
        button('Удалить', 'button', () => confirmMentorDelete(mentor))
    );
    row.append(name, el('td', '', specName(mentor.specializationId)),
        el('td', 'count', count + ' / ' + state.maxTeams), actions);
    return row;
}

function teamCard(team) {
    const row = el('tr', 'team');
    row.dataset.id = team.id;
    const project = el('td');
    project.append(el('strong', '', team.projectName), el('small', 'record-id', 'ID: ' + team.id));
    const people = el('td');
    const members = el('ul', 'member-list');
    for (const member of team.members) members.append(el('li', '', member));
    people.append(members);
    const controls = el('td', 'actions team-controls');
    controls.append(
        button('Изменить', 'button', () => teamDialog(team, team.mentorId)),
        button('Перевести', 'button', () => transferDialog(team)),
        button('Удалить', 'button', () => confirmTeamDelete(team))
    );
    const mentor = state.mentors.find(item => item.id === team.mentorId);
    row.append(project, el('td', '', specName(team.specializationId)), people, el('td', '', mentor?.fullName || 'Не указан'), controls);
    return row;
}

function field(label, node, help) {
    const wrapper = el('label', '', label);
    wrapper.append(node);
    if (help) wrapper.append(el('small', '', help));
    $('#dialog-fields').append(wrapper);
    return node;
}

function textField(label, name, value = '', max = 150, readOnly = false) {
    const input = el('input');
    input.type = 'text';
    input.name = name;
    input.value = value;
    input.maxLength = max;
    input.readOnly = readOnly;
    input.required = !readOnly;
    return field(label, input);
}

function specField(selected) {
    const select = el('select');
    select.name = 'specializationId';
    select.required = true;
    select.append(new Option('Выберите специализацию', ''));
    specializationOptions(select, selected);
    return field('Специализация', select);
}

function showDialog(title, submitLabel, action, danger = false) {
    $('#dialog-title').textContent = title;
    $('#dialog-fields').replaceChildren();
    $('#dialog-error').hidden = true;
    $('#submit-dialog').textContent = submitLabel;
    $('#submit-dialog').className = 'button ' + (danger ? 'danger' : 'primary');
    dialogAction = action;
    $('#dialog').showModal();
}

function mentorDialog(mentor) {
    showDialog(mentor ? 'Редактирование наставника' : 'Добавление наставника', 'Сохранить', async data => {
        const saved = await api(mentor ? '/mentors/' + mentor.id : '/mentors', mentor ? 'PUT' : 'POST', {
            fullName: data.get('fullName'),
            specializationId: Number(data.get('specializationId'))
        });
        if (saved?.id) {
            $('#search').value = '';
            $('#specialization-filter').value = '';
        }
        return mentor ? 'Данные наставника изменены.' : 'Наставник добавлен.';
    });
    textField('ФИО наставника', 'fullName', mentor?.fullName);
    specField(mentor?.specializationId);
    if (mentor) textField('ID (не изменяется)', 'id', mentor.id, 36, true);
}

function teamDialog(team, mentorId) {
    const mentor = state.mentors.find(item => item.id === mentorId);
    showDialog(team ? 'Редактирование команды' : 'Добавление команды', 'Сохранить', async data => {
        await api(team ? '/teams/' + team.id : '/teams', team ? 'PUT' : 'POST', {
            projectName: data.get('projectName'),
            specializationId: Number(data.get('specializationId')),
            mentorId: team ? team.mentorId : data.get('mentorId'),
            members: data.get('members').split(/\r?\n/).map(name => name.trim()).filter(Boolean)
        });
        if (!team) {
            $('#search').value = '';
            $('#specialization-filter').value = '';
            if ($('#mentor-filter').value) setMentorFilter(data.get('mentorId'), true);
        }
        return team ? 'Данные команды изменены.' : 'Команда добавлена.';
    });
    textField('Наименование проекта', 'projectName', team?.projectName, 180);
    const spec = specField(team?.specializationId ?? mentor?.specializationId);
    const members = el('textarea');
    members.name = 'members';
    members.required = true;
    members.value = team?.members.join('\n') || '';
    field('Члены команды', members, 'Каждый участник с новой строки.');
    if (team) {
        textField('Наставник', 'mentorName', mentor.fullName, 150, true);
    } else {
        const choice = el('select');
        choice.name = 'mentorId';
        choice.required = true;
        choice.append(new Option('Выберите наставника', ''));
        mentorOptions(choice, mentorId);
        choice.addEventListener('change', () => {
            const selected = state.mentors.find(item => item.id === choice.value);
            if (selected) spec.value = String(selected.specializationId);
        });
        field('Наставник', choice);
    }
    if (team) textField('ID (не изменяется)', 'id', team.id, 36, true);
}

function transferDialog(team) {
    showDialog('Перевод команды', 'Перевести', async data => {
        await api('/teams/' + team.id + '/mentor', 'PATCH', { mentorId: data.get('mentorId') });
        if ($('#mentor-filter').value) setMentorFilter(data.get('mentorId'), true);
        $('#search').value = '';
        $('#specialization-filter').value = '';
        return 'Команда переведена к другому наставнику.';
    });
    $('#dialog-fields').append(el('p', '', team.projectName + ' · ' + specName(team.specializationId)));
    const select = el('select');
    select.name = 'mentorId';
    select.required = true;
    select.append(new Option('Выберите наставника', ''));
    for (const mentor of state.mentors.filter(item => item.id !== team.mentorId)) {
        const count = mentorTeams(mentor.id).length;
        select.append(new Option(`${mentor.fullName} · ${specName(mentor.specializationId)} (${count}/${state.maxTeams})`, mentor.id));
    }
    field('Новый наставник', select, 'Перевод возможен только при совпадении специализации и наличии свободного места.');
}

function confirmMentorDelete(mentor) {
    const count = mentorTeams(mentor.id).length;
    showDialog('Удаление наставника', 'Удалить', async () => {
        await api('/mentors/' + mentor.id, 'DELETE');
        return 'Наставник удалён.';
    }, true);
    $('#dialog-fields').append(el('p', '', `Удалить наставника «${mentor.fullName}»?`));
    if (count) $('#dialog-fields').append(el('p', '', `Вместе с наставником будут удалены все его команды (${count}) и сведения об участниках. Чтобы сохранить их, сначала переведите команды к другому наставнику.`));
}

function confirmTeamDelete(team) {
    showDialog('Удаление команды', 'Удалить', async () => {
        await api('/teams/' + team.id, 'DELETE');
        return 'Команда удалена.';
    }, true);
    $('#dialog-fields').append(el('p', '', `Удалить проект «${team.projectName}» и сведения о его участниках?`));
}

function closeDialog() {
    if (!busy) $('#dialog').close();
}

$('#close-dialog').addEventListener('click', closeDialog);
$('#cancel-dialog').addEventListener('click', closeDialog);
$('#dialog').addEventListener('cancel', event => { if (busy) event.preventDefault(); });
if (teamsPage) {
    $('#add-team').addEventListener('click', () => teamDialog(null, $('#mentor-filter').value));
    $('#mentor-filter').addEventListener('change', event => {
        setMentorFilter(event.target.value);
        render();
    });
    window.addEventListener('popstate', () => {
        syncMentorFilter();
        render();
    });
} else {
    $('#add-mentor').addEventListener('click', () => mentorDialog(null));
}
$('#search').addEventListener('input', render);
$('#specialization-filter').addEventListener('change', render);
$('#dialog-form').addEventListener('submit', async event => {
    event.preventDefault();
    if (busy) return;
    busy = true;
    $('#submit-dialog').disabled = true;
    $('#dialog-error').hidden = true;
    try {
        const message = await dialogAction(new FormData(event.currentTarget));
        $('#dialog').close();
        const refreshed = await refresh();
        if (refreshed) notice(message);
    } catch (error) {
        $('#dialog-error').hidden = false;
        $('#dialog-error').textContent = 'Предупреждение: ' + error.message;
    } finally {
        busy = false;
        $('#submit-dialog').disabled = false;
    }
});

refresh();
