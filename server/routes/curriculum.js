const fs = require('fs');
const path = require('path');
const express = require('express');
const mongoose = require('mongoose');
const Curriculum = require('../models/Curriculum');

const router = express.Router();
const CURRICULUM_FILE = path.join(__dirname, '..', 'data', 'curriculum.json');

function readCurriculum() {
  if (!fs.existsSync(CURRICULUM_FILE)) return [];
  return JSON.parse(fs.readFileSync(CURRICULUM_FILE, 'utf8'));
}

// GET /api/curriculum?year=2026&category=Curriculums&level=UG&q=...
router.get('/', async (req, res, next) => {
  try {
    const { year, category, level, q } = req.query;

    if (mongoose.connection.readyState === 1) {
      const filter = {};
      if (year) filter.year = year;
      if (category) filter.category = category;
      if (level) filter.level = level;
      if (q && q.trim()) {
        const escaped = q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        filter.title = new RegExp(escaped, 'i');
      }

      const docs = await Curriculum.find(filter).sort({ year: -1, level: 1, title: 1 }).lean();
      const items = docs.map((d) => ({ ...d, id: String(d._id) }));
      return res.json({ items, total: items.length, source: 'mongodb' });
    }

    const all = readCurriculum();
    const filtered = all.filter((item) => {
      if (year && item.year !== year) return false;
      if (category && item.category !== category) return false;
      if (level && item.level !== level) return false;
      if (q && q.trim()) {
        const term = q.trim().toLowerCase();
        const hay = `${item.title} ${item.year} ${item.category} ${item.level}`.toLowerCase();
        if (!hay.includes(term)) return false;
      }
      return true;
    });

    return res.json({
      items: filtered,
      total: filtered.length,
      source: 'local-json',
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
