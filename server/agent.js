function formatINR(amount) {
  const num = Math.round(Number(amount) || 0);
  const abs = Math.abs(num);
  const formatted = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(abs);
  return num < 0 ? `-${formatted}` : formatted;
}

const LANGUAGE_LABELS = {
  en: 'English',
  ta: 'Tamil (தமிழ்)',
  hi: 'Hindi (हिन्दी)',
  tanglish: 'Tanglish (Tamil written in English letters)',
  te: 'Telugu (తెలుగు)',
  ml: 'Malayalam (മലയാളം)',
  kn: 'Kannada (ಕನ್ನಡ)',
};

function summarizeFinancialState(db) {
  const transactions = db.transactions || [];
  const goals = db.goals || [];
  const budget = db.budget || {};
  const userName = db.userName || 'Friend';

  const months = Array.from(
    new Set(transactions.map((t) => String(t.cycleKey || t.date || '').slice(0, 7)).filter(Boolean))
  ).sort();
  const activeMonth = months[months.length - 1] || new Date().toISOString().slice(0, 7);

  let totalBalance = 0;
  let totalInflow = 0;
  let totalOutflow = 0;
  let monthIncome = 0;
  let monthExpense = 0;
  let monthSip = 0;
  const categorySpend = {};

  for (const txn of transactions) {
    const amt = Number(txn.amount) || 0;
    totalBalance += amt;
    if (amt >= 0) totalInflow += amt;
    else totalOutflow += Math.abs(amt);

    const txnKey = String(txn.cycleKey || txn.date || '').slice(0, 7);
    if (txnKey === activeMonth) {
      if (amt >= 0) {
        monthIncome += amt;
      } else {
        const abs = Math.abs(amt);
        monthExpense += abs;
        const cat = txn.category || 'Others';
        categorySpend[cat] = (categorySpend[cat] || 0) + abs;
        if (cat.toLowerCase().includes('sip') || cat.toLowerCase().includes('invest')) {
          monthSip += abs;
        }
      }
    }
  }

  const topCategories = Object.entries(categorySpend)
    .sort((a, b) => b[1] - a[1])
    .map(([category, spent]) => ({ category, spent }));

  const effectiveIncome = monthIncome || Number(budget.monthlyIncome || 0);
  const nonSipSpend = Math.max(0, monthExpense - monthSip);
  const savingsRatePct =
    effectiveIncome > 0
      ? Number((((effectiveIncome - nonSipSpend) / effectiveIncome) * 100).toFixed(1))
      : 0;

  return {
    userName,
    activeMonth,
    salaryDay: db.salaryDay || 1,
    totalBalance,
    totalInflow,
    totalOutflow,
    monthIncome: effectiveIncome,
    monthExpense,
    monthSip,
    savingsRatePct,
    monthlyLimit: Number(budget.monthlyLimit || budget.monthlyBudget || 0),
    topCategories,
    goals: goals.map((g) => ({
      title: g.title,
      category: g.category,
      currentAmount: g.currentAmount,
      targetAmount: g.targetAmount,
      progressPct: g.targetAmount > 0 ? Math.round((g.currentAmount / g.targetAmount) * 100) : 0,
    })),
    recentTransactions: transactions.slice(0, 12).map((t) => ({
      date: t.date,
      description: t.description,
      amount: t.amount,
      category: t.category,
      mode: t.mode,
    })),
  };
}

function buildLocalFallbackReply(message, summary, language = 'en') {
  const q = message.toLowerCase().trim();
  const isGreeting = /^(hi|hii|hey|hello|vanakkam|namaste|yo|good morning|good evening)\b/.test(q);
  const topCat = summary.topCategories[0];

  if (isGreeting) {
    return `Hii ${summary.userName}! Good to see you. How's your day going — want to talk savings, plan a goal, or quickly log an expense?`;
  }

  if (q.includes('leak') || q.includes('overspend') || q.includes('max spend') || q.includes('highest')) {
    if (!topCat) {
      return `You don't have any expenses logged yet for ${summary.activeMonth}, ${summary.userName}! Start adding your daily spends by text, voice, or receipt photo and I'll spot the leaks for you.`;
    }
    return `Your biggest spend category in ${summary.activeMonth} is ${topCat.category} at ${formatINR(topCat.spent)} out of ${formatINR(summary.monthExpense)} total outflow. Want a quick plan to trim that down?`;
  }

  if (q.includes('balance') || q.includes('summary') || q.includes('overview') || q.includes('report')) {
    return (
      `Here's a quick check for ${summary.activeMonth}, ${summary.userName}:\n` +
      `• Balance: ${formatINR(summary.totalBalance)}\n` +
      `• Income: ${formatINR(summary.monthIncome)}\n` +
      `• Spending: ${formatINR(summary.monthExpense)}\n` +
      `• Savings Rate: ${summary.savingsRatePct}%`
    );
  }

  if (q.includes('sip') || q.includes('invest') || q.includes('mutual')) {
    return `A solid beginner-friendly split is 50% Nifty 50 Index, 30% Flexi Cap, and 20% Debt/Gold or Emergency FD. Tell me how much you want to invest monthly and I'll break it down in ₹ for you!`;
  }

  if (q.includes('save') || q.includes('goal') || q.includes('marriage') || q.includes('gold') || q.includes('house')) {
    return `You currently have ${summary.goals.length} active goal${summary.goals.length === 1 ? '' : 's'} tracked. Pick a monthly target you can comfortably automate on your salary day (${summary.salaryDay}th) — even small consistent steps compound fast!`;
  }

  if (q.includes('tax') || q.includes('regime')) {
    return `Under the New Tax Regime, the ₹75,000 standard deduction and lower slabs usually win unless your combined HRA + 80C + 80D + Home Loan deductions exceed ~₹4.25 Lakhs/year.`;
  }

  const langHint = language && language !== 'en' ? ` (Preferred language: ${LANGUAGE_LABELS[language] || language})` : '';
  return `Got it, ${summary.userName}! I'm running in local mode right now because Gemini AI isn't reachable${langHint}, so I'm keeping it simple. Ask me about your top spending, savings tips, SIPs, EMI, or taxes — or use the mic/receipt button to log expenses!`;
}

function buildGeminiContents(message, history = []) {
  const contents = [];

  if (Array.isArray(history)) {
    const recent = history.slice(-12);
    for (const item of recent) {
      const text = String(item?.text || '').trim();
      if (!text) continue;
      const role = item?.role === 'assistant' || item?.role === 'model' ? 'model' : 'user';
      if (contents.length === 0 && role === 'model') continue;

      const prev = contents[contents.length - 1];
      if (prev && prev.role === role) {
        prev.parts[0].text = `${prev.parts[0].text}\n\n${text}`;
      } else {
        contents.push({ role, parts: [{ text }] });
      }
    }
  }

  const prev = contents[contents.length - 1];
  if (prev && prev.role === 'user') {
    prev.parts[0].text = `${prev.parts[0].text}\n\n${message}`;
  } else {
    contents.push({ role: 'user', parts: [{ text: message }] });
  }

  return contents;
}

function getGeminiConfig() {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  const model = (process.env.GEMINI_MODEL || 'gemini-2.5-flash').trim();
  const valid = Boolean(apiKey && apiKey !== 'your_gemini_api_key_here');
  return { apiKey, model, valid };
}

async function callGeminiRaw(bodyPayload) {
  const { apiKey, model, valid } = getGeminiConfig();
  if (!valid) return null;

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(bodyPayload),
  });

  if (!response.ok) {
    const errBody = await response.text().catch(() => '');
    throw new Error(`Gemini API returned ${response.status}: ${errBody.slice(0, 300)}`);
  }

  const data = await response.json();
  const text = data?.candidates?.[0]?.content?.parts
    ?.map((p) => p.text)
    .filter(Boolean)
    .join('\n')
    .trim();

  if (!text) {
    throw new Error(`Empty response from Gemini API: ${JSON.stringify(data).slice(0, 250)}`);
  }

  return { text, model };
}

export async function generateChatResponse(message, db, history = [], preferredLanguage = 'en') {
  const summary = summarizeFinancialState(db);
  const langLabel = LANGUAGE_LABELS[preferredLanguage] || preferredLanguage || 'English';

  const systemInstructionText = [
    `You are Buddy, ${summary.userName}'s warm, smart, human-like personal finance partner inside RupeePilot.`,
    'Conversation Style Rules:',
    '1. Talk like a real, supportive friend & finance partner — natural, warm, concise, and encouraging.',
    '2. CRITICAL: Do NOT automatically dump expense tables, transaction lists, or dashboard summaries unless the user explicitly asks for a summary/breakdown/report!',
    '3. Maintain natural multi-turn memory across the conversation history.',
    `4. LANGUAGE MATCHING (HIGHEST PRIORITY): Automatically detect the exact language/script of the user's latest message (English, Tamil, Hindi, Tanglish, Telugu, Malayalam, Kannada, Spanish, French, etc.) and reply naturally in THAT same language! If the user writes neutrally or matches UI preference, default to ${langLabel}.`,
    '5. When money numbers are genuinely relevant, use Indian Rupees (₹, Lakhs, Crores) grounded in the private snapshot below. If the user is a fresh user with ₹0 balance/no expenses yet, stay positive and encourage them warmly rather than complaining about missing data.',
    '6. Keep replies crisp and scannable (under ~180 words unless asked to go deep).',
    '',
    'Private User Context (use silently; only cite when relevant to the question):',
    JSON.stringify(summary),
  ].join('\n');

  try {
    const res = await callGeminiRaw({
      systemInstruction: { parts: [{ text: systemInstructionText }] },
      contents: buildGeminiContents(message, history),
      generationConfig: {
        temperature: 0.6,
        maxOutputTokens: 700,
      },
    });

    if (res) {
      return {
        reply: res.text,
        source: 'gemini',
        model: res.model,
        usedGemini: true,
      };
    }
  } catch (err) {
    console.error('[RupeePilot Agent] Gemini chat failed:', err.message);
  }

  return {
    reply: buildLocalFallbackReply(message, summary, preferredLanguage),
    source: 'fallback',
    isFallback: true,
  };
}

function guessCategoryFromText(text = '') {
  const q = text.toLowerCase();
  if (/petrol|fuel|diesel|bike|car|service|tyre|repair|mechanic|oil|toll|parking|vehicle/.test(q)) return 'Vehicle';
  if (/swiggy|zomato|food|chai|tea|coffee|lunch|dinner|breakfast|biryani|snack|hotel|restaurant|grocer|blinkit|zepto/.test(q)) return 'Food';
  if (/family|mom|dad|parent|home|wife|husband|kid|brother|sister/.test(q)) return 'Family';
  if (/friend|split|party|outing|movie|hangout|gift/.test(q)) return 'Friends';
  if (/office|workplace|work|commute|cab|metro|uber|ola/.test(q)) return 'Workplace';
  if (/school|college|tuition|course|exam|book|education|fee/.test(q)) return 'Education';
  if (/marriage|wedding|bridal|engagement/.test(q)) return 'Marriage';
  if (/gold|silver|jewel|chain|ring|bangle/.test(q)) return 'Gold & Jewellery';
  if (/house loan|home loan|mortgage|down payment/.test(q)) return 'House Loan';
  if (/emi|loan|installment/.test(q)) return 'EMI & Loans';
  if (/rent|bescom|eb bill|electricity|water|wifi|airtel|jio|recharge|bill/.test(q)) return 'Bills';
  if (/salary|payroll|stipend|wage/.test(q)) return 'Salary';
  if (/freelance|client|bonus|cashback|dividend|interest/.test(q)) return 'Freelance';
  if (/sip|mutual fund|ppf|nps|stock|invest/.test(q)) return 'SIP & Investments';
  if (/amazon|flipkart|myntra|shop|cloth|shoe/.test(q)) return 'Shopping';
  return 'Others';
}

function fallbackParseTranscript(transcript) {
  const clean = String(transcript || '').trim();
  const numMatch = clean.replace(/,/g, '').match(/(\d+(?:\.\d{1,2})?)/);
  const amount = numMatch ? Number(numMatch[1]) : 0;
  const isIncome = /salary|received|credited|earned|got |income|bonus|refund|freelance|varavu/i.test(clean);
  const type = isIncome ? 'income' : 'expense';
  const category = guessCategoryFromText(clean);
  const isMaintenance = /maintenance|service|repair|tyre|oil|mechanic|brake/i.test(clean);
  const isEmi = /\bemi\b|loan repayment|installment/i.test(clean);

  let mode = 'Voice';
  if (/upi|gpay|phonepe|paytm/i.test(clean)) mode = 'UPI';
  else if (/card|credit|debit/i.test(clean)) mode = 'Credit Card';
  else if (/cash/i.test(clean)) mode = 'Cash';
  else if (/neft|imps|bank/i.test(clean)) mode = 'NEFT';

  return {
    description: clean.slice(0, 80) || (isIncome ? 'Voice Income' : 'Voice Expense'),
    amount: Math.abs(amount),
    type,
    category,
    subCategory: isMaintenance ? 'Service/Maintenance' : category === 'Vehicle' ? 'Fuel' : '',
    mode,
    date: new Date().toISOString().slice(0, 10),
    isMaintenance,
    isEmi,
    source: 'fallback',
  };
}

function extractJsonObject(rawText) {
  const stripped = String(rawText || '')
    .replace(/```json\s*/gi, '')
    .replace(/```\s*/g, '')
    .trim();
  const match = stripped.match(/\{[\s\S]*\}/);
  if (!match) return null;
  return JSON.parse(match[0]);
}

/**
 * Parse natural voice transcript (any language, incl. Tamil/Tanglish/Hindi/English)
 * into a structured transaction object.
 */
export async function parseVoiceToTransaction(transcript, language = 'en') {
  const today = new Date().toISOString().slice(0, 10);
  const categories = [
    'Family', 'Friends', 'Workplace', 'Food', 'Vehicle', 'Education', 'Marriage',
    'Gold & Jewellery', 'House Loan', 'Future Scope', 'EMI & Loans', 'Rent & Housing',
    'Groceries', 'Bills', 'Shopping', 'SIP & Investments', 'Salary', 'Freelance', 'Others',
  ];

  try {
    const prompt = [
      'Extract a single financial transaction from this spoken voice transcript (may be in English, Tamil, Tanglish, Hindi, Telugu, Malayalam, etc.).',
      `Today is ${today}. User language hint: ${LANGUAGE_LABELS[language] || language}.`,
      `Allowed categories: ${categories.join(', ')}.`,
      'Return ONLY a strict JSON object with keys:',
      '{ "description": string, "amount": positive number, "type": "income"|"expense", "category": string, "subCategory": string, "mode": "UPI"|"Cash"|"Credit Card"|"NEFT"|"Voice", "date": "YYYY-MM-DD", "isMaintenance": boolean, "isEmi": boolean }',
      `Transcript: "${transcript}"`,
    ].join('\n');

    const res = await callGeminiRaw({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.1, maxOutputTokens: 300 },
    });

    if (res) {
      const parsed = extractJsonObject(res.text);
      if (parsed && Number(parsed.amount) > 0) {
        return {
          description: String(parsed.description || transcript).slice(0, 100),
          amount: Math.abs(Number(parsed.amount)),
          type: parsed.type === 'income' ? 'income' : 'expense',
          category: categories.includes(parsed.category)
            ? parsed.category
            : guessCategoryFromText(`${parsed.description} ${transcript}`),
          subCategory: String(parsed.subCategory || ''),
          mode: String(parsed.mode || 'Voice'),
          date: /^\d{4}-\d{2}-\d{2}$/.test(String(parsed.date || '')) ? parsed.date : today,
          isMaintenance: Boolean(parsed.isMaintenance),
          isEmi: Boolean(parsed.isEmi),
          source: 'gemini',
        };
      }
    }
  } catch (err) {
    console.warn('[RupeePilot Agent] Voice Gemini parse failed, using fallback:', err.message);
  }

  return fallbackParseTranscript(transcript);
}

/**
 * Use Gemini Vision to extract structured transaction data from a receipt / bill screenshot.
 */
export async function parseReceiptImage(base64Data, mimeType = 'image/jpeg', language = 'en') {
  const today = new Date().toISOString().slice(0, 10);
  const categories = [
    'Family', 'Friends', 'Workplace', 'Food', 'Vehicle', 'Education', 'Marriage',
    'Gold & Jewellery', 'House Loan', 'Future Scope', 'EMI & Loans', 'Rent & Housing',
    'Groceries', 'Bills', 'Shopping', 'SIP & Investments', 'Salary', 'Freelance', 'Others',
  ];

  const cleanBase64 = String(base64Data || '').replace(/^data:[^;]+;base64,/, '');
  if (!cleanBase64) {
    throw new Error('No image data provided.');
  }

  const prompt = [
    'You are an OCR financial receipt extractor for Indian bills/UPI screenshots/invoices.',
    `Today is ${today}. Language hint: ${LANGUAGE_LABELS[language] || language}.`,
    `Allowed categories: ${categories.join(', ')}.`,
    'Extract merchant name, total payable amount (positive number), date (YYYY-MM-DD, fallback to today if unreadable), type ("expense" or "income" for credit screenshots), best matching category, subCategory (e.g. "Fuel", "Service/Maintenance", "Dining"), mode ("UPI", "Credit Card", "Cash", "NEFT"), isMaintenance (true if vehicle service/repair/oil/tyre), isEmi (true if loan EMI), and a short summary line.',
    'Return ONLY a strict JSON object with keys:',
    '{ "description": string, "merchant": string, "amount": number, "type": "expense"|"income", "category": string, "subCategory": string, "mode": string, "date": "YYYY-MM-DD", "isMaintenance": boolean, "isEmi": boolean, "rawText": string }',
  ].join('\n');

  const res = await callGeminiRaw({
    contents: [
      {
        role: 'user',
        parts: [
          { text: prompt },
          { inlineData: { mimeType: mimeType || 'image/jpeg', data: cleanBase64 } },
        ],
      },
    ],
    generationConfig: { temperature: 0.1, maxOutputTokens: 450 },
  });

  if (!res) {
    throw new Error(
      'GEMINI_API_KEY is not configured on the server. Add it in server/.env to enable Gemini Vision receipt scanning.'
    );
  }

  const parsed = extractJsonObject(res.text);
  if (!parsed) {
    throw new Error('Could not extract structured data from the receipt image. Try a clearer photo.');
  }

  const amount = Math.abs(Number(parsed.amount) || 0);
  const description = String(parsed.merchant || parsed.description || 'Scanned Receipt').slice(0, 100);
  return {
    description,
    merchant: description,
    amount,
    type: parsed.type === 'income' ? 'income' : 'expense',
    category: categories.includes(parsed.category)
      ? parsed.category
      : guessCategoryFromText(`${description} ${parsed.rawText || ''}`),
    subCategory: String(parsed.subCategory || ''),
    mode: String(parsed.mode || 'UPI'),
    date: /^\d{4}-\d{2}-\d{2}$/.test(String(parsed.date || '')) ? parsed.date : today,
    isMaintenance: Boolean(parsed.isMaintenance),
    isEmi: Boolean(parsed.isEmi),
    rawText: String(parsed.rawText || '').slice(0, 400),
    source: 'gemini-vision',
  };
}
