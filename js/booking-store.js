export const BOOKING_INTENTS_KEY = 'bookingIntents';
export const BOOKED_SLOTS_KEY = 'yv:bookedSlots';
export const BOOKING_PHONE = '+919993824499';
export const WHATSAPP_NUMBER = '919993824499';

export function buildCallUrl() {
  return `tel:${BOOKING_PHONE}`;
}

export function buildWhatsAppUrl(serviceName) {
  const message = `Hi Yajurvedh, I'd like to book a call about ${String(serviceName || '').trim()}.`;
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

export function getBookedSlots(userEmail = '') {
  try {
    const raw = localStorage.getItem(BOOKED_SLOTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const norm = String(userEmail || '').trim().toLowerCase();
    if (!norm) return parsed;
    return parsed.filter((b) => String(b?.userEmail || '').trim().toLowerCase() === norm);
  } catch {
    return [];
  }
}

/**
 * Persists a booked course slot for the signed-in user (newest first).
 * Intentionally excludes phone numbers.
 */
export function addBookedSlot({ courseId = '', course = '', category = '', date = '', time = '', status = 'Confirmed', userEmail = '' }) {
  const entry = {
    id: `slot-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    courseId: String(courseId || '').trim(),
    course: String(course || '').trim(),
    category: String(category || '').trim(),
    date: String(date || '').trim(),
    time: String(time || '').trim(),
    status: status === 'Pending' ? 'Pending' : 'Confirmed',
    userEmail: String(userEmail || '').trim().toLowerCase(),
    createdAt: new Date().toISOString(),
  };
  if (!entry.course) return null;
  try {
    const raw = localStorage.getItem(BOOKED_SLOTS_KEY);
    const list = raw ? JSON.parse(raw) : [];
    const next = Array.isArray(list) ? list : [];
    next.unshift(entry);
    localStorage.setItem(BOOKED_SLOTS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return entry;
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
