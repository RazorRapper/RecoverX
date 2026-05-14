const express = require('express');
const router = express.Router();
const db = require('../database');

router.post('/', (req, res) => {
  try {
    const { session_type, injury_id, body_parts, exercises_completed, pain_score, notes } = req.body;

    if (!session_type || !['rehab', 'trainer'].includes(session_type)) {
      return res.status(400).json({ error: 'session_type must be "rehab" or "trainer"' });
    }
    if (exercises_completed === undefined || typeof exercises_completed !== 'number' || exercises_completed < 0) {
      return res.status(400).json({ error: 'exercises_completed must be a number >= 0' });
    }

    const result = db.prepare(`
      INSERT INTO progress_logs (session_type, injury_id, body_parts, exercises_completed, pain_score, notes)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      session_type,
      injury_id || null,
      body_parts ? JSON.stringify(body_parts) : null,
      exercises_completed,
      pain_score || null,
      notes || null
    );

    res.json({ success: true, id: result.lastInsertRowid, message: 'Session logged' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to save progress' });
  }
});

router.get('/', (req, res) => {
  try {
    const logs = db.prepare('SELECT * FROM progress_logs ORDER BY created_at DESC').all();
    const parsed = logs.map(log => ({
      ...log,
      body_parts: log.body_parts ? JSON.parse(log.body_parts) : []
    }));
    res.json({ logs: parsed, total: parsed.length });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch progress logs' });
  }
});

module.exports = router;
