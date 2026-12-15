import type { Locale } from "@/lib/i18n";
import LanguageToggle from "@/components/LanguageToggle";

export default function PrivacyPolicy({ locale }: { locale: Locale }) {
  const isAr = locale === "ar";
  const sections = isAr ? [
    ["ما الذي يعالجه CareerOS؟", "عند استخدام التحليل، يرسل المتصفح ملف السيرة ووصف الوظيفة إلى خادم الموقع لاستخراج النص وحساب الدرجة. لا يُكتب الملف أو التقرير عمدًا في قاعدة بيانات أو مخزن ملفات. ويظهر التقرير في تبويبك؛ أغلقه أو أعد تحميل الصفحة لإزالته من الواجهة."],
    ["ما الذي يُرسل إلى Google Gemini؟", "لا يُرسل نص السيرة إلى Gemini إلا بعد موافقتك الصريحة ومحاولة إخفاء الاسم والبريد والهاتف وروابط الملفات الشخصية والعناوين. وصف الوظيفة يُرسل كما أدخلته ولا يُخفى. الإخفاء آلي وغير كامل؛ وقد تكشف جهة عمل أو جامعة أو مشروع فريد هويتك. لا يُفعّل الموقع المراجعة عبر حصة Gemini المجانية: تتطلب المراجعة مشروع API مدفوعًا ومؤكدًا من مالك الموقع."],
    ["احتفاظ المزوّدين بالبيانات", "لا يحتفظ CareerOS عمدًا بملفاتك أو تقاريرك بعد معالجة الطلب. قد يحتفظ مزود الاستضافة ببيانات تقنية مؤقتة عن الطلبات والأمان والأخطاء وفق شروطه. وبحسب شروط Gemini للخدمة المدفوعة، قد تسجل Google الطلبات والردود مدة محدودة لأغراض السلامة والالتزامات القانونية، ولا تستخدمها لتحسين منتجاتها. لا نستطيع تحديد مدة موحدة لسجلات كل مزوّد."],
    ["السجلات والتحليلات", "لا يكتب التطبيق نص السيرة أو وصف الوظيفة في سجلاته. عند خطأ غير متوقع في مراجعة الذكاء الاصطناعي، يسجل رسالة تقنية فقط. تسجل Vercel بيانات تشغيلية عن استدعاءات الوظائف؛ ومدة إتاحة سجلات التشغيل تختلف حسب الخطة: ساعة في Hobby، ويوم في Pro، وثلاثة أيام في Enterprise، وقد تصل إلى 30 يومًا مع Observability Plus. تسجل Google أيضًا الطلبات والردود مدة محدودة لأغراض السلامة وفق شروطها، دون تحديد عدد أيام في الشروط. لا نستخدم تحليلات أو بكسلات إعلانية."],
    ["الملفات والأمان", "الملفات المدعومة PDF النصي وDOCX وTXT وMarkdown حتى 4 ميجابايت. تُفحص ترويسة الملف وبنية DOCX ويُحد حجم فك ضغطه، ويُرفض PDF الذي لا يحتوي نصًا قابلًا للاستخراج. لا يتضمن الموقع فحصًا مضادًا للفيروسات. لا ترفع ملفات مشبوهة أو لا تملك حق مشاركتها."],
    ["اختيارك وحقوقك", "موافقتك على إرسال البيانات إلى Gemini اختيارية ويمكنك استخدام الدرجة المحلية دون المراجعة المكتوبة إذا كانت متاحة. لا يوجد حساب أو سجل محفوظ للتقارير. للاستفسارات أو طلبات الخصوصية، تواصل مع مالك الموقع عبر معلومات الاتصال المنشورة في ملف GitHub للمشروع."],
  ] : [
    ["What CareerOS processes", "When you run an analysis, your browser sends the CV file and job description to the site server to extract text and calculate a score. CareerOS does not intentionally write files or reports to a database or file store. The report appears in your browser tab; close or reload it to remove it from the interface."],
    ["What is sent to Google Gemini", "Your CV text is sent to Gemini only after your explicit consent and after best-effort redaction of name, email, phone, profile links, and addresses. The job description is sent as entered and is not redacted. Redaction is automated and incomplete; a distinctive employer, university, or project may still identify you. The site does not enable Gemini's unpaid quota for CV review: the review requires a paid API project confirmed by the site owner."],
    ["Provider retention", "CareerOS does not intentionally retain your files or reports after processing. The hosting provider may temporarily process technical request, security, and error metadata under its own terms. Under Google's paid Gemini terms, Google may log prompts and responses for a limited period for safety and legal purposes, and does not use them to improve its products. We cannot state one retention period for every provider log."],
    ["Logs and analytics", "The app does not write CV or job-description text to its logs. For an unexpected AI review failure, it logs only a technical error message. Vercel records function invocation logs; runtime-log retention depends on the plan: one hour on Hobby, one day on Pro, three days on Enterprise, or up to 30 days with Observability Plus. Google also logs prompts and responses for a limited period for safety purposes under its terms, which do not state a specific number of days. The app does not use analytics tools or advertising pixels."],
    ["Files and security", "Supported files are text-based PDF, DOCX, TXT, and Markdown up to 4 MB. File signatures and DOCX archive structure are checked, and DOCX expansion is bounded; PDFs without extractable text are refused. The site does not run antivirus scanning. Do not upload suspicious files or files you lack the right to share."],
    ["Your choices and requests", "Consent to sending data to Gemini is optional; you can use the local score without the written review when it is available. There is no account or saved report history. For privacy questions or requests, contact the site owner using the contact details on the project's GitHub profile."],
  ];
  return <main className="wrap policy-page" dir={isAr ? "rtl" : "ltr"}>
    <div className="policy-nav"><a href={isAr ? "/ar" : "/"}>{isAr ? "العودة إلى CareerOS" : "Back to CareerOS"}</a><LanguageToggle locale={locale} /></div>
    <h1>{isAr ? "سياسة الخصوصية" : "Privacy policy"}</h1>
    <p className="muted">{isAr ? "آخر تحديث: 15 ديسمبر 2026" : "Last updated: December 15, 2026"}</p>
    <p>{isAr ? "تشرح هذه الصفحة البيانات التي يعالجها CareerOS ومتى يشاركها مع Google Gemini." : "This page explains what data CareerOS processes and when it shares data with Google Gemini."}</p>
    {sections.map(([heading, body]) => <section key={heading}><h2>{heading}</h2><p>{body}</p></section>)}
    <p className="small muted">{isAr ? "شروط Google Gemini API:" : "Google Gemini API terms:"} <a href="https://ai.google.dev/gemini-api/terms" target="_blank" rel="noreferrer noopener">ai.google.dev/gemini-api/terms</a></p>
    <p className="small muted">{isAr ? "مدة سجلات Vercel:" : "Vercel log retention:"} <a href="https://vercel.com/docs/logs/runtime" target="_blank" rel="noreferrer noopener">vercel.com/docs/logs/runtime</a></p>
  </main>;
}
