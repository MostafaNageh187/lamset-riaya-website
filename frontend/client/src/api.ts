import { dictionary, type Language } from "./i18n/dictionary"

export interface ServiceItem {
  id: string | null
  slug: string
  name: { ar: string; en: string }
  description: { ar: string; en: string }
  order: number
}

export interface CreateBookingPayload {
  name: string
  phone: string
  serviceType: "service" | "other"
  serviceId?: string
  serviceSlug?: string
  notes?: string
  locale: Language
  website: string
}

const FALLBACK_SLUGS = [
  "iv-cannula-fluids",
  "blood-transfusion",
  "catheter-feeding-tube",
  "injections-wound-dressing",
  "home-lab-sample-collection",
] as const

export const FALLBACK_SERVICES: ServiceItem[] = FALLBACK_SLUGS.map((slug, index) => ({
  id: null,
  slug,
  name: {
    ar: dictionary.ar.serviceList[index][0],
    en: dictionary.en.serviceList[index][0],
  },
  description: {
    ar: dictionary.ar.serviceList[index][1],
    en: dictionary.en.serviceList[index][1],
  },
  order: index + 1,
}))

function getApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_URL?.trim()
  const base = configured && configured.length > 0 ? configured : "/api/v1"
  return base.replace(/\/+$/, "")
}

export async function fetchActiveServices(signal?: AbortSignal): Promise<ServiceItem[] | null> {
  try {
    const response = await fetch(`${getApiBaseUrl()}/services`, {
      method: "GET",
      headers: { Accept: "application/json" },
      signal,
    })

    if (!response.ok) {
      return null
    }

    const body = (await response.json()) as { data?: unknown }
    if (!Array.isArray(body.data) || body.data.length === 0) {
      return null
    }

    const valid = body.data.filter(
      (item): item is ServiceItem =>
        typeof item === "object" &&
        item !== null &&
        typeof (item as ServiceItem).id === "string" &&
        typeof (item as ServiceItem).slug === "string" &&
        typeof (item as ServiceItem).name?.ar === "string" &&
        typeof (item as ServiceItem).name?.en === "string" &&
        typeof (item as ServiceItem).description?.ar === "string" &&
        typeof (item as ServiceItem).description?.en === "string",
    )

    return valid.length > 0 ? valid : null
  } catch {
    return null
  }
}

export async function saveBookingRequest(payload: CreateBookingPayload): Promise<void> {
  try {
    await fetch(`${getApiBaseUrl()}/bookings`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true,
    })
  } catch {
    // WhatsApp flow remains the primary user handoff if the API is unreachable.
  }
}
