const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const mongoose = require('mongoose');
const Paper = require('../models/Paper');

const DATA_FILE = path.join(__dirname, '..', 'data', 'papers.json');

/**
 * Simple fuzzy/substring matcher for local JSON fallback.
 */
function matchesQuery(paper, q) {
  if (!q || !q.trim()) return true;
  const terms = q.toLowerCase().trim().split(/\s+/);
  const haystack = `${paper.title} ${paper.shortName || ''} ${paper.subjectCode} ${paper.branch} ${paper.regulation}`.toLowerCase();
  return terms.every((term) => {
    if (haystack.includes(term)) return true;
    // Allow 1-character fuzzy tolerance for terms >= 4 chars
    if (term.length >= 4) {
      let i = 0;
      let j = 0;
      while (i < term.length && j < haystack.length) {
        if (term[i] === haystack[j]) i++;
        j++;
      }
      return i === term.length;
    }
    return false;
  });
}

function readLocalPapers() {
  if (!fs.existsSync(DATA_FILE)) {
    return [];
  }
  const raw = fs.readFileSync(DATA_FILE, 'utf8');
  return JSON.parse(raw);
}

function writeLocalPapers(papers) {
  const dir = path.dirname(DATA_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(DATA_FILE, JSON.stringify(papers, null, 2), 'utf8');
}

function isMongoConnected() {
  return mongoose.connection.readyState === 1;
}

async function listPapers({ q, institution, program, branch, semester, regulation, type, page = 1, limit = 12 }) {
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 12));

  if (isMongoConnected()) {
    const filter = {};
    if (institution) filter.institution = institution;
    if (program) filter.program = program;
    if (branch) filter.branch = branch;
    if (semester) filter.semester = semester;
    if (regulation) filter.regulation = regulation;
    if (type) filter.type = type;

    if (q && q.trim()) {
      const escaped = q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      filter.$or = [
        { title: regex },
        { shortName: regex },
        { subjectCode: regex },
      ];
    }

    const total = await Paper.countDocuments(filter);
    const papers = await Paper.find(filter)
      .sort({ createdAt: -1, downloads: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean();

    return {
      papers,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.max(1, Math.ceil(total / limitNum)),
      },
      source: 'mongodb',
    };
  }

  // Local JSON fallback
  const all = readLocalPapers();
  const filtered = all.filter((p) => {
    if (institution && (p.institution || 'AU') !== institution) return false;
    if (program && p.program !== program) return false;
    if (branch && p.branch !== branch) return false;
    if (semester && p.semester !== semester) return false;
    if (regulation && p.regulation !== regulation) return false;
    if (type && p.type !== type) return false;
    if (!matchesQuery(p, q)) return false;
    return true;
  });

  const total = filtered.length;
  const start = (pageNum - 1) * limitNum;
  const papers = filtered.slice(start, start + limitNum);

  return {
    papers,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
    },
    source: 'local-json',
  };
}

async function getPaperById(id) {
  if (isMongoConnected()) {
    if (!mongoose.Types.ObjectId.isValid(id)) return null;
    return Paper.findById(id).lean();
  }
  const all = readLocalPapers();
  return all.find((p) => p._id === id) || null;
}

async function createPaper(payload) {
  const cleanPayload = {
    title: String(payload.title || '').trim(),
    shortName: String(payload.shortName || '').trim(),
    subjectCode: String(payload.subjectCode || '').trim().toUpperCase(),
    institution: payload.institution === 'AEC' ? 'AEC' : 'AU',
    program: payload.program || 'B.Tech',
    branch: payload.branch,
    semester: payload.semester,
    regulation: payload.regulation,
    type: payload.type,
    examDate: String(payload.examDate || '').trim(),
    pdfUrl: String(payload.pdfUrl || '').trim(),
    downloads: 0,
    reportedBroken: false,
    reports: [],
  };

  if (isMongoConnected()) {
    const doc = await Paper.create(cleanPayload);
    return doc.toObject();
  }

  const all = readLocalPapers();
  const now = new Date().toISOString();
  const newPaper = {
    _id: `au-paper-${crypto.randomUUID().slice(0, 8)}`,
    ...cleanPayload,
    createdAt: now,
    updatedAt: now,
  };
  all.unshift(newPaper);
  writeLocalPapers(all);
  return newPaper;
}

async function reportBrokenPaper(paperId, reason = 'Broken or unreachable PDF link') {
  if (isMongoConnected()) {
    if (!mongoose.Types.ObjectId.isValid(paperId)) return null;
    return Paper.findByIdAndUpdate(
      paperId,
      {
        $set: { reportedBroken: true },
        $push: { reports: { reason, reportedAt: new Date() } },
      },
      { new: true }
    ).lean();
  }

  const all = readLocalPapers();
  const idx = all.findIndex((p) => p._id === paperId);
  if (idx === -1) return null;

  all[idx].reportedBroken = true;
  all[idx].reports = all[idx].reports || [];
  all[idx].reports.push({ reason, reportedAt: new Date().toISOString() });
  all[idx].updatedAt = new Date().toISOString();
  writeLocalPapers(all);
  return all[idx];
}

module.exports = {
  listPapers,
  getPaperById,
  createPaper,
  reportBrokenPaper,
  isMongoConnected,
};
