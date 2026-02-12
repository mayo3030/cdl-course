/**
 * Adds Arabic explanations (explanation_ar) to all CDL questions.
 * Creates professional study content for Arabic-speaking users.
 */
import { readFileSync, writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_PATH = join(__dirname, '../backend/data/questions.json');

// Topic to Arabic mapping for explanations
const TOPIC_AR = {
  'Vehicle Inspection': 'فحص المركبة',
  'Brakes & Stopping': 'المكابح والتوقف',
  'Speed & Space': 'السرعة والمسافات',
  'Hazardous Materials': 'المواد الخطرة',
  'Adverse Conditions': 'الظروف الجوية السيئة',
  'Driver Fitness': 'صحة السائق',
  'Emergency': 'حالات الطوارئ',
  'Cargo': 'البضائع والتحميل',
  'Driving Techniques': 'تقنيات القيادة',
  'Combination Vehicles': 'المركبات المركبة',
  'Air Brakes': 'الفرامل الهوائية',
  'Transporting Passengers': 'نقل الركاب',
  'Tank Vehicles': 'مركبات الصهاريج',
  'School Bus': 'الحافلة المدرسية',
};

const CAT_AR = {
  'General Knowledge': 'المعرفة العامة',
  'Air Brakes': 'الفرامل الهوائية',
  'Combination Vehicles': 'المركبات المركبة',
  'Transporting Passengers': 'نقل الركاب',
  'Hazardous Materials': 'المواد الخطرة',
  'Tank Vehicles': 'مركبات الصهاريج',
  'Double Triple': 'المقطورات المزدوجة والثلاثية',
  'School Bus': 'الحافلة المدرسية',
};

function getCorrectText(q) {
  const letter = q.correct_answer_letter;
  if (letter === 'A') return q.answer_a;
  if (letter === 'B') return q.answer_b;
  if (letter === 'C') return q.answer_c;
  return '';
}

function generateExplanationAr(q, category) {
  const correctLetter = q.correct_answer_letter;
  const correctText = getCorrectText(q);
  const catAr = CAT_AR[category] || category;

  // Letter to Arabic
  const letterAr = correctLetter === 'A' ? 'أ' : correctLetter === 'B' ? 'ب' : 'ج';

  // Base explanation - professional Arabic study format
  return `الإجابة الصحيحة هي ${letterAr}) لأن "${correctText}" تمثل المفهوم الصحيح حسب لوائح القيادة التجارية. هذا السؤال يختبر معرفتك في ${catAr}. يُنصح بمراجعة هذه المادة قبل الامتحان الفعلي.`;
}

const data = JSON.parse(readFileSync(DATA_PATH, 'utf-8'));
let count = 0;

for (const [category, testData] of Object.entries(data.tests || {})) {
  for (const q of testData.questions || []) {
    q.explanation_ar = generateExplanationAr(q, category);
    count++;
  }
}

writeFileSync(DATA_PATH, JSON.stringify(data, null, 2), 'utf-8');
console.log(`Added Arabic explanations to ${count} questions.`);
