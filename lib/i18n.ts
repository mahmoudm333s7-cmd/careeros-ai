/**
 * Two locales, one direction switch. Site language and report language are
 * independent states: this module owns the site shell and the tool.
 */
export type Locale = "en" | "ar";

export const LOCALE_COOKIE = "careeros_lang";

export function isLocale(value: unknown): value is Locale {
  return value === "en" || value === "ar";
}

export function direction(locale: Locale): "ltr" | "rtl" {
  return locale === "ar" ? "rtl" : "ltr";
}

type Shell = {
  skip: string;
  nav: { how: string; scoring: string; limits: string; privacy: string; source: string; cta: string };
  langLabel: string;
  hero: { eyebrow: string; headline: string; lede: string; cta: string; sample: string; note: string };
  tool: {
    sectionTitle: string;
    steps: { upload: string; compare: string; improve: string };
    stepsLabel: string;
    stepStates: { done: string; active: string; todo: string };
    facts: (roles: number, courses: number) => string;
    factsNote: string;
    cvLabel: string;
    cvHint: string;
    chooseFile: string;
    fileHint: string;
    replace: string;
    remove: string;
    jobTitle: string;
    optional: string;
    jobTitlePlaceholder: string;
    roleBenchmark: string;
    autoIfBlank: string;
    detectRole: string;
    jobDescription: string;
    words: (count: number) => string;
    jobPlaceholder: string;
    submitCardTitle: string;
    submitCardBody: string;
    analyse: string;
    analysing: string;
    privacyLine: string;
    beforeUpload: string;
    privacyPoints: string[];
    readPrivacy: string;
    stageTitle: string;
    stages: { read: string; count: string; review: string; prepare: string };
    stageStates: { done: string; active: string; pending: string };
    reassure: string;
    stopWaiting: string;
    stopped: string;
    errors: {
      fileType: string;
      fileTypeHint: string;
      fileBig: string;
      fileBigHint: string;
      noFile: string;
      noFileHint: string;
      jobShort: string;
      jobShortHint: (min: number) => string;
      unreachable: string;
      unreachableHint: string;
      reviewIncomplete: string;
      reviewUnavailable: string;
      generic: string;
    };
    reportTitle: string;
  };
};

export const SHELL: Record<Locale, Shell> = {
  en: {
    skip: "Skip to the analysis",
    nav: { how: "How it works", scoring: "Scoring", limits: "Limits", privacy: "Privacy", source: "Source", cta: "Analyse my CV" },
    langLabel: "Language",
    hero: {
      eyebrow: "Free ATS-style CV check",
      headline: "Find out why your CV gets filtered before a person reads it.",
      lede: "Upload your CV and the job you want. CareerOS reads both, highlights the lines that lose interviews, and shows the skills the posting asks for that your CV never mentions.",
      cta: "Analyse my CV for free",
      sample: "See a sample report",
      note: "No account · Free to try · Your report stays in this browser tab",
    },
    tool: {
      sectionTitle: "Analyse your CV",
      steps: { upload: "Upload", compare: "Compare", improve: "Improve" },
      stepsLabel: "Analysis steps",
      stepStates: { done: "done", active: "current step", todo: "not started" },
      facts: (roles, courses) => `${roles} role benchmarks · ${courses} learning resources`,
      factsNote: "Built for clarity, not false promises.",
      cvLabel: "Your CV",
      cvHint: "PDF, DOCX or TXT",
      chooseFile: "Drop your CV here, or choose a file",
      fileHint: "PDF, DOCX or TXT, up to 5 MB",
      replace: "Replace",
      remove: "Remove",
      jobTitle: "Job title",
      optional: "optional",
      jobTitlePlaceholder: "Bioinformatics Scientist",
      roleBenchmark: "Role benchmark",
      autoIfBlank: "auto if left blank",
      detectRole: "Detect from the job description",
      jobDescription: "Job description",
      words: (count) => `${count} words`,
      jobPlaceholder: "Paste the responsibilities and requirements from the posting.",
      submitCardTitle: "Get your report",
      submitCardBody:
        "One score, the skills the posting wants and your CV never mentions, the lines that lose interviews, and a rewrite for each of them.",
      analyse: "Analyse my CV",
      analysing: "Analysing…",
      privacyLine: "We don't store your CV. Analysis runs on Google Gemini.",
      beforeUpload: "Before you upload",
      privacyPoints: [
        "Your CV is read in memory for this request and not stored.",
        "Best-effort patterns remove recognizable name lines, email, phone numbers, profile links and addresses before AI review.",
        "The rest is sent to Google Gemini on the free tier.",
        "Do not upload anything you are not comfortable sending to a third-party AI provider.",
      ],
      readPrivacy: "Read privacy details",
      stageTitle: "Analysing your CV",
      stages: {
        read: "Reading your CV",
        count: "Counting what a parser sees",
        review: "Reviewing with AI",
        prepare: "Preparing your report",
      },
      stageStates: { done: "finished", active: "in progress", pending: "waiting" },
      reassure: "Your report will appear in this browser tab. We do not create an account.",
      stopWaiting: "Stop waiting",
      stopped: "Stopped waiting. If the AI request had started, it may still use Gemini quota.",
      errors: {
        fileType: "That file type is not supported.",
        fileTypeHint: "Upload a PDF, DOCX or TXT file.",
        fileBig: "File is over 5 MB.",
        fileBigHint: "Export a smaller PDF and try again.",
        noFile: "Choose a CV file first.",
        noFileHint: "PDF, DOCX or TXT, up to 5 MB.",
        jobShort: "The job description is too short to compare against.",
        jobShortHint: (min) => `Paste at least ${min} words from the posting.`,
        unreachable: "We could not reach the server.",
        unreachableHint: "Check your connection and try again.",
        reviewIncomplete: "The AI review ended before it finished. Your score and keyword analysis are complete.",
        reviewUnavailable: "The AI review could not be completed. Your score and keyword analysis are still available.",
        generic: "That did not work.",
      },
      reportTitle: "Your report",
    },
  },
  ar: {
    skip: "تخطَّ إلى التحليل",
    nav: { how: "كيف يعمل", scoring: "طريقة الحساب", limits: "الحدود", privacy: "الخصوصية", source: "الكود المصدري", cta: "حلّل سيرتي" },
    langLabel: "اللغة",
    hero: {
      eyebrow: "فحص مجاني بأسلوب ATS",
      headline: "اعرف لماذا تُستبعد سيرتك الذاتية قبل أن يقرأها إنسان.",
      lede: "ارفع سيرتك الذاتية والوظيفة التي تريدها. يقرأ CareerOS الاثنين، ويُبرز الأسطر التي تُفقدك المقابلات، ويعرض المهارات التي يطلبها الإعلان ولا تذكرها سيرتك.",
      cta: "حلّل سيرتي مجانًا",
      sample: "شاهد تقريرًا تجريبيًا",
      note: "بلا حساب · مجاني للتجربة · يبقى تقريرك في هذا التبويب",
    },
    tool: {
      sectionTitle: "حلّل سيرتك الذاتية",
      steps: { upload: "ارفع", compare: "قارن", improve: "حسّن" },
      stepsLabel: "خطوات التحليل",
      stepStates: { done: "مكتمل", active: "الخطوة الحالية", todo: "لم يبدأ" },
      facts: (roles, courses) => `${roles} نموذجًا وظيفيًا · ${courses} مصدر تعلّم`,
      factsNote: "وضوح بلا وعود زائفة.",
      cvLabel: "سيرتك الذاتية",
      cvHint: "PDF أو DOCX أو TXT",
      chooseFile: "أفلت سيرتك هنا، أو اختر ملفًا",
      fileHint: "PDF أو DOCX أو TXT، حتى 5 ميجابايت",
      replace: "استبدل",
      remove: "أزل",
      jobTitle: "المسمى الوظيفي",
      optional: "اختياري",
      jobTitlePlaceholder: "عالم بيانات حيوية",
      roleBenchmark: "النموذج الوظيفي",
      autoIfBlank: "يُحدَّد تلقائيًا إن تُرك فارغًا",
      detectRole: "استنتجه من وصف الوظيفة",
      jobDescription: "وصف الوظيفة",
      words: (count) => `${count} كلمة`,
      jobPlaceholder: "الصق المسؤوليات والمتطلبات من إعلان الوظيفة.",
      submitCardTitle: "احصل على تقريرك",
      submitCardBody:
        "درجة واحدة، والمهارات التي يطلبها الإعلان ولا تذكرها سيرتك، والأسطر التي تُفقدك المقابلات، وصياغة بديلة لكل منها.",
      analyse: "حلّل سيرتي",
      analysing: "جارٍ التحليل…",
      privacyLine: "نحن لا نخزّن سيرتك الذاتية. التحليل يجري على Google Gemini.",
      beforeUpload: "قبل أن ترفع",
      privacyPoints: [
        "تُقرأ سيرتك في الذاكرة لهذا الطلب ولا تُخزَّن.",
        "تحاول أنماط الإخفاء حذف أسطر الاسم والبريد والهاتف والروابط والعناوين التي يمكن التعرّف عليها قبل مراجعة الذكاء الاصطناعي.",
        "يُرسل الباقي إلى Google Gemini على الطبقة المجانية.",
        "لا ترفع ما لا ترتاح لإرساله إلى مزوّد ذكاء اصطناعي خارجي.",
      ],
      readPrivacy: "اقرأ تفاصيل الخصوصية",
      stageTitle: "جارٍ تحليل سيرتك",
      stages: {
        read: "قراءة سيرتك الذاتية",
        count: "حساب ما يراه ATS",
        review: "التحليل بالذكاء الاصطناعي",
        prepare: "إعداد تقريرك",
      },
      stageStates: { done: "انتهى", active: "جارٍ", pending: "في الانتظار" },
      reassure: "سيظهر تقريرك في هذا التبويب. نحن لا ننشئ حسابًا.",
      stopWaiting: "أوقف الانتظار",
      stopped: "أوقفت الانتظار. إذا بدأ طلب Gemini فقد يستهلك من حصته رغم إغلاق الاتصال.",
      errors: {
        fileType: "نوع هذا الملف غير مدعوم.",
        fileTypeHint: "ارفع ملف PDF أو DOCX أو TXT.",
        fileBig: "حجم الملف يتجاوز 5 ميجابايت.",
        fileBigHint: "صدّر ملف PDF أصغر وحاول مرة أخرى.",
        noFile: "اختر ملف سيرتك أولًا.",
        noFileHint: "PDF أو DOCX أو TXT، حتى 5 ميجابايت.",
        jobShort: "وصف الوظيفة أقصر من أن يُقارن به.",
        jobShortHint: (min) => `الصق ${min} كلمة على الأقل من الإعلان.`,
        unreachable: "لم نتمكن من الوصول إلى الخادم.",
        unreachableHint: "تحقق من اتصالك وحاول مرة أخرى.",
        reviewIncomplete: "انتهى اتصال التحليل قبل اكتماله. درجتك وتحليل المهارات جاهزان.",
        reviewUnavailable: "تعذّر إكمال مراجعة الذكاء الاصطناعي. ما زالت درجتك وتحليل المهارات متاحين.",
        generic: "لم ينجح ذلك.",
      },
      reportTitle: "تقريرك",
    },
  },
};
