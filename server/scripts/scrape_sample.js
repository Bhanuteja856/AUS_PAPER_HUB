/**
 * Ethical Scraper for Aditya University (Surampalem) Public Question Papers & Curriculum
 *
 * Usage:
 *   node scripts/scrape_sample.js
 *
 * Fetches & parses public PDF links from:
 *   - https://www.adityauniversity.in/examinations/model-question-papers
 *   - https://www.adityauniversity.in/examinations/old-question-papers
 */

const fs = require('fs');
const path = require('path');
const axios = require('axios');
const cheerio = require('cheerio');

const TARGET_PAGES = [
  {
    url: 'https://www.adityauniversity.in/examinations/model-question-papers',
    defaultType: 'Model Paper',
  },
  {
    url: 'https://www.adityauniversity.in/examinations/old-question-papers',
    defaultType: 'PYQ - Regular',
  },
];

const REQUEST_DELAY_MS = 1500;
const REQUEST_TIMEOUT_MS = 15000;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function inferMetadataFromText(contextText, href, defaultType) {
  const combined = `${contextText} ${href}`.toUpperCase();
  const codeMatch = contextText.match(/\(([A-Z0-9]+)\)/i);
  const subjectCode = codeMatch ? codeMatch[1].toUpperCase() : 'AU24';
  const cleanTitle = contextText.replace(/\([A-Z0-9]+\)/i, '').replace(/\s+/g, ' ').trim();

  let branch = 'COMMON';
  if (/DATA\s*SCIENCE|\bDS\b/.test(combined)) branch = 'DS';
  else if (/PROGRAMMING|COMPUTER|\bCSE\b/.test(combined)) branch = 'CSE';
  else if (/SOLID STATE|ELECTRONICS|\bECE\b/.test(combined)) branch = 'ECE';
  else if (/ELECTRICAL|\bEEE\b/.test(combined)) branch = 'EEE';
  else if (/AGRICULTUR|CROP/.test(combined)) branch = 'AGE';
  else if (/PETROLEUM|GEOLOGY/.test(combined)) branch = 'PT';

  return {
    title: cleanTitle || path.basename(href, '.pdf'),
    shortName: '',
    subjectCode,
    program: /244MS/.test(subjectCode) ? 'MBA' : 'B.Tech',
    branch,
    semester: '1-1',
    regulation: 'AU24',
    type: defaultType,
    examDate: '2024 Batch',
    pdfUrl: href.startsWith('http') ? href : `https://www.adityauniversity.in${href}`,
  };
}

async function scrapePage(target) {
  console.log(`🔎 Fetching ${target.url} ...`);
  const results = [];

  try {
    const response = await axios.get(target.url, {
      timeout: REQUEST_TIMEOUT_MS,
      headers: {
        'User-Agent': 'AU-PaperHub-Educational-Indexer/1.0',
        Accept: 'text/html,application/xhtml+xml',
      },
    });

    const $ = cheerio.load(response.data);

    $('a[href*=".pdf"], a[href*=".PDF"]').each((_, el) => {
      const href = $(el).attr('href') || '';
      if (href.includes('UGC.pdf') || href.includes('public_self_disclosure.pdf')) return;

      const tr = $(el).closest('tr');
      const contextText = tr.length
        ? tr.find('td, th').map((__, td) => $(td).text().replace(/\s+/g, ' ').trim()).get().filter(Boolean).join(' ')
        : $(el).parent().text().replace(/\s+/g, ' ').trim();

      results.push(inferMetadataFromText(contextText, href, target.defaultType));
    });

    console.log(`   Found ${results.length} PDF links on ${target.url}`);
  } catch (err) {
    console.warn(`⚠️  Could not fetch ${target.url}: ${err.message}`);
  }

  return results;
}

async function main() {
  const allPapers = [];

  for (let i = 0; i < TARGET_PAGES.length; i++) {
    const items = await scrapePage(TARGET_PAGES[i]);
    allPapers.push(...items);

    if (i < TARGET_PAGES.length - 1) {
      await sleep(REQUEST_DELAY_MS);
    }
  }

  const outPath = path.join(__dirname, '..', 'data', 'scraped_sample.json');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(allPapers, null, 2), 'utf8');

  console.log(`\n✅ Scraping complete. Saved ${allPapers.length} records to ${outPath}`);
}

main();
