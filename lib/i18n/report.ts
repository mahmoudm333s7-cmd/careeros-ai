/**
 * Every word the report says about itself, in both languages. The report's
 * language starts from the site language when the report is created, then can
 * be switched independently with the report control.
 *
 * Nothing here is machine-translated: these are the words an Arabic-speaking
 * recruiter would use, and the disclosures keep their full strength.
 */
export type ReportLang = "en" | "ar";

type Strings = {
  title: string;
  untitledRole: string;
  sampleTitle: string;
  sampleBanner: string;
  printHead: (role: string) => string;
  printSub: string;
  printNote: string;
  englishReview: string;
  arabicReview: string;
  translating: string;
  translateFailed: string;
  langGroupLabel: string;
  cards: { a: string; b: string; c: string; d: string; e: string; f: string };
  tabs: { fixes: string; keywords: string; courses: string };
  tabsLabel: string;
  counted: string;
  outOf: string;
  scoreAriaLabel: (score: number) => string;
  whereScore: string;
  strong: string;
  needsWork: string;
  atRisk: string;
  measuredNote: string;
  whatThatMeans: string;
  facts: (words: number, bullets: number, quantified: number) => string;
  counts: (bullets: number, keywords: number, rewrites: number) => string;
  cvLineByLine: string;
  legendGood: string;
  legendWarn: string;
  legendBad: string;
  writtenReview: string;
  aiPending: string;
  aiUnavailableTitle: string;
  aiUnavailableBody: (detail: string) => string;
  gaps: string;
  alreadyStrong: string;
  readExplanation: string;
  hideDetail: string;
  stubTitle: string;
  stubBody: string;
  doThis: string;
  add: string;
  whyLabel: string;
  yourLineEditable: string;
  editLineLabel: string;
  scoreUpdates: string;
  whyMatters: string;
  aiSuggestion: string;
  ruleSuggestion: string;
  copy: string;
  copied: string;
  confidence: string;
  placeholderNote: string;
  nothingToChange: string;
  lineAlreadyGood: string;
  skillsBlock: {
    missing: (n: number) => string;
    evidenceCore: (role: string) => string;
    evidenceJob: string;
    evidenceSecondary: (role: string) => string;
    notFound: string;
    add: (label: string) => string;
    course: (title: string) => string;
    counts: [string, string, string];
    presentMissing: (present: number, missing: number) => string;
  };
  missingSkillsTitle: string;
  missingSkillsLede: (missing: number, total: number, role: string) => string;
  coverageTitle: (coverage: number) => string;
  postingWords: string;
  checkedAgainstJob: string;
  coursesTitle: string;
  coursesLede: string;
  noCourses: string;
  free: string;
  paid: string;
  open: string;
  downloadReport: string;
  downloadMarkdown: string;
  buildingPdf: string;
  pdfFailed: string;
  printPdf: string;
  reportDisappears: string;
  startAnother: string;
  removedBeforeSending: string;
  closeSheet: string;
  bands: [string, string, string, string, string];
  weight: (percent: number) => string;
  subscores: Record<string, string>;
  groups: Record<string, string>;
};

export const REPORT_STRINGS: Record<ReportLang, Strings> = {
  en: {
    title: "Your report",
    untitledRole: "Untitled role",
    sampleTitle: "Sample report",
    sampleBanner: "Sample report - fictional CV",
    printHead: (role) => `CareerOS · CV report for ${role}`,
    printNote: "Generated in your browser. Nothing was stored, and the printed page is the only copy.",
    printSub: "Generated in your browser. Nothing was stored, and the printed page is the only copy.",
    englishReview: "English review",
    arabicReview: "التحليل بالعربية",
    translating: "جارٍ إعداد التحليل بالعربية…",
    translateFailed: "The Arabic review could not be produced. The English report is unchanged.",
    langGroupLabel: "Language of the written review",
    cards: {
      a: "A · Score overview",
      b: "B · What is working",
      c: "C · What is missing",
      d: "D · Lines that weaken your CV",
      e: "E · Suggested rewrites",
      f: "F · Recommended learning",
    },
    tabs: { fixes: "Fixes", keywords: "Keywords", courses: "Courses" },
    tabsLabel: "Report sections",
    counted: "Counted",
    outOf: "out of 100",
    scoreAriaLabel: (score) => `Overall score ${score} out of 100`,
    whereScore: "Where the score comes from",
    strong: "Strong",
    needsWork: "Needs work",
    atRisk: "At risk",
    measuredNote: "This measures what a parser and a fast reader see, not whether a human will hire you.",
    whatThatMeans: "What that means",
    facts: (words, bullets, quantified) => `${words} words · ${bullets} bullets · ${quantified} quantified`,
    counts: (bullets, keywords, rewrites) =>
      `${bullets} quantified bullets · ${keywords} missing keywords · ${rewrites} rewrites`,
    cvLineByLine: "Your CV, line by line",
    legendGood: "Number and a strong verb",
    legendWarn: "One of the two",
    legendBad: "Neither, or rewritten by the AI",
    writtenReview: "The written review",
    aiPending: "Reading your CV and the posting. This takes a few seconds.",
    aiUnavailableTitle: "AI review unavailable right now.",
    aiUnavailableBody: (detail) =>
      `Everything measured on this page, the score, the subscores, the keywords and the courses, was computed without it and is complete. ${detail}`,
    gaps: "Gaps",
    alreadyStrong: "Already strong",
    readExplanation: "Read the full explanation",
    hideDetail: "Hide detail",
    stubTitle: "Stub review.",
    stubBody: "No model was called on this deployment.",
    doThis: "Do this",
    add: "Add",
    whyLabel: "Why:",
    yourLineEditable: "Your line, editable",
    editLineLabel: "Edit this line",
    scoreUpdates: "The score and bars update as you type. No model is called for this.",
    whyMatters: "Why this matters.",
    aiSuggestion: "AI suggestion",
    ruleSuggestion: "Rule-based suggestion",
    copy: "Copy",
    copied: "Copied",
    confidence: "confidence",
    placeholderNote: "Add your real number where the bracket is. Nothing here was invented for you.",
    nothingToChange: "Nothing to change.",
    lineAlreadyGood: "This line already carries a number and a strong verb.",
    skillsBlock: {
      missing: (n) => `${n} missing`,
      evidenceCore: (role) => `A core skill for ${role}: the benchmark lists it as expected.`,
      evidenceJob: "Named in this posting.",
      evidenceSecondary: (role) => `A secondary skill for ${role}.`,
      notFound: "Not found anywhere in your CV.",
      add: (label) => `Add ${label} to your Skills section, with one line showing where you used it.`,
      course: (title) => `Course: ${title}`,
      counts: ["counts x3", "counts x2", "counts x1"],
      presentMissing: (present, missing) => `${present} present, ${missing} missing`,
    },
    missingSkillsTitle: "Skills this role needs that your CV does not show",
    missingSkillsLede: (missing, total, role) =>
      `${missing} of ${total} tracked skills are absent from your text. Grouped by how much each one matters for ${role}.`,
    coverageTitle: (coverage) => `Every tracked keyword · ${coverage}% weighted coverage`,
    postingWords: "From the posting's own words",
    checkedAgainstJob: "Checked against the job description",
    coursesTitle: "Courses that close these gaps",
    coursesLede:
      "Matched to the skills this posting wants and your CV does not show. Links checked when the list was last reviewed.",
    noCourses: "No gap large enough to justify a course. That is a good sign.",
    free: "Free",
    paid: "Paid",
    open: "Open",
    downloadReport: "Download report",
    downloadMarkdown: "Download Markdown",
    buildingPdf: "Building the PDF…",
    pdfFailed: "The PDF could not be built in this browser. Use Print / Save as PDF instead.",
    printPdf: "Print / Save as PDF",
    reportDisappears: "This report disappears when you close the tab.",
    startAnother: "Start another analysis",
    removedBeforeSending: "Removed before sending:",
    closeSheet: "Close",
    weight: (percent) => `weight ${percent}%`,
    subscores: {
      keywordMatch: "Keyword match",
      sections: "Section completeness",
      achievements: "Quantified achievements",
      formatting: "Formatting and parseability",
      length: "Length and density",
    },
    groups: { core: "Core", secondary: "Secondary", posting: "Posting" },
    bands: [
      "Large parts of this CV are hard for a parser to read. Start with the weak lines below.",
      "Several basics are missing. The fixes below are the shortest path to a higher score.",
      "Strong foundation, but several role-specific keywords are missing.",
      "Close to ready. What is left is detail work on the lines below.",
      "This reads well to a parser. Check the posting's own words before you send it.",
    ],
  },
  ar: {
    title: "تقريرك",
    untitledRole: "وظيفة بلا مسمى",
    sampleTitle: "تقرير تجريبي",
    sampleBanner: "تقرير تجريبي - سيرة ذاتية خيالية",
    printHead: (role) => `CareerOS · تقرير السيرة الذاتية لوظيفة ${role}`,
    printSub: "أُنشئ في متصفحك. لم يُخزَّن شيء، والنسخة المطبوعة هي النسخة الوحيدة.",
    printNote: "أُنشئ في متصفحك. لم يُخزَّن شيء، والصفحة المطبوعة هي النسخة الوحيدة.",
    englishReview: "التحليل بالإنجليزية",
    arabicReview: "التحليل بالعربية",
    translating: "جارٍ إعداد التحليل بالعربية…",
    translateFailed: "لم نتمكن من إعداد التحليل العربي. تقرير الإنجليزية كما هو دون تغيير.",
    langGroupLabel: "لغة التحليل المكتوب",
    cards: {
      a: "أ · نظرة على الدرجة",
      b: "ب · ما هو قوي في سيرتك",
      c: "ج · ما ينقص سيرتك",
      d: "د · أسطر تُضعف سيرتك",
      e: "هـ · صياغات مقترحة",
      f: "و · تعلّم مقترح",
    },
    tabs: { fixes: "الإصلاحات", keywords: "المهارات", courses: "الدورات" },
    tabsLabel: "أقسام التقرير",
    counted: "محسوب",
    outOf: "من 100",
    scoreAriaLabel: (score) => `الدرجة الإجمالية ${score} من 100`,
    whereScore: "من أين جاءت الدرجة",
    strong: "قوي",
    needsWork: "يحتاج عملًا",
    atRisk: "معرّض للاستبعاد",
    measuredNote: "هذا يقيس ما يراه ATS والقارئ السريع، لا ما إذا كان إنسان سيوظفك.",
    whatThatMeans: "ماذا يعني ذلك",
    facts: (words, bullets, quantified) => `${words} كلمة · ${bullets} نقطة · ${quantified} منها بأرقام`,
    counts: (bullets, keywords, rewrites) =>
      `${bullets} نقطة مدعومة بأرقام · ${keywords} مهارة ناقصة · ${rewrites} صياغة مقترحة`,
    cvLineByLine: "سيرتك، سطرًا بسطر",
    legendGood: "رقم وفعل قوي",
    legendWarn: "واحد من الاثنين",
    legendBad: "لا هذا ولا ذاك، أو أعاد الذكاء الاصطناعي صياغته",
    writtenReview: "التحليل المكتوب",
    aiPending: "يقرأ سيرتك وإعلان الوظيفة. يستغرق ذلك ثوانٍ.",
    aiUnavailableTitle: "التحليل بالذكاء الاصطناعي غير متاح الآن.",
    aiUnavailableBody: (detail) =>
      `كل ما هو محسوب في هذه الصفحة، الدرجة والدرجات الفرعية والمهارات والدورات، حُسب دونها وهو كامل. ${detail}`,
    gaps: "الفجوات",
    alreadyStrong: "قوي بالفعل",
    readExplanation: "اقرأ الشرح كاملًا",
    hideDetail: "أخفِ التفاصيل",
    stubTitle: "مراجعة تجريبية.",
    stubBody: "لم يُستدعَ أي نموذج في هذا النشر.",
    doThis: "افعل هذا",
    add: "أضف",
    whyLabel: "السبب:",
    yourLineEditable: "سطرك، قابل للتعديل",
    editLineLabel: "عدّل هذا السطر",
    scoreUpdates: "تتحدث الدرجة والأشرطة أثناء الكتابة. لا يُستدعى أي نموذج لهذا.",
    whyMatters: "لماذا يهم هذا.",
    aiSuggestion: "اقتراح الذكاء الاصطناعي",
    ruleSuggestion: "اقتراح بقواعد محسوبة",
    copy: "انسخ",
    copied: "نُسخ",
    confidence: "الثقة",
    placeholderNote: "ضع رقمك الحقيقي مكان القوس. لم يُختلق شيء هنا نيابة عنك.",
    nothingToChange: "لا شيء يحتاج تعديلًا.",
    lineAlreadyGood: "هذا السطر يحمل رقمًا وفعلًا قويًا بالفعل.",
    skillsBlock: {
      missing: (n) => `${n} ناقصة`,
      evidenceCore: (role) => `مهارة أساسية لـ${role}: النموذج الوظيفي يعدّها متوقعة.`,
      evidenceJob: "مذكورة في هذا الإعلان.",
      evidenceSecondary: (role) => `مهارة ثانوية لـ${role}.`,
      notFound: "غير موجودة في أي مكان في سيرتك.",
      add: (label) => `أضف ${label} إلى قسم المهارات، مع سطر واحد يبيّن أين استخدمتها.`,
      course: (title) => `دورة: ${title}`,
      counts: ["تُحسب ×3", "تُحسب ×2", "تُحسب ×1"],
      presentMissing: (present, missing) => `${present} موجودة، و${missing} ناقصة`,
    },
    missingSkillsTitle: "مهارات تطلبها الوظيفة ولا تظهر في سيرتك",
    missingSkillsLede: (missing, total, role) =>
      `${missing} من ${total} مهارة متتبَّعة غائبة عن نصك. مرتبة بحسب أهميتها لوظيفة ${role}.`,
    coverageTitle: (coverage) => `كل المهارات المتتبَّعة · تغطية موزونة ${coverage}%`,
    postingWords: "من كلمات الإعلان نفسه",
    checkedAgainstJob: "تم التحقق منها في وصف الوظيفة",
    coursesTitle: "دورات تسد هذه الفجوات",
    coursesLede: "مطابقة للمهارات التي يطلبها الإعلان ولا تظهر في سيرتك. روجعت الروابط عند آخر تحديث للقائمة.",
    noCourses: "لا فجوة كبيرة تستدعي دورة. هذه علامة جيدة.",
    free: "مجاني",
    paid: "مدفوع",
    open: "افتح",
    downloadReport: "نزّل التقرير",
    downloadMarkdown: "نزّل Markdown",
    buildingPdf: "جارٍ بناء ملف PDF…",
    pdfFailed: "تعذّر بناء ملف PDF في هذا المتصفح. استخدم الطباعة أو حفظ بصيغة PDF.",
    printPdf: "طباعة / حفظ بصيغة PDF",
    reportDisappears: "هذا التقرير يختفي عند إغلاق التبويب.",
    startAnother: "ابدأ تحليلًا آخر",
    removedBeforeSending: "حُذف قبل الإرسال:",
    closeSheet: "إغلاق",
    weight: (percent) => `الوزن ${percent}%`,
    subscores: {
      keywordMatch: "مطابقة الكلمات المفتاحية",
      sections: "اكتمال الأقسام",
      achievements: "إنجازات مدعومة بأرقام",
      formatting: "التنسيق وقابلية القراءة الآلية",
      length: "الطول والكثافة",
    },
    groups: { core: "أساسية", secondary: "ثانوية", posting: "من الإعلان" },
    bands: [
      "أجزاء كبيرة من هذه السيرة يصعب على ATS قراءتها. ابدأ بالأسطر الضعيفة أدناه.",
      "عدة أساسيات ناقصة. الإصلاحات أدناه هي أقصر طريق إلى درجة أعلى.",
      "أساس قوي، لكن عدة كلمات مفتاحية خاصة بالوظيفة ناقصة.",
      "قريب من الجاهزية. ما بقي تفاصيل في الأسطر أدناه.",
      "هذه السيرة تُقرأ جيدًا لنظام ATS. راجع كلمات الإعلان نفسه قبل الإرسال.",
    ],
  },
};
