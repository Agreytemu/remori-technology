import type { Locale } from "@/lib/locale-context";

const messages: Record<string, Record<Locale, string>> = {
  ACCOUNT_UNAVAILABLE: { sw: "Akaunti hii haipatikani kwa sasa.", en: "This account is unavailable right now." },
  ADMIN_REQUIRED: { sw: "Huna ruhusa ya kufungua sehemu hii.", en: "You do not have permission to open this section." },
  API_NOT_CONFIGURED: { sw: "Huduma haijaunganishwa bado. Jaribu tena baadaye.", en: "The service is not connected yet. Try again later." },
  AUTH_REQUIRED: { sw: "Ingia tena ili kuendelea.", en: "Sign in again to continue." },
  FORBIDDEN: { sw: "Huna ruhusa ya kufanya kitendo hiki.", en: "You do not have permission to do this." },
  INTERNAL_ERROR: { sw: "Ombi halijakamilika. Tafadhali jaribu tena.", en: "The request could not be completed. Please try again." },
  INVALID_CREDENTIALS: { sw: "Namba ya simu au nenosiri si sahihi.", en: "The phone number or password is incorrect." },
  INVALID_DOCUMENT: { sw: "Kagua taarifa za nyaraka kisha ujaribu tena.", en: "Check the document details and try again." },
  INVALID_PROJECT: { sw: "Kagua taarifa za mradi kisha ujaribu tena.", en: "Check the project details and try again." },
  INVALID_STATE: { sw: "Kitendo hiki hakiwezi kufanyika kwa sasa.", en: "This action cannot be completed right now." },
  NETWORK_ERROR: { sw: "Imeshindikana kuwasiliana na seva. Angalia intaneti ujaribu tena.", en: "Could not reach the server. Check your internet connection and try again." },
  NOT_FOUND: { sw: "Taarifa uliyotafuta haijapatikana.", en: "The information you requested was not found." },
  OTP_EXPIRED: { sw: "Msimbo umeisha muda wake. Tuma mwingine ujaribu tena.", en: "The code has expired. Request another and try again." },
  OTP_INVALID: { sw: "Msimbo si sahihi. Kagua ujaribu tena.", en: "The code is incorrect. Check it and try again." },
  OTP_RATE_LIMITED: { sw: "Umejaribu mara nyingi. Subiri kidogo kisha ujaribu tena.", en: "There have been too many attempts. Wait a little and try again." },
  PROVIDER_CONNECTION_FAILED: { sw: "Imeshindikana kuwasiliana na mtoa huduma. Jaribu tena.", en: "Could not reach the provider. Try again." },
  PROVIDER_NOT_FOUND: { sw: "Mtoa huduma huyu hapatikani.", en: "This provider is unavailable." },
  PROVIDER_UPDATE_FAILED: { sw: "Mtoa huduma hakuweza kusasishwa. Jaribu tena.", en: "The provider could not be updated. Try again." },
  REQUEST_FAILED: { sw: "Ombi halijakamilika. Tafadhali jaribu tena.", en: "The request could not be completed. Please try again." },
  STEP_UP_FAILED: { sw: "Nenosiri la uthibitisho si sahihi.", en: "The confirmation password is incorrect." },
  WHATSAPP_NOT_CONFIGURED: {
    sw: "WhatsApp haijawekwa kwenye backend. Kagua WHATSAPP_SERVICE_URL na WHATSAPP_SERVICE_TOKEN.",
    en: "WhatsApp is not configured in the backend. Check WHATSAPP_SERVICE_URL and WHATSAPP_SERVICE_TOKEN.",
  },
  SERVICE_UNAUTHORIZED: {
    sw: "Token ya backend na WhatsApp service hazilingani. Weka token ileile kwenye Render na Railway.",
    en: "The backend and WhatsApp service tokens do not match. Set the same token in Render and Railway.",
  },
  WHATSAPP_UNAVAILABLE: {
    sw: "Backend haiwezi kufikia WhatsApp service. Kwa backend ya Render, tumia public HTTPS Railway domain, siyo railway.internal.",
    en: "The backend cannot reach WhatsApp. For a Render backend, use the public HTTPS Railway domain, not railway.internal.",
  },
  VALIDATION_ERROR: { sw: "Kagua taarifa ulizoingiza.", en: "Check the information you entered." },
};

const swahiliMarkers =
  /\b(?:akaunti|bado|fedha|faili|hakuna|haija|haiku|hii|huna|ime|imethibitishwa|ingiza|ingia|jaribu|jaza|kagua|kikundi|kiasi|mamlaka|mara|mtoa|msimamizi|msimbo|muamala|nenosiri|namba|nyaraka|ombi|ongeza|picha|rasimu|ruhusa|sahihi|seva|simu|tafadhali|taarifa|thibitisha|tuma|weka)\b/i;

let currentLocale: Locale = "sw";

export function setApiErrorLocale(locale: Locale): void {
  currentLocale = locale;
}

export function apiErrorMessage(code: string, status: number, serverMessage?: string): string {
  if (currentLocale === "sw" && serverMessage && swahiliMarkers.test(serverMessage)) {
    return serverMessage;
  }
  const localized = messages[code]?.[currentLocale];
  if (localized) return localized;
  if (status === 401) return currentLocale === "sw" ? "Ingia tena ili kuendelea." : "Sign in again to continue.";
  if (status === 403) return currentLocale === "sw" ? "Huna ruhusa ya kufanya kitendo hiki." : "You do not have permission to do this.";
  if (status === 404) return currentLocale === "sw" ? "Taarifa uliyotafuta haijapatikana." : "The information you requested was not found.";
  if (status >= 500) return currentLocale === "sw" ? "Ombi halijakamilika. Tafadhali jaribu tena." : "The request could not be completed. Please try again.";
  return currentLocale === "sw" ? "Kagua taarifa ulizoingiza kisha ujaribu tena." : "Check the information you entered and try again.";
}

export function safeErrorMessage(error: unknown, fallback?: string): string {
  if (error instanceof Error && swahiliMarkers.test(error.message)) return error.message;
  if (fallback) return fallback;
  return currentLocale === "sw" ? "Ombi halijakamilika. Tafadhali jaribu tena." : "The request could not be completed. Please try again.";
}
