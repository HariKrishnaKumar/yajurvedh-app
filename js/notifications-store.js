const NOTIF_KEY = 'yv:notifications';

const SEED_NOTIFICATIONS = [
  {
    id: 'notif-programs',
    title: '8 Programs Offered live',
    body: 'Boot Camp, Business Analytics, AI & Digital Literacy ready to explore.',
    time: '2h ago',
    read: false,
  },
  {
    id: 'notif-yaju',
    title: 'Yaju AI Enterprise Series',
    body: 'Discover Yaju \u2013 San through Yaju \u2013 Kiev on the Services page.',
    time: '1d ago',
    read: false,
  },
  {
    id: 'notif-install',
    title: 'Offline access available',
    body: 'Install Yajurvedh from Profile to launch faster and browse offline.',
    time: '3d ago',
    read: true,
  },
];

const listeners = new Set();

function save(list) {
  try {
    localStorage.setItem(NOTIF_KEY, JSON.stringify(list));
  } catch {
    // ignore storage errors
  }
  listeners.forEach((fn) => fn(list));
  return list;
}

export function getNotifications() {
  try {
    const raw = localStorage.getItem(NOTIF_KEY);
    if (raw === null) {
      const seeded = SEED_NOTIFICATIONS.map((n) => ({ ...n }));
      save(seeded);
      return seeded;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function getUnreadCount() {
  return getNotifications().filter((n) => !n.read).length;
}

export function markNotificationRead(id) {
  const list = getNotifications();
  let changed = false;
  const next = list.map((n) => {
    if (n.id === id && !n.read) {
      changed = true;
      return { ...n, read: true };
    }
    return n;
  });
  if (changed) save(next);
  return next;
}

export function markAllNotificationsRead() {
  const list = getNotifications();
  const next = list.map((n) => (n.read ? n : { ...n, read: true }));
  return save(next);
}

export function onNotificationsChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
