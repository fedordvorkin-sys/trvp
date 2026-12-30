const express = require('express');
const { createBoardModel } = require('./model_route');

function createBoardRouter(repository) {
    const router = express.Router();
    const model = createBoardModel(repository);
    router.get('/board', async (req, res) => res.json(await model.getBoard()));
    router.get('/specializations', async (req, res) => res.json(await model.getSpecializations()));
    return router;
}

module.exports = { createBoardRouter };
