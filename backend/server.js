import express from 'express';
import cors from 'cors';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Load questions data
let questionsData = null;
try {
  const dataPath = join(__dirname, 'data', 'questions.json');
  questionsData = JSON.parse(readFileSync(dataPath, 'utf-8'));
} catch (err) {
  console.error('Failed to load questions:', err.message);
}

// GET /api/questions - returns all questions
app.get('/api/questions', (req, res) => {
  if (!questionsData) {
    return res.status(500).json({ error: 'Questions data not loaded' });
  }
  res.json(questionsData);
});

// GET /api/categories - returns list of categories
app.get('/api/categories', (req, res) => {
  if (!questionsData?.tests) {
    return res.status(500).json({ error: 'Questions data not loaded' });
  }
  const categories = Object.keys(questionsData.tests);
  res.json({ categories });
});

// GET /api/questions/:category - returns questions for a category
app.get('/api/questions/:category', (req, res) => {
  if (!questionsData?.tests) {
    return res.status(500).json({ error: 'Questions data not loaded' });
  }
  const { category } = req.params;
  const decoded = decodeURIComponent(category);
  if (!questionsData.tests[decoded]) {
    return res.status(404).json({ error: 'Category not found' });
  }
  res.json(questionsData.tests[decoded]);
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ ok: true, status: 'running' });
});

app.listen(PORT, () => {
  console.log(`CDL API running at http://localhost:${PORT}`);
});
