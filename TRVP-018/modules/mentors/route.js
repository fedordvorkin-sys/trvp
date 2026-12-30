const express = require('express');
const { createMentorModel } = require('./model_route');

function createMentorRouter(repository) {
    const router = express.Router();
    const model = createMentorModel(repository);

    router.get('/', async (req, res) => res.json(await model.list()));
    router.get('/:id', async (req, res) => res.json(await model.get(req.params.id)));
    router.post('/', async (req, res) => {
        const item = await model.create(req.body);
        res.status(201).location('/api/mentors/' + item.id).json(item);
    });
    router.put('/:id', async (req, res) => res.json(await model.update(req.params.id, req.body)));
    router.delete('/:id', async (req, res) => {
        await model.remove(req.params.id);
        res.sendStatus(204);
    });

    return router;
}

module.exports = { createMentorRouter };
