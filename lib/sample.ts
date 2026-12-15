import { scoreLocally } from "./score";
import { getBulletLines, isBulletLine, isQuantified, stripBulletMarker } from "./text";
import type { Locale } from "./i18n";

/**
 * The sample CV and the sample job posting are fictional, and every number the
 * sample shows is computed from them by the same scoring code the real report
 * uses. Nothing here is typed by hand: if the scorer changes, the sample
 * changes with it, and a test asserts that this file and the scorer agree.
 */

export const SAMPLE_CV = `Alex Doe
Data Analyst
alex.doe@example.com | +44 7700 900123
linkedin.com/in/alexdoe-sample

SUMMARY
Analyst with two years of reporting work in a small retail group, moving from
manual spreadsheets towards scripted analysis.

SKILLS
Python, Excel, pandas, Git

EXPERIENCE
Data Analyst, Northfield Retail — 2023 to Present
- Responsible for data analysis tasks
- Worked with databases
- Cut report time by 40% with a Python script
- Built weekly sales dashboards for three regional managers

EDUCATION
BSc Statistics, Northfield University, 2023
`;

export const SAMPLE_JOB = `Data Analyst

We are looking for a data analyst to join our commercial team. You will turn
transaction data into decisions the buying team can act on.

Responsibilities
- Write complex SQL against our warehouse and keep the queries documented
- Build and maintain dashboards in Tableau for commercial stakeholders
- Design and read A/B tests on pricing and promotion changes
- Automate recurring reporting so the team stops rebuilding spreadsheets
- Present findings to non-technical colleagues in writing and in person

Requirements
- 1-3 years in an analytics role, or a strong quantitative degree
- Fluent SQL and confident Excel; Python or R is a plus
- Experience with a BI tool such as Tableau or Power BI
- Clear written communication and comfortable presenting
- Attention to detail and a habit of checking your own numbers
`;

export const SAMPLE_CV_AR = `آدم عادل
محلل بيانات
adam.adel@example.com | +44 7700 900123
linkedin.com/in/adamadel-sample

الملخص المهني
محلل بيانات بخبرة عامين في التقارير لدى مجموعة تجزئة صغيرة، انتقل من الجداول اليدوية إلى التحليل البرمجي.

المهارات
Python، Excel، pandas، Git

الخبرة العملية
محلل بيانات، مجموعة نورثفيلد للتجزئة — 2023 حتى الآن
- كنت مسؤولًا عن تحليل البيانات وإعداد التقارير
- عملت على قواعد بيانات الشركة
- خفضت زمن إعداد التقارير بنسبة 40% باستخدام سكربت Python
- أنشأت لوحات متابعة أسبوعية للمبيعات استخدمها 3 مديرين إقليميين

التعليم
بكالوريوس الإحصاء، جامعة نورثفيلد، 2023
`;

export const SAMPLE_JOB_AR = `محلل بيانات

نبحث عن محلل بيانات للانضمام إلى فريقنا التجاري وتحويل بيانات المعاملات إلى قرارات تساعد فريق المشتريات.

المسؤوليات
- كتابة استعلامات SQL معقدة على مستودع البيانات وتوثيقها
- بناء لوحات متابعة باستخدام Tableau لأصحاب المصلحة في الفريق التجاري
- تصميم اختبارات A/B وقراءة نتائجها لتغييرات التسعير والعروض
- أتمتة التقارير المتكررة حتى لا يعيد الفريق بناء الجداول يدويًا
- عرض النتائج وشرحها للزملاء غير التقنيين كتابةً وفي الاجتماعات

المتطلبات
- خبرة من سنة إلى 3 سنوات في التحليلات أو شهادة كمية قوية
- إتقان SQL وExcel، وتُعد Python أو R ميزة إضافية
- خبرة بأداة ذكاء أعمال مثل Tableau أو Power BI
- تواصل كتابي واضح واستعداد لعرض النتائج
- انتباه للتفاصيل وعادة التحقق من دقة الأرقام
`;

export type LineTone = "good" | "warn" | "bad";

export interface SampleLine {
  text: string;
  tone: LineTone;
  note: string;
}

export interface SampleData {
  cvText: string;
  jobText: string;
  jobTitle: string;
  score: number;
  band: string;
  headline: string;
  subscores: { key: string; label: string; score: number; weight: number }[];
  weakLines: SampleLine[];
  measurableLine: string;
  missingKeywords: string[];
  opportunities: number;
  roleTitle: string;
  coverage: number;
}

const DUTY_OPENER = /^(responsible for|worked with|helped|assisted|involved|participated|duties)/i;
const DUTY_OPENER_AR = /^(كنت مسؤولًا عن|كنت مسؤولاً عن|توليت مسؤولية|ساعدت في|شاركت في)/;

function toneFor(line: string, locale: Locale): LineTone {
  const body = stripBulletMarker(line);
  const hasNumber = isQuantified(body);
  const duty = locale === "ar" ? DUTY_OPENER_AR.test(body) : DUTY_OPENER.test(body);
  if (hasNumber && !duty) return "good";
  if (duty && !hasNumber) return "bad";
  return "warn";
}

/** The note says what is actually wrong with this line, not a fixed string per tone. */
function noteFor(line: string, locale: Locale): string {
  const body = stripBulletMarker(line);
  const hasNumber = isQuantified(body);
  const duty = locale === "ar" ? DUTY_OPENER_AR.test(body) : DUTY_OPENER.test(body);
  if (locale === "ar") {
    if (duty && !hasNumber) return "يصف مسؤولية لا نتيجة";
    if (duty && hasNumber) return "يتضمن رقمًا لكنه يبدأ بوصف مهمة";
    if (!hasNumber) return "يذكر عملًا دون رقم يوضح أثره";
    return "فعل ونتيجة قابلة للقياس";
  }
  if (duty && !hasNumber) return "Describes a duty, not a result";
  if (duty && hasNumber) return "Has a number, but opens with a duty phrase";
  if (!hasNumber) return "Names an action, but no number to prove it";
  return "Action and a number";
}

function build(cvText = SAMPLE_CV, jobText = SAMPLE_JOB, jobTitle = "Data Analyst", roleId?: string, locale: Locale = "en"): SampleData {
  const local = scoreLocally({
    cvText,
    jobTitle,
    jobText,
    roleId,
  });

  const bullets = getBulletLines(cvText);
  const marked: SampleLine[] = bullets.map((line) => {
    const tone = toneFor(line, locale);
    return { text: line, tone, note: noteFor(line, locale) };
  });

  const weakLines = marked.filter((line) => line.tone !== "good");
  const measurable = marked.find((line) => line.tone === "good");
  // Show the gaps a reader would recognise: named in this posting first, then
  // core to the role, then alphabetical.
  const ranked = [...local.keywords.missing].sort((a, b) => {
    const aNamed = a.source === "both" || a.source === "job" ? 1 : 0;
    const bNamed = b.source === "both" || b.source === "job" ? 1 : 0;
    if (aNamed !== bNamed) return bNamed - aNamed;
    if (a.required !== b.required) return a.required ? -1 : 1;
    return a.label.localeCompare(b.label);
  });
  const missingKeywords = ranked.slice(0, 3).map((hit) => hit.label);

  return {
    cvText,
    jobText,
    jobTitle,
    score: local.scores.overall,
    band: local.scores.band,
    headline: local.scores.headline,
    subscores: local.scores.subscores.map((sub) => ({
      key: sub.key,
      label: sub.label,
      score: sub.score,
      weight: sub.weight,
    })),
    weakLines,
    measurableLine: measurable?.text ?? "",
    missingKeywords,
    opportunities: weakLines.length + missingKeywords.length,
    roleTitle: local.benchmark.roleTitle,
    coverage: local.keywords.coverage,
  };
}

/** Computed once at import time, from the real scorer. Never hand-edited. */
export const SAMPLE: SampleData = build();
export const SAMPLE_AR: SampleData = build(SAMPLE_CV_AR, SAMPLE_JOB_AR, "محلل بيانات", "data-analyst", "ar");

export function sampleBulletLines(): string[] {
  return SAMPLE_CV.split("\n").filter(isBulletLine);
}
