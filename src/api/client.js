function normalizeApiBase(rawUrl) {
  const fallback = import.meta.env.DEV ? '/api' : 'https://rupeepilot.onrender.com/api';
  const trimmed = String(rawUrl || fallback).trim().replace(/\/+$/, '');
  if (!trimmed) return fallback;
  if (trimmed.startsWith('/')) return trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`;
  return trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`;
}

const API_BASE_URL = normalizeApiBase(import.meta.env.VITE_API_URL);

const TOKEN_KEY = 'rupeepilot_jwt_token_v1';
const CACHE_KEY_PREFIX = 'rupeepilot_user_cache_v2_';

export function getAuthToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setAuthToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function loadCachedState(userId) {
  if (!userId) return null;
  try {
    const raw = localStorage.getItem(`${CACHE_KEY_PREFIX}${userId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    return {
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      goals: Array.isArray(parsed.goals) ? parsed.goals : [],
      budget: parsed.budget && typeof parsed.budget === 'object' ? parsed.budget : {},
    };
  } catch {
    return null;
  }
}

export function saveCachedState(userId, next) {
  if (!userId) return;
  try {
    localStorage.setItem(
      `${CACHE_KEY_PREFIX}${userId}`,
      JSON.stringify({
        transactions: next.transactions || [],
        goals: next.goals || [],
        budget: next.budget || {},
        updatedAt: Date.now(),
      })
    );
  } catch {
    // Ignore quota errors
  }
}

export function clearUserCache(userId) {
  try {
    if (userId) localStorage.removeItem(`${CACHE_KEY_PREFIX}${userId}`);
    // Remove legacy shared cache key so accounts never bleed data
    localStorage.removeItem('rupeepilot_dashboard_cache_v1');
  } catch {
    // Ignore
  }
}

export class ApiError extends Error {
  constructor(message, { status = 0, isOffline = false, details = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.isOffline = isOffline;
    this.details = details;
  }
}

let unauthorizedHandler = null;
export function onUnauthorized(cb) {
  unauthorizedHandler = cb;
}

async function request(path, options = {}, { skipAuth = false } = {}) {
  const url = `${API_BASE_URL}${path}`;
  const token = getAuthToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };
  if (!skipAuth && token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(url, { ...options, headers });
  } catch (err) {
    throw new ApiError(
      `Unable to reach RupeePilot server at ${API_BASE_URL}. Please check your connection or backend status.`,
      { isOffline: true, details: err?.message }
    );
  }

  let payload = null;
  let rawText = '';
  const contentType = (response.headers.get('content-type') || '').toLowerCase();
  const isJson = contentType.includes('application/json');

  if (isJson) {
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
  } else {
    rawText = await response.text().catch(() => '');
  }

  const looksLikeHtml =
    contentType.includes('text/html') || /^\s*<!doctype|^\s*<html/i.test(rawText);

  if (response.status === 401 && !skipAuth && unauthorizedHandler) {
    unauthorizedHandler();
  }

  if (!response.ok) {
    const isProxyOffline = !isJson && [502, 503, 504].includes(response.status);

    if (isProxyOffline) {
      throw new ApiError(
        `Unable to reach RupeePilot server at ${
          import.meta.env.DEV ? 'http://localhost:5000/api' : API_BASE_URL
        }. The server may be waking up — please try again in a few seconds.`,
        { status: response.status, isOffline: true }
      );
    }

    let friendlyMsg = '';
    if (isJson && (payload?.error || payload?.message)) {
      friendlyMsg = String(payload.error || payload.message);
    } else if (looksLikeHtml) {
      const preMatch = rawText.match(/<pre[^>]*>([\s\S]*?)<\/pre>/i);
      const shortDetail = preMatch
        ? preMatch[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim().slice(0, 120)
        : '';

      if (response.status === 404 && shortDetail.toLowerCase().includes('cannot ')) {
        friendlyMsg = `The endpoint "${path}" is not available on the server yet (${shortDetail}). Please make sure the Render backend is redeployed from the latest GitHub main branch.`;
      } else if (response.status === 404) {
        friendlyMsg = `Requested API endpoint "${path}" was not found (HTTP 404). Please verify the backend is deployed and up to date.`;
      } else {
        friendlyMsg = shortDetail
          ? `Server error (HTTP ${response.status}): ${shortDetail}`
          : `Server returned an unexpected HTML response (HTTP ${response.status}). Please try again shortly.`;
      }
    } else if (rawText) {
      const plain = rawText.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim().slice(0, 180);
      friendlyMsg = plain || `Request failed (HTTP ${response.status})`;
    } else {
      friendlyMsg = `Request failed (${response.status}${response.statusText ? ` ${response.statusText}` : ''})`;
    }

    throw new ApiError(friendlyMsg, { status: response.status, details: isJson ? payload : null });
  }

  return isJson ? payload : null;
}

export function normalizeTransaction(raw) {
  const id = raw.id ?? raw._id;
  const rawAmount = Number(raw.amount) || 0;
  const type = raw.type
    ? raw.type.toLowerCase()
    : rawAmount >= 0
    ? 'income'
    : 'expense';

  const signedAmount =
    type === 'expense' ? -Math.abs(rawAmount) : Math.abs(rawAmount);

  return {
    id,
    date: raw.date ? String(raw.date).slice(0, 10) : new Date().toISOString().slice(0, 10),
    cycleKey: raw.cycleKey || String(raw.date || '').slice(0, 7),
    description: raw.description || raw.merchant || raw.title || 'Transaction',
    amount: signedAmount,
    absAmount: Math.abs(signedAmount),
    type,
    category: raw.category || (type === 'income' ? 'Salary' : 'Others'),
    subCategory: raw.subCategory || '',
    mode: raw.mode || raw.paymentMode || 'UPI',
    source: raw.source || 'manual',
    isMaintenance: Boolean(raw.isMaintenance),
    isEmi: Boolean(raw.isEmi),
  };
}

export function normalizeGoal(raw) {
  return {
    id: raw.id ?? raw._id,
    title: raw.title || raw.name || 'Untitled Goal',
    category: raw.category || 'General',
    targetAmount: Number(raw.targetAmount ?? raw.target_amount ?? 0),
    currentAmount: Number(raw.currentAmount ?? raw.current_amount ?? 0),
    monthlyContribution: Number(raw.monthlyContribution ?? raw.monthly_contribution ?? 0),
    expectedReturnPct: Number(raw.expectedReturnPct ?? 10),
    targetDate: raw.targetDate || raw.target_date || 'TBD',
    instrument: raw.instrument || 'Mutual Fund SIP',
    notes: raw.notes || '',
    meta: raw.meta && typeof raw.meta === 'object' ? raw.meta : {},
    ownerName: raw.ownerName || null,
    isMine: raw.isMine,
  };
}

// ---------- Auth & Profile ----------
export const authRegister = (data) =>
  request('/auth/register', { method: 'POST', body: JSON.stringify(data) }, { skipAuth: true });

export const authLogin = (data) =>
  request('/auth/login', { method: 'POST', body: JSON.stringify(data) }, { skipAuth: true });

export const authGoogle = (credential, prefs = {}) =>
  request('/auth/google', { method: 'POST', body: JSON.stringify({ credential, ...prefs }) }, { skipAuth: true });

export const authMe = () => request('/auth/me');

export const authUpdateProfile = (data) =>
  request('/auth/profile', { method: 'PUT', body: JSON.stringify(data) });

export const authCheckIn = () => request('/auth/checkin', { method: 'POST' });

// ---------- Transactions ----------
export async function getTransactions(cycleKey = null) {
  const qs = cycleKey ? `?cycleKey=${encodeURIComponent(cycleKey)}` : '';
  const data = await request(`/transactions${qs}`);
  const list = Array.isArray(data) ? data : data?.transactions || [];
  return list.map(normalizeTransaction);
}

export async function addTransaction(data) {
  const payload = await request('/transactions', { method: 'POST', body: JSON.stringify(data) });
  return normalizeTransaction(payload?.transaction || payload);
}

export async function deleteTransaction(id) {
  return request(`/transactions/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export async function bulkAddTransactions(rows) {
  const payload = await request('/transactions/bulk', {
    method: 'POST',
    body: JSON.stringify({ transactions: rows }),
  });
  const list = payload?.transactions || [];
  return Array.isArray(list) ? list.map(normalizeTransaction) : [];
}

// ---------- Goals & Life Savings ----------
export async function getGoals(category = null) {
  const qs = category ? `?category=${encodeURIComponent(category)}` : '';
  const data = await request(`/goals${qs}`);
  const list = Array.isArray(data) ? data : data?.goals || [];
  return list.map(normalizeGoal);
}

export async function addGoal(data) {
  const payload = await request('/goals', { method: 'POST', body: JSON.stringify(data) });
  return normalizeGoal(payload?.goal || payload);
}

export async function updateGoal(id, data) {
  const payload = await request(`/goals/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
  return normalizeGoal(payload?.goal || payload);
}

export async function deleteGoal(id) {
  return request(`/goals/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

// ---------- Budget ----------
export const getBudget = () => request('/budget');
export const updateBudget = (data) =>
  request('/budget', { method: 'PUT', body: JSON.stringify(data) });

// ---------- 12-Month Looping Cycle Analytics ----------
export const getCycleAnalytics = (cycleKey = null) => {
  const qs = cycleKey ? `?cycleKey=${encodeURIComponent(cycleKey)}` : '';
  return request(`/analytics/cycles${qs}`);
};

export const updateSalaryDay = (salaryDay) =>
  request('/analytics/salary-day', {
    method: 'PUT',
    body: JSON.stringify({ salaryDay }),
  });

// ---------- Autopay Tracker ----------
export const getAutopay = () => request('/autopay');
export const addAutopay = (data) =>
  request('/autopay', { method: 'POST', body: JSON.stringify(data) });
export const updateAutopay = (id, data) =>
  request(`/autopay/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(data) });
export const deleteAutopay = (id) =>
  request(`/autopay/${encodeURIComponent(id)}`, { method: 'DELETE' });
export const logAutopayPayment = (id) =>
  request(`/autopay/${encodeURIComponent(id)}/log`, { method: 'POST' });

// ---------- Blend Two User IDs ----------
export const getBlend = () => request('/blend');
export const inviteBlend = (identifier) =>
  request('/blend/invite', { method: 'POST', body: JSON.stringify({ identifier }) });
export const respondBlend = (action) =>
  request('/blend/respond', { method: 'POST', body: JSON.stringify({ action }) });
export const unlinkBlend = () => request('/blend/unlink', { method: 'POST' });

// ---------- Community ----------
export const getCommunityPosts = (tag = 'All') => {
  const qs = tag && tag !== 'All' ? `?tag=${encodeURIComponent(tag)}` : '';
  return request(`/community${qs}`);
};
export const createCommunityPost = (data) =>
  request('/community', { method: 'POST', body: JSON.stringify(data) });
export const toggleCommunityLike = (id) =>
  request(`/community/${encodeURIComponent(id)}/like`, { method: 'POST' });
export const addCommunityComment = (id, text) =>
  request(`/community/${encodeURIComponent(id)}/comment`, {
    method: 'POST',
    body: JSON.stringify({ text }),
  });
export const deleteCommunityPost = (id) =>
  request(`/community/${encodeURIComponent(id)}`, { method: 'DELETE' });

// ---------- Rewards & Maths Game ----------
export const getRewards = () => request('/rewards');
export const submitGameScore = (correctCount) =>
  request('/rewards/game', { method: 'POST', body: JSON.stringify({ correctCount }) });

// ---------- AI Agent (Chat, Voice, Receipt Vision) ----------
export async function sendAgentMessage(message, history = [], language = 'en') {
  const payload = await request('/agent/chat', {
    method: 'POST',
    body: JSON.stringify({ message, history, language }),
  });

  const rawSource = String(payload?.source || '').toLowerCase();
  const engine =
    payload?.isFallback === true || rawSource.includes('fallback')
      ? 'fallback'
      : payload?.usedGemini === true || rawSource.includes('gemini')
      ? 'gemini'
      : 'fallback';

  return {
    ...payload,
    reply: payload?.reply || payload?.message || '',
    engine,
    model: payload?.model || null,
  };
}

export const parseVoiceTranscript = (transcript, language = 'en', autoSave = false) =>
  request('/agent/voice-parse', {
    method: 'POST',
    body: JSON.stringify({ transcript, language, autoSave }),
  });

export const parseReceiptImage = (imageBase64, mimeType = 'image/jpeg', language = 'en', autoSave = false) =>
  request('/agent/receipt-parse', {
    method: 'POST',
    body: JSON.stringify({ imageBase64, mimeType, language, autoSave }),
  });

export { API_BASE_URL };
