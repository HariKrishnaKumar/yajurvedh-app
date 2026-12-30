export const WORKERS_KEY = 'workers';

const SEED_WORKERS = [
  { id: 'wrk-1', name: 'Anjali R.', designation: 'Senior Talent Partner' },
  { id: 'wrk-2', name: 'Rohan Kulkarni', designation: 'Enterprise Recruitment Lead' },
  { id: 'wrk-3', name: 'Meera Nair', designation: 'Capability Program Coordinator' },
];

function normalizeWorker(item, idx = 0) {
  if (!item || typeof item !== 'object') return null;
  const name = String(item.name || '').trim();
  const designation = String(item.designation || '').trim();
  if (!name || !designation) return null;
  const id = String(item.id || `wrk-${Date.now()}-${idx}`);
  return { id, name, designation };
}

function saveWorkers(list) {
  try {
    localStorage.setItem(WORKERS_KEY, JSON.stringify(list));
  } catch {
    // ignore storage errors
  }
  return list;
}

export function getWorkers() {
  try {
    const raw = localStorage.getItem(WORKERS_KEY);
    if (raw === null) {
      const seeded = SEED_WORKERS.map((w) => ({ ...w }));
      saveWorkers(seeded);
      return seeded;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.map(normalizeWorker).filter(Boolean);
  } catch {
    return [];
  }
}

export function addWorker({ name, designation }) {
  const cleanName = String(name || '').trim();
  const cleanDesig = String(designation || '').trim();
  if (!cleanName || !cleanDesig) return null;

  const workers = getWorkers();
  const newWorker = {
    id: `wrk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: cleanName,
    designation: cleanDesig,
  };
  saveWorkers([newWorker, ...workers]);
  return newWorker;
}

export function updateWorker(id, { name, designation }) {
  const cleanName = String(name || '').trim();
  const cleanDesig = String(designation || '').trim();
  if (!id || !cleanName || !cleanDesig) return null;

  const workers = getWorkers();
  let updated = null;
  const next = workers.map((w) => {
    if (w.id !== id) return w;
    updated = { ...w, name: cleanName, designation: cleanDesig };
    return updated;
  });
  if (updated) saveWorkers(next);
  return updated;
}

export function removeWorker(id) {
  if (!id) return false;
  const workers = getWorkers();
  const next = workers.filter((w) => w.id !== id);
  if (next.length === workers.length) return false;
  saveWorkers(next);
  return true;
}
