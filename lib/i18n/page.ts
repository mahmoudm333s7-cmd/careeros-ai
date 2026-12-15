/**
 * The page sections. The Arabic here is written at the same length and with the
 * same force as the English: the Limits and Privacy copy is the part of this
 * site that must never be softened, shortened or summarised.
 *
 * ATS stays ATS in Arabic, by Mahmoud's decision: it is the term people use.
 */
import type { Locale } from "../i18n";

const AR_MONTHS = [
  "يناير",
  "فبراير",
  "مارس",
  "أبريل",
  "مايو",
  "يونيو",
  "يوليو",
  "أغسطس",
  "سبتمبر",
  "أكتوبر",
  "نوفمبر",
  "ديسمبر",
];

/** 2026-12-13 reads as 13 ديسمبر 2026: an ISO date inside Arabic prose flips its parts. */
function arabicDate(iso: string) {
  const [year, month, day] = iso.split("-").map(Number);
  return `${day} ${AR_MONTHS[(month || 1) - 1]} ${year}`;
}

type PageStrings = {
  how: { title: string; lede: string };
  story: { read: string; count: string; judge: string; readBody: string; countBody: string; judgeBody: string };
  scoring: { title: string; lede: string; note: (roles: number, reviewed: string) => string };
  segments: { keywordMatch: string; sections: string; achievements: string; formatting: string; length: string };
  segmentNotes: { keywordMatch: string; sections: string; achievements: string; formatting: string; length: string };
  limits: {
    title: string;
    lede: string;
    measureTitle: string;
    measure: string[];
    cannotTitle: string;
    cannot: string[];
  };
  privacy: {
    title: string;
    flow: [string, string, string, string];
    doTitle: string;
    doPoints: () => string[];
    notFixTitle: string;
    notFix: string[];
    closing: (courses: number) => string;
    policyLink: string;
  };
  faq: { question: string; answer: string }[];
  footer: { built: string; source: string };
  storyVisual: { cards: [string, string, string]; countRows: string[]; countNote: string; rewriteNote: string; sectionTag: string };
  sample: {
    tag: string;
    found: (n: number) => string;
    detail: (score: number, keywords: number, weak: number) => string;
    caption: string;
    legendWeak: string;
    legendGood: string;
    legendDashed: string;
    before: string;
  };
};

export const PAGE: Record<Locale, PageStrings> = {
  en: {
    how: { title: "How it works", lede: "Three things happen, in this order. Two are measurements, one is judgement." },
    story: {
      read: "Read",
      count: "Count",
      judge: "Judge",
      readBody:
        "PDF text is pulled out page by page, Word files through their own document format, TXT decoded as text. A scanned PDF is refused with a message saying so instead of being analysed as noise.",
      countBody:
        "Sections, contact details, dates, bullets, how many carry a number, how many open with a real verb, word count, density, and the skills this posting asks for. All in code, so the same CV always scores the same.",
      judgeBody:
        "Gemini reads the redacted text and writes the strengths, the gaps and the line rewrites, each with a confidence. Every rewrite is checked against your real text and dropped if the line is not there.",
    },
    scoring: {
      title: "How the score is built",
      lede: "Five subscores, each weighted. Pick one to see what it measures.",
      note: (roles, reviewed) =>
        `${roles} role benchmarks, last reviewed ${reviewed}. They list requirements that recur in public job postings; they never contain anyone's CV.`,
    },
    segments: {
      keywordMatch: "Keyword match",
      sections: "Sections",
      achievements: "Achievements",
      formatting: "Formatting",
      length: "Length",
    },
    segmentNotes: {
      keywordMatch:
        "How much of what the job asks for appears in your CV. A core skill counts 3, a secondary skill 2, a term that only appears in this posting 1.",
      sections: "Experience 35, education 20, skills 30, summary 15. A missing section loses its weight.",
      achievements:
        "65% is the share of bullets carrying a number, 35% the share opening with a strong verb.",
      formatting:
        "Starts at 100 and loses points for real problems: no email, no phone, no link, too few bullets, bullets over 40 words, no dates, first-person voice, shouted lines.",
      length:
        "350-800 words is the sweet spot. Under 120 scores 20, over 1,500 scores 55, and dense bullets cost 5 more.",
    },
    limits: {
      title: "Limits",
      lede: "Worth knowing before you trust a number on a screen.",
      measureTitle: "What we measure",
      measure: [
        "Which sections exist and can be found by a parser.",
        "How many bullets carry a number, and how many open with a strong verb.",
        "Contact details, date ranges, bullet length, first-person voice, shouted lines.",
        "Which tracked skills from the posting and the role benchmark appear in your text.",
        "Word count and density against the 1-2 page range recruiters read.",
      ],
      cannotTitle: "What we can't",
      cannot: [
        "Tell you whether a human will like you. This measures what a parser and a fast reader see.",
        "Know today's postings: the benchmark is curated, not a live crawl. A niche role falls back to the closest one, and the report says so.",
        "Read meaning in synonyms perfectly. \"Built pipelines in Airflow\" and a posting asking for \"orchestration\" is a match a human sees faster than the keyword pass.",
        "Predict a specific vendor's ATS. It scores the properties most parsers share.",
        "Guarantee the AI review: it may be unavailable when the owner has not enabled a paid Gemini project or when Google rejects a request. Your score never depends on it.",
      ],
    },
    privacy: {
      title: "Privacy",
      flow: ["Your browser", "This server", "Google Gemini", "Report in your tab"],
      doTitle: "What we do",
      doPoints: () => [
        "CareerOS does not deliberately save uploaded CVs or reports in a database or file store. The app does not log CV text; hosting providers may process temporary technical request data.",
        "Before text is sent to Google, best-effort patterns remove recognizable name lines, email, phone numbers, profile links and labeled or common street addresses. The report lists what matched; this is not anonymisation.",
        "The report lives in this browser tab. Close it and the report is gone.",
        "No account, no email capture, no analytics, no tracking pixels.",
      ],
      notFixTitle: "What that does not fix",
      notFix: [
        "If you opt in and the paid AI review is enabled, the remaining CV text is sent to Google Gemini. Google's paid-service terms allow limited prompt and response logs for safety and legal purposes, but not product improvement. The unpaid API route is disabled for CV review.",
        "Redaction lowers the risk; it does not remove it. A unique employer, university, project or publication can still identify you.",
        "A CV can contain sensitive personal information. Do not upload one unless you accept the processing described here and can lawfully share it.",
        "Do not upload a CV you are not willing to send to a third-party model.",
      ],
      closing: (courses) =>
        `${courses} courses in the recommendations, each with a real provider link, checked when the list was last reviewed.`,
      policyLink: "Read the full privacy policy",
    },
    faq: [
      { question: "Does CareerOS save my CV?", answer: "CareerOS does not intentionally save uploaded CV files or reports in a database. The file is processed for the request and the report stays in your browser tab. Hosting providers may process temporary request and security metadata; the AI provider may retain limited content for safety checks under its terms." },
      { question: "Does CareerOS predict a specific ATS decision?", answer: "No. It checks common parsing and CV-writing signals. It cannot reproduce a specific employer's ATS or guarantee that a recruiter will shortlist you." },
      { question: "Which files can I upload?", answer: "Text-based PDF, DOCX, TXT, and Markdown files up to 4 MB. Scanned PDFs without selectable text are not supported." },
      { question: "Is CareerOS free?", answer: "The local score and report are available without an account or charge. The optional AI-written review depends on the site's Gemini configuration and may be unavailable." },
    ],
    footer: { built: "Built by Mahmoud Khalaf-Allah", source: "Source code" },
    storyVisual: {
      cards: ["Read · sample CV", "Count · same sample CV", "Judge · one weak line"],
      countRows: ["Words", "Bullets", "With a number", "Missing keywords"],
      countNote: "All counted in code. The same CV always produces the same numbers.",
      rewriteNote: "Rule-based rewrite, checked against your own text.",
      sectionTag: "section detected",
    },
    sample: {
      tag: "Sample",
      found: (n) => `CareerOS found ${n} opportunities in this sample`,
      detail: (score, keywords, weak) => `Score ${score}/100 · ${keywords} missing keywords · ${weak} weak lines`,
      caption: "See what the analysis catches before you upload your own CV.",
      legendWeak: "Weak line: no result, no number",
      legendGood: "Measurable line: action and a number",
      legendDashed: "Dashed: asked for by the job, missing from the CV",
      before: "Before CareerOS",
    },
  },
  ar: {
    how: { title: "كيف يعمل", lede: "ثلاثة أشياء تحدث بهذا الترتيب. اثنان قياس، وواحد حكم." },
    story: {
      read: "يقرأ",
      count: "يحسب",
      judge: "يحكم",
      readBody:
        "يُستخرج نص PDF صفحة بصفحة، وملفات Word عبر صيغتها الخاصة، وTXT كنص. ويُرفض PDF الممسوح ضوئيًا برسالة تشرح ذلك، بدلًا من تحليله كضجيج.",
      countBody:
        "الأقسام، وبيانات التواصل، والتواريخ، والنقاط، وكم نقطة تحمل رقمًا، وكم تبدأ بفعل حقيقي، وعدد الكلمات، والكثافة، والمهارات التي يطلبها هذا الإعلان. كل ذلك بالكود، فالسيرة نفسها تحصل على الدرجة نفسها دائمًا.",
      judgeBody:
        "يقرأ Gemini النص بعد إخفاء بياناتك، ويكتب نقاط القوة والفجوات وصياغات الأسطر، ولكل منها درجة ثقة. وكل صياغة تُفحص مقابل نصك الحقيقي وتُسقط إن لم يكن السطر موجودًا.",
    },
    scoring: {
      title: "كيف تُحسب الدرجة",
      lede: "خمس درجات فرعية، لكل منها وزن. اختر واحدة لترى ما تقيسه.",
      note: (roles, reviewed) =>
        `${roles} نموذجًا وظيفيًا، آخر مراجعة ${arabicDate(reviewed)}. تسرد متطلبات تتكرر في إعلانات وظائف عامة، ولا تحتوي سيرة أي شخص.`,
    },
    segments: {
      keywordMatch: "مطابقة الكلمات المفتاحية",
      sections: "الأقسام",
      achievements: "الإنجازات",
      formatting: "التنسيق",
      length: "الطول",
    },
    segmentNotes: {
      keywordMatch:
        "مقدار ما يطلبه الإعلان من كلمات يظهر في سيرتك. المهارة الأساسية تُحسب 3، والثانوية 2، والمصطلح الذي يظهر في هذا الإعلان فقط 1.",
      sections: "الخبرة 35، والتعليم 20، والمهارات 30، والملخص 15. القسم الغائب يفقد وزنه.",
      achievements: "65% نسبة النقاط التي تحمل رقمًا، و35% نسبة التي تبدأ بفعل قوي.",
      formatting:
        "تبدأ من 100 وتفقد نقاطًا لمشكلات حقيقية: لا بريد، لا هاتف، لا رابط، نقاط قليلة جدًا، نقاط تتجاوز 40 كلمة، لا تواريخ، صيغة المتكلم، أسطر مكتوبة بحروف كبيرة.",
      length: "350-800 كلمة هو النطاق الأمثل. أقل من 120 تحصل على 20، وأكثر من 1,500 على 55، والنقاط الكثيفة تخسر 5 أخرى.",
    },
    limits: {
      title: "الحدود",
      lede: "يُستحسن معرفتها قبل أن تثق برقم على شاشة.",
      measureTitle: "ما نقيسه",
      measure: [
        "أي الأقسام موجود ويمكن لنظام التحليل إيجاده.",
        "كم نقطة تحمل رقمًا، وكم تبدأ بفعل قوي.",
        "بيانات التواصل، ونطاقات التواريخ، وطول النقطة، وصيغة المتكلم، والأسطر المكتوبة بحروف كبيرة.",
        "أي مهارات متتبَّعة من الإعلان والنموذج الوظيفي تظهر في نصك.",
        "عدد الكلمات والكثافة مقابل نطاق الصفحة أو الصفحتين الذي يقرأه المسؤولون.",
      ],
      cannotTitle: "ما لا نستطيعه",
      cannot: [
        "أن نقول لك إن كان إنسان سيحبك. هذا يقيس ما يراه ATS والقارئ السريع.",
        "أن نعرف إعلانات اليوم: النموذج مُنتقى يدويًا وليس زحفًا حيًّا. والوظيفة المتخصصة ترجع إلى أقرب نموذج، والتقرير يقول ذلك.",
        "أن نقرأ المعنى في المترادفات بدقة تامة. «بنيت خطوط أنابيب في Airflow» وإعلان يطلب «orchestration» تطابق يراه إنسان أسرع من مرور الكلمات المفتاحية.",
        "أن نتوقع نظام ATS لمزوّد بعينه. نحن نقيّم الخصائص التي تشترك فيها معظم أنظمة التحليل.",
        "أن نضمن مراجعة الذكاء الاصطناعي: قد لا تتاح إذا لم يفعّل المالك مشروع Gemini مدفوعًا أو رفضت Google الطلب. ودرجتك لا تعتمد عليها أبدًا.",
      ],
    },
    privacy: {
      title: "الخصوصية",
      flow: ["متصفحك", "هذا الخادم", "Google Gemini", "التقرير في تبويبك"],
      doTitle: "ما نفعله",
      doPoints: () => [
        "لا يحفظ CareerOS ملفات السير أو التقارير عمدًا في قاعدة بيانات أو مخزن ملفات. ولا يسجل التطبيق نص السيرة؛ لكن قد يعالج مزود الاستضافة بيانات تقنية مؤقتة عن الطلب.",
        "قبل إرسال النص إلى Google، تحاول أنماط الإخفاء حذف أسطر الاسم والبريد وأرقام الهاتف وروابط الملف الشخصي والعناوين المعرّفة أو الشائعة. يعرض التقرير ما طابقته الأنماط، لكن ذلك لا يجعل النص مجهول الهوية.",
        "التقرير يعيش في هذا التبويب. أغلقه فيختفي التقرير.",
        "بلا حساب، وبلا جمع بريد، وبلا تحليلات، وبلا بكسلات تتبع.",
      ],
      notFixTitle: "ما لا يصلحه ذلك",
      notFix: [
        "إذا وافقت وكانت المراجعة المدفوعة مفعلة، يُرسل باقي نص السيرة إلى Google Gemini. تسمح شروط Google المدفوعة بسجلات محدودة للطلبات والردود لأغراض السلامة والقانون، لكنها لا تسمح باستخدامها لتحسين المنتجات. مسار API المجاني متوقف عن مراجعة السير.",
        "الإخفاء يقلل الخطر ولا يزيله. صاحب عمل أو جامعة أو مشروع أو منشور فريد قد يعرّفك.",
        "قد تحتوي السيرة على بيانات شخصية حساسة. لا ترفعها إلا إذا كنت تقبل المعالجة الموضحة هنا ويحق لك مشاركتها.",
        "لا ترفع سيرة لا ترغب في إرسالها إلى نموذج خارجي.",
      ],
      closing: (courses) =>
        `${courses} دورة في التوصيات، لكل منها رابط مزوّد حقيقي، روجعت عند آخر تحديث للقائمة.`,
      policyLink: "اقرأ سياسة الخصوصية كاملة",
    },
    faq: [
      { question: "هل يحفظ CareerOS سيرتي الذاتية؟", answer: "لا يحفظ CareerOS ملفات السير أو التقارير عمدًا في قاعدة بيانات. يُعالج الملف للطلب، ويبقى التقرير في تبويب المتصفح. قد يعالج مزود الاستضافة بيانات تقنية مؤقتة للطلبات والأمان، وقد يحتفظ مزود الذكاء الاصطناعي بمحتوى محدود لفحوصات السلامة وفق شروطه." },
      { question: "هل يتوقع CareerOS قرار نظام ATS بعينه؟", answer: "لا. يفحص إشارات شائعة في قراءة السير وكتابتها، لكنه لا يحاكي نظام جهة توظيف بعينها ولا يضمن اختيار مسؤول التوظيف لك." },
      { question: "ما أنواع الملفات المدعومة؟", answer: "ملفات PDF نصية وDOCX وTXT وMarkdown بحجم لا يتجاوز 4 ميجابايت. لا يدعم ملفات PDF الممسوحة ضوئيًا التي لا تحتوي نصًا قابلًا للتحديد." },
      { question: "هل استخدام CareerOS مجاني؟", answer: "الدرجة المحلية والتقرير متاحان بلا حساب أو رسوم. أما المراجعة الاختيارية المكتوبة بالذكاء الاصطناعي فتعتمد على إعداد Gemini في الموقع وقد لا تتوفر." },
    ],
    footer: { built: "بُني بواسطة محمود خلف الله", source: "الكود المصدري" },
    storyVisual: {
      cards: ["يقرأ · سيرة عيّنة", "يحسب · السيرة نفسها", "يحكم · سطر ضعيف واحد"],
      countRows: ["الكلمات", "النقاط", "تحمل رقمًا", "كلمات مفتاحية ناقصة"],
      countNote: "كل ذلك يُحسب بالكود. السيرة نفسها تعطي الأرقام نفسها دائمًا.",
      rewriteNote: "صياغة بقاعدة، مفحوصة مقابل نصك.",
      sectionTag: "قسم مكتشف",
    },
    sample: {
      tag: "عيّنة",
      found: (n) => `وجد CareerOS ${n} فرصًا في هذه العيّنة`,
      detail: (score, keywords, weak) => `الدرجة ${score}/100 · ${keywords} كلمات مفتاحية ناقصة · ${weak} أسطر ضعيفة`,
      caption: "شاهد ما يلتقطه التحليل قبل أن ترفع سيرتك.",
      legendWeak: "سطر ضعيف: لا نتيجة ولا رقم",
      legendGood: "سطر مدعوم برقم: فعل ورقم",
      legendDashed: "متقطع: يطلبه الإعلان ولا توجد في السيرة",
      before: "قبل CareerOS",
    },
  },
};
