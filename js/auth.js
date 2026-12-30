const USER_KEY = 'yv:user';

const DEFAULT_USER = {
  name: 'Kavya Rao',
  email: 'kavya.rao@yajurvedh.com',
  organisation: 'Yajurvedh Enterprise',
  role: 'Admin',
};

export function getUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return { ...DEFAULT_USER };
    return { ...DEFAULT_USER, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_USER };
  }
}

export function setUser(user) {
  const record = {
    name: (user.name || DEFAULT_USER.name).trim(),
    email: (user.email || DEFAULT_USER.email).trim(),
    organisation: (user.organisation || DEFAULT_USER.organisation).trim(),
    role: user.role || 'Candidate',
  };
  try {
    localStorage.setItem(USER_KEY, JSON.stringify(record));
  } catch {
    // ignore storage errors
  }
  return record;
}

export function clearUser() {
  try {
    localStorage.removeItem(USER_KEY);
  } catch {
    // ignore
  }
}

export function getInitials(name) {
  const parts = (name || 'YR').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'YR';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test((email || '').trim());
}

export function isValidPassword(password) {
  return typeof password === 'string' && password.length >= 8;
}
