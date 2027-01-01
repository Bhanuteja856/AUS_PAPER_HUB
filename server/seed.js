const fs = require('fs');
const path = require('path');
const dns = require('dns');
const mongoose = require('mongoose');
require('dotenv').config();
const Paper = require('./models/Paper');
const Curriculum = require('./models/Curriculum');

try {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
} catch {
  // Ignore if DNS override is not supported
}

async function seed() {
  const dataDir = path.join(__dirname, 'data');
  const papersPath = path.join(dataDir, 'papers.json');
  const curriculumPath = path.join(dataDir, 'curriculum.json');

  const papers = fs.existsSync(papersPath)
    ? JSON.parse(fs.readFileSync(papersPath, 'utf8'))
    : [];
  const curriculum = fs.existsSync(curriculumPath)
    ? JSON.parse(fs.readFileSync(curriculumPath, 'utf8'))
    : [];

  console.log(`📦 Local data loaded: ${papers.length} papers, ${curriculum.length} curriculum items`);

  if (!process.env.MONGO_URI) {
    console.log('ℹ️  MONGO_URI not set in server/.env. Skipped MongoDB seeding.');
    return;
  }

  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('🔗 Connected to MongoDB...');

    if (papers.length > 0) {
      await Paper.deleteMany({});
      const mongoPapers = papers.map(({ _id, createdAt, updatedAt, ...rest }) => rest);
      const insertedPapers = await Paper.insertMany(mongoPapers);
      console.log(`✅ Seeded ${insertedPapers.length} papers into MongoDB`);
    }

    if (curriculum.length > 0) {
      await Curriculum.deleteMany({});
      const mongoCurriculum = curriculum.map(({ id, _id, ...rest }) => rest);
      const insertedCurriculum = await Curriculum.insertMany(mongoCurriculum);
      console.log(`✅ Seeded ${insertedCurriculum.length} curriculum documents into MongoDB`);
    }

    await mongoose.disconnect();
    console.log('🏁 MongoDB seeding complete!');
  } catch (err) {
    console.error('❌ MongoDB seed error:', err.message);
    process.exit(1);
  }
}

if (require.main === module) {
  seed();
}

module.exports = { seed };
