const express = require('express');
const router = express.Router();
const {
  listPapers,
  getPaperById,
  createPaper,
  reportBrokenPaper,
} = require('../utils/paperStore');

const VALID_PROGRAMS = ['B.Tech', 'M.Tech', 'MCA', 'MBA', 'MBA (Integrated)', 'BBA', 'BCA'];
const VALID_BRANCHES = ['DS', 'CSE', 'ECE', 'EEE', 'ME', 'CE', 'AI&ML', 'IT', 'AGE', 'PT', 'MIN', 'COMMON'];
const VALID_SEMESTERS = ['1-1', '1-2', '2-1', '2-2', '3-1', '3-2', '4-1', '4-2'];
const VALID_REGULATIONS = ['AUS24', 'AUS25', 'AUS26', 'AU24', 'AR23', 'AR20'];
const VALID_TYPES = ['Model Paper', 'PYQ - Regular', 'PYQ - Supplementary'];

// GET /api/papers
router.get('/', async (req, res, next) => {
  try {
    const { q, institution, program, branch, semester, regulation, type, page, limit } = req.query;
    const result = await listPapers({
      q,
      institution,
      program,
      branch,
      semester,
      regulation,
      type,
      page,
      limit,
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// POST /api/papers/report
router.post('/report', async (req, res, next) => {
  try {
    const { paperId, reason } = req.body || {};
    if (!paperId) {
      return res.status(400).json({ error: 'paperId is required' });
    }
    const updated = await reportBrokenPaper(
      paperId,
      reason && String(reason).trim() ? String(reason).trim() : 'Broken or unreachable PDF link'
    );
    if (!updated) {
      return res.status(404).json({ error: 'Paper not found' });
    }
    res.json({
      message: 'Thank you! The broken link has been flagged for review.',
      paper: updated,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/papers/:id
router.get('/:id', async (req, res, next) => {
  try {
    const paper = await getPaperById(req.params.id);
    if (!paper) {
      return res.status(404).json({ error: 'Paper not found' });
    }
    res.json({ paper });
  } catch (err) {
    next(err);
  }
});

// POST /api/papers
router.post('/', async (req, res, next) => {
  try {
    const { title, shortName, subjectCode, institution, program, branch, semester, regulation, type, examDate, pdfUrl } =
      req.body || {};

    if (!title || !subjectCode || !branch || !semester || !regulation || !type || !examDate || !pdfUrl) {
      return res.status(400).json({
        error: 'Missing required fields: title, subjectCode, branch, semester, regulation, type, examDate, pdfUrl',
      });
    }

    const prog = program || 'B.Tech';
    if (!VALID_PROGRAMS.includes(prog)) {
      return res.status(400).json({ error: `Invalid program. Must be one of: ${VALID_PROGRAMS.join(', ')}` });
    }
    if (!VALID_BRANCHES.includes(branch)) {
      return res.status(400).json({ error: `Invalid branch. Must be one of: ${VALID_BRANCHES.join(', ')}` });
    }
    if (!VALID_SEMESTERS.includes(semester)) {
      return res.status(400).json({ error: `Invalid semester. Must be one of: ${VALID_SEMESTERS.join(', ')}` });
    }
    if (!VALID_REGULATIONS.includes(regulation)) {
      return res.status(400).json({ error: `Invalid regulation. Must be one of: ${VALID_REGULATIONS.join(', ')}` });
    }
    if (!VALID_TYPES.includes(type)) {
      return res.status(400).json({ error: `Invalid type. Must be one of: ${VALID_TYPES.join(', ')}` });
    }

    try {
      const parsed = new URL(pdfUrl);
      if (!['http:', 'https:'].includes(parsed.protocol)) {
        return res.status(400).json({ error: 'pdfUrl must use http or https protocol' });
      }
    } catch {
      return res.status(400).json({ error: 'pdfUrl must be a valid URL' });
    }

    const created = await createPaper({
      title,
      shortName,
      subjectCode,
      institution: institution === 'AEC' ? 'AEC' : 'AU',
      program: prog,
      branch,
      semester,
      regulation,
      type,
      examDate,
      pdfUrl,
    });

    res.status(201).json({
      message: 'Paper submitted successfully!',
      paper: created,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
