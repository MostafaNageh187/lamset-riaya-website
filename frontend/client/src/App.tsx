import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { FALLBACK_SERVICES, fetchActiveServices, saveBookingRequest, type ServiceItem } from './api'
import { siteConfig } from './config'
import { usePreferences } from './hooks/usePreferences'
import { dictionary } from './i18n/dictionary'

const whatsapp = siteConfig.whatsappUrl
const facebookUrl = siteConfig.facebookUrl
const tiktokUrl = siteConfig.tiktokUrl
const phone = siteConfig.phoneDisplay
const telephone = siteConfig.telephoneUrl
const directions = siteConfig.mapUrl

const copy: typeof dictionary = {
  ar: {
    brand: 'لمسة رعاية', brandSub: 'التمريض المنزلي', nav: ['الخدمات', 'لماذا نحن', 'العروض', 'تواصل معنا'],
    book: 'احجز عبر واتساب', call: 'اتصل الآن', area: 'الجيزة – القاهرة', local: 'تمريض منزلي في الجيزة والقاهرة',
    hero: 'تمريض منزلي', heroAccent: 'بأمان وراحة', lead: 'رعاية تمريضية محترفة في بيتك. معك ومع أحبائك، في كل وقت تحتاجنا فيه.',
    photo: 'ممرض يطمئن على مريض في منزله ويتحدث معه', photoLabel: 'رعاية أقرب إليك', photoSub: 'في راحة وأمان بيتك',
    trust: [['خدمة ٢٤ ساعة', 'متاحون في أي وقت'], ['أمان وخبرة', 'تمريض محترف تثق به'], ['أسرع في الوصول', 'داخل الجيزة والقاهرة']],
    serviceTag: 'رعاية في بيتك', services: 'خدماتنا التمريضية', serviceIntro: 'خدمات أساسية يقدمها فريق تمريض محترف، دون الحاجة لمغادرة المنزل.',
    serviceList: [['تركيب كانيولا ومحاليل', 'تركيب الكانيولا وإعطاء المحاليل وفق تعليمات الطبيب.'], ['تعليق الدم', 'رعاية ومتابعة تمريضية وفق تعليمات الطبيب.'], ['قسطرة وأنبوبة معدة', 'تركيب ومتابعة القسطرة وأنبوبة التغذية المنزلية.'], ['إعطاء الحقن وتغيير الجروح', 'إعطاء الحقن والعناية بالجروح وتغيير الضمادات.'], ['سحب عينات التحليل من المنزل', 'سحب العينات بدقة وتعقيم في منزلك.']],
    howTag: 'خطوات بسيطة', how: 'كيف تعمل الخدمة؟', steps: [['تواصل معنا', 'راسلنا على واتساب أو اتصل بنا.'], ['حدد الخدمة والعنوان', 'أخبرنا باحتياجاتك وموقعك.'], ['يصلك الممرض', 'ننسّق معك أقرب موعد متاح.']],
    offersTag: 'عروض لمسة رعاية', offers: 'رعاية أقرب، وتكلفة أقل', discounts: ['خصم ١٠٪ لمتابعي الصفحة', 'خصم لعملاء الصيدليات', 'خصم للعيادات والمراكز', 'خصم لحامل الكارت'], offerLink: 'اسألنا عن العروض',
    reviewTag: 'كلمات من القلب', reviews: 'آراء العائلات', sample: 'آراء توضيحية للعرض فقط', quotes: [['أم ياسين', 'الممرضة كانت هادية ومحترمة، وطمنتنا وشرحت لنا كل خطوة.'], ['أحمد م.', 'التواصل كان سهل، وقدرنا نرتب الزيارة من غير ما نخرج من البيت.'], ['أ. منى', 'رعاية لطيفة واهتمام بالتفاصيل. والدتي كانت مرتاحة جدًا.']],
    contactTag: 'نحن هنا لمساعدتك', contact: 'تواصل معنا واحجز زيارة', contactIntro: 'اتصل بنا أو راسلنا على واتساب لنرتب معك الزيارة المناسبة.', scan: 'امسح الرمز لبدء المحادثة', coverage: 'نطاق الخدمة', map: 'عرض المنطقة على الخريطة',
    form: 'طلب حجز', labels: ['الاسم', 'رقم الهاتف', 'نوع الخدمة', 'ملاحظات (اختياري)'], placeholders: ['الاسم الكامل', '01XXXXXXXXX', 'اختر نوع الخدمة', 'أضف ملاحظة قصيرة، دون معلومات طبية حساسة'], other: 'استفسار آخر',
    errors: ['اكتب اسمك من فضلك.', 'أدخل رقم هاتف صحيحًا.', 'اختر نوع الخدمة.'],
    ready: 'طلبك جاهز. أرسل الرسالة على واتساب حتى نتواصل معك قريبًا.', continue: 'فتح رسالة واتساب', formHint: 'سنجهز رسالتك لتراجعها وترسلها على واتساب.',
    footer: 'لمسة رعاية – لمسة فيها شفاء بإذن الله', rights: 'جميع الحقوق محفوظة.', menu: 'القائمة', theme: 'تفعيل الوضع الداكن', light: 'تفعيل الوضع الفاتح', skip: 'انتقل إلى المحتوى',
  },
  en: {
    brand: 'Lamset Riaya', brandSub: 'HOME NURSING', nav: ['Services', 'Why Us', 'Offers', 'Contact'],
    book: 'Book via WhatsApp', call: 'Call Now', area: 'Giza – Cairo', local: 'Home nursing in Giza and Cairo',
    hero: 'Home Nursing Care,', heroAccent: 'Safely and Comfortably', lead: 'Professional nursing in your own home. Here for you and your loved ones whenever you need us.',
    photo: 'A male nurse checking on and talking with a patient at home', photoLabel: 'Care closer to you', photoSub: 'In the comfort of home',
    trust: [['24/7 Service', 'Here when you need us'], ['Safety & Experience', 'Professional nurses you can trust'], ['Fast Arrival', 'Across Giza and Cairo']],
    serviceTag: 'Care at home', services: 'Our Nursing Services', serviceIntro: 'Essential services from professional nurses, without leaving home.',
    serviceList: [['IV Cannula & Fluids', 'IV placement and fluids as directed by your doctor.'], ['Blood Transfusion', 'Nursing care and monitoring as directed by your doctor.'], ['Catheter & Feeding Tube', 'Placement and follow-up for catheters and feeding tubes.'], ['Injections & Wound Dressing', 'Injections, wound care, and dressing changes.'], ['Home Lab Sample Collection', 'Accurate, sterile sample collection at your home.']],
    howTag: 'Three simple steps', how: 'How It Works', steps: [['Contact us', 'Message us on WhatsApp or give us a call.'], ['Choose a service and address', 'Tell us what you need and where you are.'], ['Your nurse arrives', 'We’ll arrange the earliest available visit with you.']],
    offersTag: 'Lamset Riaya offers', offers: 'Care closer to home, for less', discounts: ['10% off for page followers', 'Discount for pharmacy customers', 'Discount for clinics and centers', 'Discount for cardholders'], offerLink: 'Ask about offers',
    reviewTag: 'Words from the heart', reviews: 'What Families Say', sample: 'Illustrative testimonials for this preview', quotes: [['Yassin’s mother', 'The nurse was kind and calm. She reassured us and explained every step.'], ['Ahmed M.', 'It was easy to get in touch and arrange a visit without leaving home.'], ['Mona A.', 'Gentle care and attention to detail. My mother felt very comfortable.']],
    contactTag: 'We’re here to help', contact: 'Contact Us & Book a Visit', contactIntro: 'Call or message us on WhatsApp and we’ll help arrange a visit that works for you.', scan: 'Scan to start a chat', coverage: 'Service area', map: 'View area on the map',
    form: 'Request a visit', labels: ['Name', 'Phone', 'Service Type', 'Notes (optional)'], placeholders: ['Full name', '01XXXXXXXXX', 'Choose a service', 'A short note, without sensitive medical details'], other: 'Other enquiry',
    errors: ['Please enter your name.', 'Please enter a valid phone number.', 'Please choose a service.'],
    ready: 'Your request is ready. Send it on WhatsApp so we can get back to you soon.', continue: 'Open WhatsApp message', formHint: 'Review and send your prepared message in WhatsApp.',
    footer: 'Lamset Riaya — a caring touch, with God’s grace.', rights: 'All rights reserved.', menu: 'Menu', theme: 'Switch to dark mode', light: 'Switch to light mode', skip: 'Skip to content',
  },
}

const paths = {
  heart: <path d="M20.8 8.6c0 5-8.8 10-8.8 10s-8.8-5-8.8-10a4.5 4.5 0 0 1 8.8-1.3 4.5 4.5 0 0 1 8.8 1.3Z" />,
  whats: <><path d="M20.8 11.7a8.8 8.8 0 0 1-13 7.8L3 21l1.4-4.7a8.8 8.8 0 1 1 16.4-4.6Z" /><path d="M8.1 7.5c.5-.4 1.2.7 1.7 1.8.2.5-.6.9-.5 1.3.4 1.2 1.9 2.5 3.2 3 .4.2.8-.8 1.3-.7.9.2 2.4 1 2.3 1.5-.1 1-1 1.6-2.2 1.5-2.7-.4-6.2-3.4-6.8-6.1-.2-1 .1-1.8 1-2.3Z" /></>,
  phone: <path d="m6.6 3.5 3 4.2-2 2.1a13 13 0 0 0 6.6 6.6l2.1-2 4.2 3v2a1.6 1.6 0 0 1-1.8 1.6A17.8 17.8 0 0 1 3 5.3a1.6 1.6 0 0 1 1.6-1.8Z" />,
  pin: <><path d="M19 10c0 5-7 10-7 10S5 15 5 10a7 7 0 0 1 14 0Z" /><circle cx="12" cy="10" r="2.4" /></>,
  moon: <path d="M20.4 15A8.7 8.7 0 0 1 9 3.6 8.8 8.8 0 1 0 20.4 15Z" />,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M19 5l-1.5 1.5m-11 11L5 19" /></>,
  menu: <path d="M4 6h16M4 12h16M4 18h16" />,
  close: <path d="m5 5 14 14M19 5 5 19" />,
  clock: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>,
  shield: <><path d="M12 21s7-3.1 7-9V6l-7-3-7 3v6c0 5.9 7 9 7 9Z" /><path d="m9 12 2 2 4-4" /></>,
  bolt: <path d="m13.5 2.8-9 11h6.3l-.6 7.4 9.3-11.6h-6.3Z" />,
  tube: <><path d="M9 3h6m-5.2 0v13a2.2 2.2 0 0 0 4.4 0V3" /><path d="M9.8 11h4.4M17 6l2-2m-1 5h3" /></>,
  facebook: <path d="M14 8.5h2.5V5H14a3.5 3.5 0 0 0-3.5 3.5V11H8v3.5h2.5V21H14v-6.5h2.4l.6-3.5H14V8.8c0-.2.1-.3.3-.3Z" />,
  tiktok: <path d="M14 3v11.2a3.2 3.2 0 1 1-3.2-3.2M14 3c.3 2.6 2 4.3 5 4.5" />,
  iv: <><rect x="6" y="4" width="12" height="14" rx="3" /><path d="M12 2v2m-6 7h12m-6 7v4m0-15v2m-1-1h2" /></>,
  blood: <><path d="M12 3c3.4 4.7 6 7.8 6 11a6 6 0 1 1-12 0c0-3.2 2.6-6.3 6-11Z" /><path d="M9 15h6m-3-3v6" /></>,
  scope: <><path d="M4 4v5a4 4 0 0 0 8 0V4M3 4h3m4 0h3M8 13v3a4.5 4.5 0 0 0 9 0v-2" /><circle cx="17" cy="11.5" r="2.4" /></>,
  syringe: <path d="m16 3 5 5m-3.5-1.5-3 3M11 6l7 7m-2-2-6.5 6.5H6v-3.5L12.5 7.5M6 18l-3 3M9 11l2 2" />,
  arrow: <path d="M4 12h15m-6-6 6 6-6 6" />,
  check: <path d="m5 12 4 4L19 6" />,
  tag: <><path d="M4 4h8l8 8-8 8-8-8Z" /><circle cx="8.5" cy="8.5" r="1" /></>,
}

type IconName = keyof typeof paths
function Icon({ name, size = 22, className = '' }: { name: IconName; size?: number; className?: string }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`}>{paths[name]}</svg>
}

const wrap = 'mx-auto w-full max-w-[1280px] px-5 sm:px-9 lg:px-12'
const primary = 'inline-flex min-h-12 items-center justify-center gap-2.5 rounded-xl bg-book px-5 py-2.5 text-center text-base font-extrabold text-book-ink transition-colors hover:bg-book-hover'
const secondary = 'inline-flex min-h-12 items-center justify-center gap-2.5 rounded-xl border border-line bg-surface px-5 py-2.5 text-center text-base font-bold text-accent transition-colors hover:bg-mint'
const iconBox = 'grid shrink-0 place-items-center rounded-[14px] bg-mint text-accent'
const links = ['services', 'why-us', 'offers', 'contact']
const serviceIcons: IconName[] = ['iv', 'blood', 'scope', 'syringe', 'tube']
const serviceIconBySlug: Record<string, IconName> = {
  'iv-cannula-fluids': 'iv',
  'blood-transfusion': 'blood',
  'catheter-feeding-tube': 'scope',
  'injections-wound-dressing': 'syringe',
  'home-lab-sample-collection': 'tube',
}
const trustIcons: IconName[] = ['clock', 'shield', 'bolt']
const stepIcons: IconName[] = ['whats', 'pin', 'heart']

function Logo({ className, fallback = true, title, sub }: { className: string; fallback?: boolean; title: string; sub: string }) {
  const [failed, setFailed] = useState(false)
  if (!failed) return <img src="/lamset-logo.jpeg" alt={`${title} – ${sub}`} onError={() => setFailed(true)} className={`w-auto rounded-xl bg-white object-contain p-0.5 ${className}`} />
  if (!fallback) return null
  return <span className="inline-flex items-center gap-2 rounded-xl bg-white p-1.5 pe-3 text-primary">
    <img src="/lamset-mark.svg" alt="" className="size-9" /><span className="text-base font-black">{title}</span>
  </span>
}

function Brand({ title, sub }: { title: string; sub: string }) {
  return <a href="#top" aria-label={title} className="inline-flex min-h-12 shrink-0 items-center rounded-xl">
    <Logo title={title} sub={sub} className="h-12 sm:h-14" />
  </a>
}

function Chat({ children, href = whatsapp, className = primary }: { children: ReactNode; href?: string; className?: string }) {
  return <a href={href} target="_blank" rel="noopener noreferrer" className={className}>{children}</a>
}

function Heading({ tag, title, description }: { tag: string; title: string; description?: string }) {
  return <div className="mx-auto mb-8 max-w-2xl text-center sm:mb-10">
    <p className="mb-2 inline-flex items-center gap-2 text-sm font-extrabold text-accent"><span className="h-px w-5 bg-gold" />{tag}<span className="h-px w-5 bg-gold" /></p>
    <h2 className="text-[30px] leading-tight font-black sm:text-[40px]">{title}</h2>
    {description && <p className="mt-3 text-base leading-relaxed text-muted sm:text-lg">{description}</p>}
  </div>
}

function MapArt() {
  return <svg aria-hidden="true" viewBox="0 0 480 130" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full text-line">
    <g fill="none" stroke="currentColor" strokeWidth="1.4">
      <path d="M0 22 88 33 152 78 212 84 279 112 480 103M0 76l77-13 63 21 35 46M22 0l18 38-6 92M93 0l-5 33-11 30 17 67M148 0l-8 43 12 35-12 52M207 0l-20 55 25 29 20 46M0 109l94-10 72 7 107-17 52-38 155-3M305 0l25 42 46 14 29 74M399 0l-15 28 18 22 37 32 41 3M358 0l-5 33 14 42 30 11 83-8M459 0l-8 45 13 32-11 53M0 47l93-2 47-2 47 12 55-7 66-11 76-9 96-1" />
    </g>
    <path d="M245-12c-1 26-22 42-12 65 7 16 35 17 44 40 7 16 1 33 1 49" fill="none" stroke="var(--color-accent)" opacity=".25" strokeWidth="16" />
    <path d="M0 59 112 55l77 18 58-7 57-8 176 3M117 0l4 47 37 38 29 45M430 0l-30 43-17 37-35 50" fill="none" stroke="var(--color-surface)" strokeWidth="4" />
  </svg>
}

export default function App() {
  const { lang, setLang, dark, setDark } = usePreferences()
  const [menu, setMenu] = useState(false)
  const [photoFailed, setPhotoFailed] = useState(false)
  const [qrFailed, setQrFailed] = useState(false)
  const [fields, setFields] = useState(['', '', '', ''])
  const [honeypot, setHoneypot] = useState('')
  const [services, setServices] = useState<ServiceItem[]>(FALLBACK_SERVICES)
  const [attempted, setAttempted] = useState(false)
  const [prepared, setPrepared] = useState('')
  const result = useRef<HTMLDivElement>(null)
  const menuButton = useRef<HTMLButtonElement>(null)
  const t = copy[lang]
  const ar = lang === 'ar'
  const phoneValue = fields[1].replace(/[٠-٩۰-۹]/g, (char) => String(char.charCodeAt(0) & 15)).replace(/[\s()-]/g, '')
  const selectedService = services.find((service) => service.slug === fields[2])
  const selectedLabel = fields[2] === 'other' ? t.other : selectedService?.name[lang] ?? ''
  const invalid = [!fields[0].trim(), !/^(?:\+?20|0)1[0125]\d{8}$/.test(phoneValue), !selectedLabel]

  useEffect(() => {
    const controller = new AbortController()
    void fetchActiveServices(controller.signal).then((loaded) => {
      if (loaded) setServices(loaded)
    })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = ar ? 'rtl' : 'ltr'
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    document.title = `${t.brand} | ${t.local}`
    try {
      localStorage.setItem('lamset-language', lang)
      localStorage.setItem('lamset-dark', String(dark))
    } catch { /* preferences remain available for this session */ }
  }, [lang, ar, dark, t])

  useEffect(() => {
    if (prepared) result.current?.focus()
  }, [prepared])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setAttempted(true)
    const first = invalid.indexOf(true)
    if (first !== -1) {
      document.getElementById(`field-${first}`)?.focus()
      return
    }
    const trimmedName = fields[0].trim()
    const trimmedNotes = fields[3].trim()
    const message = [t.form, `${t.labels[0]}: ${trimmedName}`, `${t.labels[1]}: ${phoneValue}`, `${t.labels[2]}: ${selectedLabel}`, trimmedNotes ? `${ar ? 'ملاحظات' : 'Notes'}: ${trimmedNotes}` : ''].filter(Boolean).join('\n')
    const whatsappHref = `${whatsapp}?text=${encodeURIComponent(message)}`

    window.open(whatsappHref, '_blank', 'noopener,noreferrer')
    setPrepared(whatsappHref)

    void saveBookingRequest({
      name: trimmedName,
      phone: phoneValue,
      serviceType: fields[2] === 'other' ? 'other' : 'service',
      ...(selectedService?.id ? { serviceId: selectedService.id } : selectedService ? { serviceSlug: selectedService.slug } : {}),
      ...(trimmedNotes ? { notes: trimmedNotes } : {}),
      locale: lang,
      website: honeypot,
    })
  }

  function changeField(index: number, value: string) {
    setFields((current) => current.map((item, i) => index === i ? value : item))
    setPrepared('')
  }

  return <div id="top" className="min-h-screen bg-page text-ink">
    <a href="#main" className="fixed start-4 top-2 z-50 -translate-y-24 rounded-xl bg-surface p-3 font-bold focus:translate-y-0">{t.skip}</a>
    <header className="sticky top-0 z-30 border-b border-line bg-surface" onKeyDown={(event) => {
      if (event.key === 'Escape' && menu) { setMenu(false); menuButton.current?.focus() }
    }}>
      <div className={`${wrap} flex min-h-[76px] items-center justify-between gap-2 max-sm:px-3 sm:gap-6 lg:min-h-[84px]`}>
        <Brand title={t.brand} sub={t.brandSub} />
        <nav aria-label={t.menu} className="hidden items-center gap-4 lg:flex xl:gap-8">
          {t.nav.map((label, i) => <a key={links[i]} href={`#${links[i]}`} className="inline-flex min-h-12 items-center whitespace-nowrap rounded-md text-sm font-bold text-muted transition-colors hover:text-accent xl:text-base">{label}</a>)}
        </nav>
        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <div dir="ltr" className="flex items-center gap-0 rounded-xl border border-line bg-page p-0.5 sm:gap-0.5" aria-label="Language / اللغة" role="group">
            {(['ar', 'en'] as const).map((code) => <button key={code} type="button" lang={code} aria-label={code === 'ar' ? 'العربية' : 'English'} aria-pressed={lang === code} onClick={() => { setLang(code); setPrepared('') }} className={`grid h-12 min-w-12 cursor-pointer place-items-center rounded-lg font-[Inter] text-sm font-extrabold ${lang === code ? 'bg-mint text-accent' : 'text-muted hover:text-accent'}`}>{code.toUpperCase()}</button>)}
          </div>
          <button type="button" aria-label={dark ? t.light : t.theme} aria-pressed={dark} onClick={() => setDark(!dark)} className="grid size-12 cursor-pointer place-items-center rounded-xl text-muted hover:bg-mint hover:text-accent"><Icon name={dark ? 'sun' : 'moon'} size={21} /></button>
          <Chat className={`${primary} hidden lg:inline-flex`}><Icon name="whats" size={20} />{t.book}</Chat>
          <button ref={menuButton} type="button" aria-label={t.menu} aria-expanded={menu} aria-controls="mobile-nav" onClick={() => setMenu(!menu)} className="grid size-12 cursor-pointer place-items-center rounded-xl text-accent hover:bg-mint lg:hidden"><Icon name={menu ? 'close' : 'menu'} /></button>
        </div>
      </div>
      <nav id="mobile-nav" aria-label={t.menu} hidden={!menu} className="border-t border-line lg:hidden">
        <div className={`${wrap} grid gap-1 py-3`}>
          {t.nav.map((label, i) => <a key={links[i]} href={`#${links[i]}`} onClick={() => setMenu(false)} className="flex min-h-12 items-center rounded-xl px-3 font-bold hover:bg-mint">{label}</a>)}
          <Chat><Icon name="whats" />{t.book}</Chat>
        </div>
      </nav>
    </header>

    <main id="main">
      <section aria-label={t.brand} className="relative isolate border-b border-line bg-hero">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
          <div className="absolute -end-28 -top-40 size-[420px] rounded-full border border-line/80" />
          <div className="absolute -end-40 -top-52 size-[530px] rounded-full border border-line/60" />
        </div>
        <div className={`${wrap} grid items-center gap-9 pt-10 pb-7 sm:pt-13 lg:grid-cols-[1fr_1.04fr] lg:gap-14 lg:pt-[58px] lg:pb-10`}>
          <div>
            <div className="mb-5"><Logo fallback={false} title={t.brand} sub={t.brandSub} className="h-28 sm:h-36" /></div>
            <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-line bg-surface/85 px-3.5 py-1.5 text-sm font-bold text-accent"><Icon name="pin" size={17} />{t.local}</p>
            <h1 className="mb-3 text-lg font-extrabold text-accent sm:text-xl">{t.brand}</h1>
            <p className={`font-black ${ar ? 'text-[clamp(2.7rem,5.5vw,5rem)] leading-[1.22]' : 'text-[clamp(2.35rem,4.15vw,4rem)] leading-[1.09] tracking-[-.055em]'}`}><span className="block">{t.hero}</span><span className="block text-accent">{t.heroAccent}</span></p>
            <p className="mt-4 max-w-[440px] text-base leading-[1.95] text-muted sm:mt-5 sm:text-lg">{t.lead}</p>
            <div className="mt-6 flex flex-wrap gap-3 sm:mt-7">
              <Chat className={`${primary} min-h-[54px] grow max-sm:px-3 sm:grow-0 sm:px-6`}><Icon name="whats" />{t.book}</Chat>
              <a href={telephone} className={`${secondary} min-h-[54px] grow max-sm:px-3 sm:grow-0`}><Icon name="phone" size={19} />{t.call}</a>
            </div>
          </div>
          <figure className="relative">
            <div className="relative aspect-[1.22] overflow-hidden rounded-[26px] bg-mint shadow-[0_12px_36px_var(--color-shadow)] sm:rounded-[32px] lg:aspect-[1.32]">
              {!photoFailed ? <img src="/home-nursing.webp" alt={t.photo} width="1280" height="1024" fetchPriority="high" onError={() => setPhotoFailed(true)} className="h-full w-full object-cover object-center" /> : <div className="grid h-full place-content-center justify-items-center gap-3 px-6 text-center font-bold text-accent"><Icon name="heart" size={64} />{t.photo}</div>}
            </div>
            <figcaption className="absolute end-3 bottom-3 flex items-center gap-2.5 rounded-[17px] border border-line bg-surface p-2.5 pe-4 shadow-[0_8px_24px_var(--color-shadow)] sm:end-4 sm:bottom-4 sm:p-3 sm:pe-5">
              <span className={`${iconBox} size-10 sm:size-11`}><Icon name="heart" size={21} /></span>
              <span><strong className="block text-sm font-black sm:text-base">{t.photoLabel}</strong><span className="block text-sm text-muted">{t.photoSub}</span></span>
            </figcaption>
          </figure>
        </div>
        <div id="why-us" className={`${wrap} scroll-mt-24 pb-7 sm:pb-9`}>
          <div aria-label={t.nav[1]} className="grid gap-2 rounded-[22px] border border-line bg-surface px-3 py-3 shadow-[0_6px_22px_var(--color-shadow)] sm:grid-cols-3 sm:gap-0 sm:px-2 sm:py-3">
            {t.trust.map(([title, text], i) => <div key={title} className="flex items-center gap-3 p-2 sm:justify-center sm:px-3 sm:not-first:border-s sm:not-first:border-line lg:gap-4">
              <span className={`${iconBox} size-12`}><Icon name={trustIcons[i]} /></span>
              <div><p className="text-base leading-snug font-black">{title}</p><p className="mt-1 text-sm leading-snug text-muted">{text}</p></div>
            </div>)}
          </div>
        </div>
      </section>

      <section id="services" className={`${wrap} scroll-mt-20 py-12 sm:py-[62px]`}>
        <Heading tag={t.serviceTag} title={t.services} description={t.serviceIntro} />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
          {services.map((service, i) => <article key={service.slug} className={`${i === 4 && services.length === 5 ? "sm:last:col-span-2 lg:col-span-2 lg:h-full" : "sm:last:col-span-2 lg:last:col-span-1 lg:col-span-2 lg:[&:nth-child(4)]:col-start-2"} rounded-[22px] border border-line bg-surface p-5 shadow-[0_4px_16px_var(--color-shadow)] sm:p-6`}>
            <div className={`${iconBox} mb-4 size-[54px]`}><Icon name={serviceIconBySlug[service.slug] ?? serviceIcons[i % serviceIcons.length]} size={25} /></div>
            <h3 className="text-lg leading-snug font-black">{service.name[lang]}</h3><p className="mt-2 text-base leading-relaxed text-muted">{service.description[lang]}</p>
          </article>)}
        </div>
      </section>

      <section className="border-y border-line bg-hero py-12 sm:py-16">
        <div className={wrap}>
          <Heading tag={t.howTag} title={t.how} />
          <ol className="grid gap-4 sm:grid-cols-3 sm:gap-8 lg:gap-12">
            {t.steps.map(([title, text], i) => <li key={title} className="relative rounded-[22px] border border-line bg-surface p-5 sm:p-6">
              <div className="mb-4 flex items-center justify-between"><span className={`${iconBox} size-12`}><Icon name={stepIcons[i]} /></span><span className="text-lg font-black text-accent" aria-hidden="true">{ar ? ['٠١', '٠٢', '٠٣'][i] : `0${i + 1}`}</span></div>
              <h3 className="text-lg leading-snug font-black">{title}</h3><p className="mt-2 text-base leading-relaxed text-muted">{text}</p>
              {i < 2 && <Icon name="arrow" size={17} className="absolute -end-[26px] top-1/2 hidden -translate-y-1/2 text-accent sm:block lg:-end-[33px] rtl:rotate-180" />}
            </li>)}
          </ol>
        </div>
      </section>

      <section id="offers" className={`${wrap} scroll-mt-20 pt-12 sm:pt-16`}>
        <div className="grid gap-6 rounded-[25px] border border-line bg-mint p-6 sm:p-9 md:grid-cols-[1fr_1fr] md:items-center lg:gap-12 lg:p-11">
          <div><p className="mb-3 inline-flex items-center gap-2 text-sm font-extrabold text-accent"><Icon name="tag" size={19} />{t.offersTag}</p><h2 className="text-[30px] leading-tight font-black sm:text-[38px]">{t.offers}</h2>
            <Chat href={`${whatsapp}?text=${encodeURIComponent(t.offerLink)}`} className={`${secondary} mt-5`}><Icon name="whats" size={20} />{t.offerLink}</Chat>
          </div>
          <ul className="grid gap-2.5 sm:grid-cols-2">{t.discounts.map((discount) => <li key={discount} className="flex items-center gap-2.5 rounded-xl border border-line bg-surface p-3.5 text-base font-bold"><Icon name="check" size={18} className="text-accent" />{discount}</li>)}</ul>
        </div>
      </section>

      <section className={`${wrap} py-12 sm:py-16`}>
        <Heading tag={t.reviewTag} title={t.reviews} description={t.sample} />
        <div className="grid gap-4 md:grid-cols-3">
          {t.quotes.map(([name, quote]) => <figure key={name} className="flex flex-col rounded-[22px] border border-line bg-surface p-6 shadow-[0_4px_16px_var(--color-shadow)]">
            <span aria-hidden="true" className="mb-2 h-8 font-serif text-5xl leading-none text-accent">“</span>
            <blockquote className="grow text-base leading-relaxed text-muted">{quote}</blockquote>
            <figcaption className="mt-4 flex items-center gap-2.5 font-bold"><span className={`${iconBox} size-9`}><Icon name="heart" size={17} /></span>{name}</figcaption>
          </figure>)}
        </div>
      </section>

      <section id="contact" className="scroll-mt-20 border-t border-line bg-hero py-12 sm:py-16">
        <div className={wrap}>
          <Heading tag={t.contactTag} title={t.contact} description={t.contactIntro} />
          <div className="grid items-start gap-5 lg:grid-cols-[1fr_1fr]">
            <div className="grid gap-4">
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-[22px] border border-line bg-surface p-5 sm:p-6">
                <div className="min-w-0">
                  <span className={`${iconBox} mb-2 size-12`}><Icon name="whats" /></span>
                  <Chat className="inline-flex min-h-12 items-center rounded-lg text-xl font-black text-accent hover:underline"><bdi>{phone}</bdi></Chat>
                  <p className="text-base text-muted">{t.scan}</p>
                </div>
                <Chat className="grid min-h-[90px] min-w-[90px] place-content-center rounded-xl border border-line bg-white p-1 text-primary">
                  {qrFailed ? <span className="sr-only">{t.book}</span> : <img src="/whatsapp-qr.png" alt={t.book} width="90" height="90" loading="lazy" onError={() => setQrFailed(true)} />}
                  {qrFailed && <Icon name="whats" size={36} />}
                </Chat>
              </div>
              <a href={directions} target="_blank" rel="noopener noreferrer" aria-label={t.map} className="relative isolate block min-h-[165px] overflow-hidden rounded-[22px] border border-line bg-mint p-5 sm:p-6">
                <MapArt /><span className="relative inline-flex items-center gap-3 rounded-xl border border-line bg-surface p-3 shadow-[0_4px_16px_var(--color-shadow)]"><Icon name="pin" className="text-accent" /><span><span className="block text-sm text-muted">{t.coverage}</span><strong className="block">{t.area}</strong></span></span>
              </a>
            </div>
            <form noValidate onSubmit={submit} className="relative rounded-[22px] border border-line bg-surface p-5 sm:p-7">
              <div aria-hidden="true" className="pointer-events-none absolute -left-[9999px] size-px overflow-hidden opacity-0">
                <label htmlFor="booking-website">Website</label>
                <input id="booking-website" name="website" type="text" tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
              </div>
              <h3 className="mb-4 text-2xl font-black">{t.form}</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                {t.labels.map((label, i) => {
                  const error = attempted && i < 3 && invalid[i]
                  const input = { id: `field-${i}`, name: `field-${i}`, value: fields[i], required: i < 3, 'aria-invalid': error || undefined, 'aria-describedby': error ? `error-${i}` : undefined, className: `min-h-12 w-full rounded-xl border ${error ? 'border-error' : 'border-line-strong'} bg-page px-3 py-2.5 text-base text-ink placeholder:text-muted` }
                  return <div key={i} className={i > 1 ? 'sm:col-span-2' : ''}>
                    <label htmlFor={input.id} className="mb-1.5 block text-sm font-extrabold">{label}</label>
                    {i === 2 ? <select {...input} onChange={(e) => changeField(i, e.target.value)}><option value="" disabled>{t.placeholders[i]}</option>{services.map((service) => <option key={service.slug} value={service.slug}>{service.name[lang]}</option>)}<option value="other">{t.other}</option></select>
                      : i === 3 ? <textarea {...input} rows={3} maxLength={500} placeholder={t.placeholders[i]} onChange={(e) => changeField(i, e.target.value)} className={`${input.className} resize-y`} />
                        : <input {...input} type={i === 1 ? 'tel' : 'text'} autoComplete={i === 1 ? 'tel' : 'name'} dir={i === 1 ? 'ltr' : undefined} maxLength={i === 1 ? 24 : 100} placeholder={t.placeholders[i]} onChange={(e) => changeField(i, e.target.value)} />}
                    {error && <p id={`error-${i}`} className="mt-1 text-sm font-bold text-error">{t.errors[i]}</p>}
                  </div>
                })}
              </div>
              <button type="submit" className={`${primary} mt-5 w-full cursor-pointer`}><Icon name="whats" />{t.book}</button>
              {prepared ? <div role="status" tabIndex={-1} ref={result} className="mt-4 rounded-xl bg-mint p-3 text-base text-accent outline-accent focus:outline-2"><p>{t.ready}</p><Chat href={prepared} className={`${secondary} mt-2`}><Icon name="whats" size={19} />{t.continue}</Chat></div> : <p className="mt-2 text-sm leading-relaxed text-muted">{t.formHint}</p>}
            </form>
          </div>
        </div>
      </section>
    </main>

    <footer className="border-t border-line bg-surface pb-17 sm:pb-8">
      <div className={`${wrap} flex flex-wrap items-center justify-between gap-5 py-7`}>
        <div><Brand title={t.brand} sub={t.brandSub} /><p className="mt-3 text-base text-muted">{t.footer}</p></div>
        <div className="flex items-center gap-2.5">
          <a href={telephone} className={secondary}><Icon name="phone" size={18} /><bdi>{phone}</bdi></a>
          <Chat className={secondary}><Icon name="whats" /><span className="sr-only">{t.book}</span></Chat>
          {([['facebook', facebookUrl, 'Facebook'], ['tiktok', tiktokUrl, 'TikTok']] as const).map(([icon, url, label]) => <a key={label} href={url} target="_blank" rel="noopener noreferrer" aria-label={label} className="grid size-12 place-items-center rounded-xl border border-line bg-surface text-accent transition-colors hover:border-gold hover:bg-mint hover:text-gold"><Icon name={icon} size={22} /></a>)}
        </div>
        <p className="w-full border-t border-line pt-5 text-sm text-muted">© {new Date().getFullYear()} {t.brand}. {t.rights}</p>
      </div>
    </footer>
    <Chat className="fixed end-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-20 grid size-14 place-items-center rounded-full bg-book text-book-ink shadow-[0_6px_24px_var(--color-shadow)] ring-2 ring-surface transition-colors hover:bg-book-hover sm:end-6 sm:size-[60px]"><Icon name="whats" size={29} /><span className="sr-only">{t.book}</span></Chat>
  </div>
}
