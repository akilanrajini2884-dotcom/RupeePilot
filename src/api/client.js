const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? '/api' : 'https://rupeepilot.onrender.com/api');

const CACHE_KEY = 'rupeepilot_dashboard_cache_v1';

export function loadCachedState() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    return {
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      goals: Array.isArray(parsed.goals) ? parsed.goals : [],
      budget: parsed.budget && typeof parsed.budget === 'object' ? parsed.budget : {},
      updatedAt: parsed.updatedAt || null,
    };
  } catch {
    return null;
  }
}

export function saveCachedState(next) {
  try {
    localStorage.setItem(
      CACHE_KEY,
      JSON.stringify({
        transactions: next.transactions || [],
        goals: next.goals || [],
        budget: next.budget || {},
        updatedAt: Date.now(),
      })
    );
  } catch {
    // Ignore storage quota or private mode errors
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

async function request(path, options = {}) {
  const url = `${API_BASE_URL}${path}`;
  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  };

  let response;
  try {
    response = await fetch(url, config);
  } catch (err) {
    throw new ApiError(
      `Unable to reach RupeePilot backend at ${API_BASE_URL}. Please verify the backend server is running.`,
      { isOffline: true, details: err?.message }
    );
  }

  let payload = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
  } else {
    const text = await response.text().catch(() => '');
    payload = text ? { message: text } : null;
  }

  if (!response.ok) {
    const isProxyOffline =
      !contentType.includes('application/json') &&
      [500, 502, 503, 504].includes(response.status);

    if (isProxyOffline) {
      throw new ApiError(
        `Unable to reach RupeePilot Express server at ${
          import.meta.env.DEV ? 'http://localhost:5000/api' : API_BASE_URL
        }. Please ensure the backend server is running.`,
        { status: response.status, isOffline: true, details: payload }
      );
    }

    const msg =
      payload?.error ||
      payload?.message ||
      `Request failed (${response.status} ${response.statusText})`;
    throw new ApiError(msg, { status: response.status, details: payload });
  }

  return payload;
}

/**
 * Normalize transaction object from various backend schemas.
 */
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

  const dateStr = raw.date
    ? String(raw.date).slice(0, 10)
    : new Date().toISOString().slice(0, 10);

  return {
    id,
    date: dateStr,
    description: raw.description || raw.merchant || raw.title || 'Transaction',
    amount: signedAmount,
    absAmount: Math.abs(signedAmount),
    type,
    category: raw.category || (type === 'income' ? 'Salary' : 'Other'),
    mode: raw.mode || raw.paymentMode || 'UPI',
    upiId: raw.upiId || raw.upi_id || '',
  };
}

/**
 * Normalize goal object from various backend schemas.
 */
export function normalizeGoal(raw) {
  return {
    id: raw.id ?? raw._id,
    title: raw.title || raw.name || 'Untitled Goal',
    category: raw.category || 'General',
    targetAmount: Number(raw.targetAmount ?? raw.target_amount ?? 0),
    currentAmount: Number(raw.currentAmount ?? raw.current_amount ?? raw.savedAmount ?? 0),
    monthlyContribution: Number(raw.monthlyContribution ?? raw.monthly_contribution ?? 0),
    targetDate: raw.targetDate || raw.target_date || raw.deadline || 'TBD',
    instrument: raw.instrument || 'Mutual Fund SIP',
  };
}

export async function getTransactions() {
  const data = await request('/transactions');
  const list = Array.isArray(data) ? data : data?.transactions || data?.data || [];
  return list.map(normalizeTransaction);
}

export async function addTransaction(data) {
  const payload = await request('/transactions', {
    method: 'POST',
    body: JSON.stringify(data),
  });
  const created = payload?.transaction || payload?.data || payload;
  return normalizeTransaction(created);
}

export async function deleteTransaction(id) {
  return request(`/transactions/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function bulkAddTransactions(rows) {
  const payload = await request('/transactions/bulk', {
    method: 'POST',
    body: JSON.stringify({ transactions: rows, rows }),
  });
  const list = Array.isArray(payload)
    ? payload
    : payload?.transactions || payload?.inserted || payload?.data || [];
  return Array.isArray(list) ? list.map(normalizeTransaction) : [];
}

export async function getGoals() {
  const data = await request('/goals');
  const list = Array.isArray(data) ? data : data?.goals || data?.data || [];
  return list.map(normalizeGoal);
}

export async function addGoal(data) {
  const payload = await request('/goals', {
    method: 'POST',
    body: JSON.stringify(data),
  });
  const created = payload?.goal || payload?.data || payload;
  return normalizeGoal(created);
}

export async function deleteGoal(id) {
  return request(`/goals/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function getBudget() {
  const data = await request('/budget');
  return data?.budget || data?.data || data || {};
}

export async function updateBudget(data) {
  const payload = await request('/budget', {
    method: 'PUT',
    body: JSON.stringify(data),
  });
  return payload?.budget || payload?.data || payload;
}

export async function sendAgentMessage(message, history = []) {
  const payload = await request('/agent/chat', {
    method: 'POST',
    body: JSON.stringify({ message, history }),
  });

  const rawSource = String(
    payload?.source ??
      payload?.provider ??
      payload?.engine ??
      payload?.mode ??
      payload?.model ??
      ''
  ).toLowerCase();

  let engine = 'fallback';
  if (
    payload?.isFallback === true ||
    payload?.fallback === true ||
    rawSource.includes('fallback') ||
    rawSource.includes('rule') ||
    rawSource.includes('local')
  ) {
    engine = 'fallback';
  } else if (
    payload?.usedGemini === true ||
    rawSource.includes('gemini') ||
    rawSource.includes('ai')
  ) {
    engine = 'gemini';
  }

  return {
    ...payload,
    reply:
      payload?.reply ||
      payload?.message ||
      payload?.response ||
      payload?.answer ||
      payload?.text ||
      (typeof payload === 'string' ? payload : ''),
    engine,
    model: payload?.model || null,
  };
}

export { API_BASE_URL };
