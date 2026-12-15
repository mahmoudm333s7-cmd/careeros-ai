import type { Locale } from "@/lib/i18n";

const ARABIC_ROLE_TITLES: Record<string, string> = {
  "frontend-developer": "مطور واجهات أمامية",
  "fullstack-developer": "مطور متكامل",
  "backend-developer": "مطور واجهات خلفية",
  "data-analyst": "محلل بيانات",
  "data-scientist": "عالم بيانات",
  "ml-engineer": "مهندس تعلم آلي",
  "bioinformatics-scientist": "عالم معلوماتية حيوية",
  "devops-engineer": "مهندس DevOps",
  "mobile-developer": "مطور تطبيقات جوال",
  "qa-engineer": "مهندس ضمان جودة",
  "cybersecurity-analyst": "محلل أمن سيبراني",
  "product-manager": "مدير منتج",
  "digital-marketer": "مسوق رقمي",
};

export function localizedRoleTitle(id: string, englishTitle: string, locale: Locale): string {
  if (locale === "en") return englishTitle;
  return `${englishTitle} — ${ARABIC_ROLE_TITLES[id] ?? englishTitle}`;
}
