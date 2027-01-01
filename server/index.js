const fs = require('fs');
const path = require('path');
const dns = require('dns');
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const axios = require('axios');
require('dotenv').config();

try {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
} catch {
  // Ignore if DNS override is not supported
}

const papersRouter = require('./routes/papers');
const curriculumRouter = require('./routes/curriculum');
const { seed } = require('./seed');
const { isMongoConnected } = require('./utils/paperStore');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(
  cors({
    origin: process.env.CLIENT_URL || '*',
  })
);
app.use(express.json());

// Ensure local fallback data exists on boot
async function ensureLocalSeed() {
  const dataPath = path.join(__dirname, 'data', 'papers.json');
  if (!fs.existsSync(dataPath)) {
    await seed();
  }
}

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'AU PaperHub API',
    storage: isMongoConnected() ? 'mongodb' : 'local-json',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/papers', papersRouter);
app.use('/api/curriculum', curriculumRouter);

// Same-origin PDF proxy so external PDFs with X-Frame-Options render cleanly in <iframe>
app.get('/api/pdf-proxy', async (req, res) => {
  const targetUrl = req.query.url;
  if (!targetUrl || typeof targetUrl !== 'string') {
    return res.status(400).json({ error: 'url query parameter is required' });
  }

  let parsed;
  try {
    parsed = new URL(targetUrl);
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return res.status(400).json({ error: 'Invalid URL protocol' });
    }
  } catch {
    return res.status(400).json({ error: 'Invalid URL' });
  }

  try {
    const upstream = await axios.get(parsed.toString(), {
      responseType: 'stream',
      timeout: 20000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
      },
    });

    res.setHeader('Content-Type', upstream.headers['content-type'] || 'application/pdf');
    res.setHeader('Content-Disposition', 'inline');
    upstream.data.pipe(res);
  } catch (err) {
    console.error('PDF proxy error:', err.message);
    res.status(502).json({ error: 'Could not load PDF from source' });
  }
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('API Error:', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal Server Error',
  });
});

// Serve built React frontend in production (for single-service Render deployment)
const clientDistPath = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });
}

async function startServer() {
  await ensureLocalSeed();

  if (process.env.MONGO_URI) {
    try {
      await mongoose.connect(process.env.MONGO_URI);
      console.log('🟢 Connected to MongoDB');
    } catch (err) {
      console.warn('🟡 MongoDB connection failed, falling back to local papers.json:', err.message);
    }
  } else {
    console.log('🟡 MONGO_URI not configured — running with local server/data/papers.json fallback');
  }

  app.listen(PORT, () => {
    console.log(`🚀 AU PaperHub API running at http://localhost:${PORT}`);
  });
}

startServer();
