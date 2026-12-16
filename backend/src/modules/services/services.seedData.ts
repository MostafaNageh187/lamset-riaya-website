export interface SeedServiceItem {
  slug: string
  name: { ar: string; en: string }
  description: { ar: string; en: string }
  isActive: boolean
  order: number
}

export const INITIAL_SERVICES: readonly SeedServiceItem[] = [
  {
    slug: 'iv-cannula-fluids',
    name: {
      ar: 'تركيب كانيولا ومحاليل',
      en: 'IV Cannula & Fluids',
    },
    description: {
      ar: 'تركيب الكانيولا وإعطاء المحاليل وفق تعليمات الطبيب.',
      en: 'IV placement and fluids as directed by your doctor.',
    },
    isActive: true,
    order: 1,
  },
  {
    slug: 'blood-transfusion',
    name: {
      ar: 'تعليق الدم',
      en: 'Blood Transfusion',
    },
    description: {
      ar: 'رعاية ومتابعة تمريضية وفق تعليمات الطبيب.',
      en: 'Nursing care and monitoring as directed by your doctor.',
    },
    isActive: true,
    order: 2,
  },
  {
    slug: 'catheter-feeding-tube',
    name: {
      ar: 'قسطرة وأنبوبة معدة',
      en: 'Catheter & Feeding Tube',
    },
    description: {
      ar: 'تركيب ومتابعة القسطرة وأنبوبة التغذية المنزلية.',
      en: 'Placement and follow-up for catheters and feeding tubes.',
    },
    isActive: true,
    order: 3,
  },
  {
    slug: 'injections-wound-dressing',
    name: {
      ar: 'إعطاء الحقن وتغيير الجروح',
      en: 'Injections & Wound Dressing',
    },
    description: {
      ar: 'إعطاء الحقن والعناية بالجروح وتغيير الضمادات.',
      en: 'Injections, wound care, and dressing changes.',
    },
    isActive: true,
    order: 4,
  },
  {
    slug: 'home-lab-sample-collection',
    name: {
      ar: 'سحب عينات التحليل من المنزل',
      en: 'Home Lab Sample Collection',
    },
    description: {
      ar: 'سحب العينات بدقة وتعقيم في منزلك.',
      en: 'Accurate, sterile sample collection at your home.',
    },
    isActive: true,
    order: 5,
  },
]
