class HttpError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

function fail(status, message) {
    throw new HttpError(status, message);
}

function requiredText(value, label, max) {
    if (typeof value !== 'string' || !value.trim() || value.trim().length > max) {
        fail(400, `${label}: укажите от 1 до ${max} символов.`);
    }
    return value.trim();
}

function specialization(state, value) {
    if (!Number.isInteger(value) || !state.specializations.some(item => item.id === value)) {
        fail(400, 'Выберите специализацию из списка.');
    }
    return value;
}

function existing(items, id, label) {
    const item = items.find(row => row.id === id);
    if (!item) fail(404, `${label} не найден(а).`);
    return item;
}

module.exports = { HttpError, fail, requiredText, specialization, existing };
