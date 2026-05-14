const express = require('express');
const router = express.Router();
const db = require('../database');

router.get('/', (req, res) => {
  try {
    const { bodypart } = req.query;

    if (bodypart) {
      const exercises = db.prepare(
        'SELECT * FROM trainer_exercises WHERE LOWER(body_part) = LOWER(?)'
      ).all(bodypart);
      const parsed = exercises.map(ex => ({ ...ex, steps: ex.steps ? JSON.parse(ex.steps) : [] }));
      return res.json(parsed);
    }

    const all = db.prepare('SELECT * FROM trainer_exercises ORDER BY body_part, id').all();
    const grouped = {};
    for (const ex of all) {
      const part = ex.body_part;
      if (!grouped[part]) grouped[part] = [];
      grouped[part].push({ ...ex, steps: ex.steps ? JSON.parse(ex.steps) : [] });
    }
    res.json(grouped);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch exercises' });
  }
});

router.get('/:id', (req, res) => {
  try {
    const ex = db.prepare('SELECT * FROM trainer_exercises WHERE id = ?').get(req.params.id);
    if (!ex) return res.status(404).json({ error: 'Exercise not found' });
    res.json({ ...ex, steps: ex.steps ? JSON.parse(ex.steps) : [] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch exercise' });
  }
});

module.exports = router;
