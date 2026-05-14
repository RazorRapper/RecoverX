const express = require('express');
const router = express.Router();
const db = require('../database');

router.get('/', (req, res) => {
  try {
    const injuries = db.prepare('SELECT id, name, emoji, duration, description FROM injuries').all();
    res.json(injuries);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch injuries' });
  }
});

router.get('/:id', (req, res) => {
  try {
    const injury = db.prepare('SELECT * FROM injuries WHERE id = ?').get(req.params.id);
    if (!injury) return res.status(404).json({ error: 'Injury not found' });

    const phases = db.prepare('SELECT * FROM rehab_phases WHERE injury_id = ? ORDER BY phase_number').all(injury.id);

    injury.phases = phases.map(phase => {
      const exercises = db.prepare('SELECT * FROM rehab_exercises WHERE phase_id = ?').all(phase.id);
      phase.exercises = exercises.map(ex => ({
        ...ex,
        steps: ex.steps ? JSON.parse(ex.steps) : []
      }));
      return phase;
    });

    res.json(injury);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch injury' });
  }
});

module.exports = router;
