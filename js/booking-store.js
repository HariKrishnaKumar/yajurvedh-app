export const BOOKING_INTENTS_KEY = 'bookingIntents';
export const BOOKING_PHONE = '+919993824499';
export const WHATSAPP_NUMBER = '919993824499';

export function buildCallUrl() {
  return `tel:${BOOKING_PHONE}`;
}

export function buildWhatsAppUrl(serviceName) {
  const message = `Hi Yajurvedh, I'd like to book a call about ${String(serviceName || '').trim()}.`;
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

export function getBookingIntents() {
  try {
    const raw = localStorage.getItem(BOOKING_INTENTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Records a booking intent with only service name and ISO timestamp.
 * Does NOT store phone numbers or any personal data.
 */
export function recordBookingIntent(serviceName) {
  const entry = {
    service: String(serviceName || '').trim(),
    timestamp: new Date().toISOString(),
  };
  if (!entry.service) return null;
  try {
    const list = getBookingIntents();
    list.unshift(entry);
    localStorage.setItem(BOOKING_INTENTS_KEY, JSON.stringify(list));
  } catch {
    // ignore storage errors
  }
  return entry;
}
