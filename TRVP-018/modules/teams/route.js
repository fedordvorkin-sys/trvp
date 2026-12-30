const express = require('express');
const { createTeamModel } = require('./model_route');

function createTeamRouter(repository) {
    const router = express.Router();
    const model = createTeamModel(repository);

    router.get('/', async (req, res) => res.json(await model.list(req.query.mentorId)));
    router.get('/:id', async (req, res) => res.json(await model.get(req.params.id)));
    router.post('/', async (req, res) => {
        const item = await model.create(req.body);
        res.status(201).location('/api/teams/' + item.id).json(item);
    });
    router.put('/:id', async (req, res) => res.json(await model.update(req.params.id, req.body)));
    router.patch('/:id/mentor', async (req, res) => res.json(await model.transfer(req.params.id, req.body)));
    router.delete('/:id', async (req, res) => {
        await model.remove(req.params.id);
        res.sendStatus(204);
    });

    return router;
}

module.exports = { createTeamRouter };
