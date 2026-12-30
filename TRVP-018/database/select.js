async function selectList(connection, sql, params = []) {
    const [rows] = await connection.execute(sql, params);
    return rows;
}

async function selectDict(connection, sql, params = []) {
    const rows = await selectList(connection, sql, params);
    return rows.map(row => ({ ...row }));
}

async function execute(connection, sql, params = []) {
    const [result] = await connection.execute(sql, params);
    return result;
}

module.exports = { selectList, selectDict, execute };
