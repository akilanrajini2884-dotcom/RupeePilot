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

function summarizeFinancialState(db) {
  const transactions = db.transactions || [];
  const goals = db.goals || [];
  const budget = db.budget || {};

  const months = Array.from(
    new Set(transactions.map((t) => String(t.date || '').slice(0, 7)).filter(Boolean))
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

    if (String(txn.date || '').startsWith(activeMonth)) {
      if (amt >= 0) {
        monthIncome += amt;
      } else {
        const abs = Math.abs(amt);
        monthExpense += abs;
        const cat = txn.category || 'Other';
        categorySpend[cat] = (categorySpend[cat] || 0) + abs;
        if (cat.toLowerCase().includes('sip') || cat.toLowerCase().includes('invest')) {
          monthSip += abs;
        }
      }
    }
  }

  const categoryLimits = budget.categories || {};
  const overspentCategories = Object.entries(categorySpend)
    .map(([category, spent]) => {
      const limit = Number(categoryLimits[category] || 0);
      return {
        category,
        spent,
        limit,
        overBy: limit > 0 ? spent - limit : 0,
      };
    })
    .filter((item) => item.overBy > 0)
    .sort((a, b) => b.overBy - a.overBy);

  const topCategories = Object.entries(categorySpend)
    .sort((a, b) => b[1] - a[1])
    .map(([category, spent]) => ({
      category,
      spent,
      budgetLimit: Number(categoryLimits[category] || 0) || null,
    }));

  const effectiveIncome = monthIncome || Number(budget.monthlyIncome || 0);
  const nonSipSpend = Math.max(0, monthExpense - monthSip);
  const savingsRatePct =
    effectiveIncome > 0
      ? Number((((effectiveIncome - nonSipSpend) / effectiveIncome) * 100).toFixed(1))
      : 0;

  const emergencyGoal = goals.find((g) =>
    `${g.title} ${g.category}`.toLowerCase().includes('emergency')
  );
  const efCurrent = Number(emergencyGoal?.currentAmount ?? budget.emergencyFundCurrent ?? 0);
  const efTarget = Number(budget.emergencyFundTarget ?? emergencyGoal?.targetAmount ?? 500000);

  const recentTransactions = [...transactions]
    .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))
    .slice(0, 12)
    .map((t) => ({
      date: t.date,
      description: t.description,
      amount: t.amount,
      category: t.category,
      mode: t.mode,
    }));

  const compactGoals = goals.map((g) => ({
    title: g.title,
    category: g.category,
    currentAmount: g.currentAmount,
    targetAmount: g.targetAmount,
    monthlyContribution: g.monthlyContribution,
    targetDate: g.targetDate,
    progressPct: g.targetAmount > 0 ? Math.round((g.currentAmount / g.targetAmount) * 100) : 0,
  }));

  return {
    activeMonth,
    totalBalance,
    totalInflow,
    totalOutflow,
    monthIncome: effectiveIncome,
    monthExpense,
    nonSipSpend,
    monthSip,
    savingsRatePct,
    monthlyLimit: Number(budget.monthlyLimit || budget.monthlyBudget || 85000),
    topCategories,
    overspentCategories,
    efCurrent,
    efTarget,
    goals: compactGoals,
    recentTransactions,
  };
}

function detectFollowUpTopic(history = []) {
  for (let i = history.length - 1; i >= 0; i--) {
    const t = String(history[i]?.text || '').toLowerCase();
    if (!t) continue;
    if (t.includes('swiggy') || t.includes('food') || t.includes('leak') || t.includes('overspend')) {
      return 'leaks';
    }
    if (t.includes('tax') || t.includes('regime') || t.includes('80c') || t.includes('nps')) {
      return 'tax';
    }
    if (t.includes('sip') || t.includes('nifty') || t.includes('mutual') || t.includes('split')) {
      return 'sip';
    }
    if (t.includes('5,000') || t.includes('5000') || t.includes('save')) {
      return 'save5000';
    }
    if (t.includes('goal') || t.includes('emergency')) {
      return 'goals';
    }
    if (t.includes('emi') || t.includes('loan')) {
      return 'emi';
    }
  }
  return null;
}

function buildLocalFallbackReply(message, summary, history = []) {
  const q = message.toLowerCase().trim();
  const isFollowUp =
    /^(what about|how do i|explain|tell me more|more details|why|next month|and what|cut that|how to cut|elaborate|can you)/.test(
      q
    ) || q.split(/\s+/).length <= 5;

  const priorTopic = isFollowUp ? detectFollowUpTopic(history) : null;

  // Check if user is asking about a specific merchant or category in recentTransactions/topCategories
  const matchedTxns = summary.recentTransactions.filter((t) => {
    const words = q.replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter((w) => w.length >= 4);
    const hay = `${t.description} ${t.category}`.toLowerCase();
    return words.some((w) => hay.includes(w));
  });

  if (
    matchedTxns.length > 0 &&
    !q.includes('leak') &&
    !q.includes('5000') &&
    !q.includes('5,000') &&
    !q.includes('sip split')
  ) {
    const totalMatched = matchedTxns.reduce((s, t) => s + Math.abs(t.amount), 0);
    const lines = matchedTxns
      .slice(0, 5)
      .map((t) => `• ${t.date}: ${t.description} (${formatINR(t.amount)})`)
      .join('\n');
    return (
      `Here is what I found in your recent ledger (${formatINR(totalMatched)} across ${matchedTxns.length} matching entries):\n\n` +
      `${lines}\n\n` +
      `Would you like tips to optimize or set a tighter cap on this category?`
    );
  }

  const topCat = summary.topCategories[0];
  const foodCat = summary.topCategories.find(
    (c) => c.category.toLowerCase().includes('food') || c.category.toLowerCase().includes('swiggy')
  );

  if (q.includes('next month') && priorTopic) {
    const projectedSpend = Math.max(0, summary.nonSipSpend - 4000);
    const projectedSurplus = summary.monthIncome - projectedSpend - summary.monthSip;
    return (
      `For next month, if we trim ~₹4,000 from your ${
        foodCat ? `${foodCat.category} (${formatINR(foodCat.spent)})` : 'top discretionary category'
      }, your non-SIP expenses drop from ${formatINR(summary.nonSipSpend)} to ~${formatINR(projectedSpend)}.\n\n` +
      `• Projected Income: ${formatINR(summary.monthIncome)}\n` +
      `• Projected SIPs: ${formatINR(summary.monthSip)}\n` +
      `• Extra Unallocated Surplus: ${formatINR(Math.max(0, projectedSurplus))}\n\n` +
      `You can route that extra ₹4,000 directly into your Emergency Fund or Nifty 50 SIP.`
    );
  }

  if (q.includes('leak') || q.includes('overspend') || priorTopic === 'leaks') {
    const overList =
      summary.overspentCategories.length > 0
        ? summary.overspentCategories
            .map(
              (o) =>
                `• ${o.category}: ${formatINR(o.spent)} spent vs ${formatINR(o.limit)} budget (+${formatINR(o.overBy)} over)`
            )
            .join('\n')
        : topCat
        ? `• Highest spend in ${summary.activeMonth}: ${topCat.category} at ${formatINR(topCat.spent)}`
        : '• No category overspends detected yet.';

    return (
      `Spending Leak Audit (${summary.activeMonth}):\n` +
      `${overList}\n\n` +
      `Total monthly outflow is ${formatINR(summary.monthExpense)} (including ${formatINR(summary.monthSip)} in SIPs) against ${formatINR(summary.monthIncome)} income. ` +
      `Cutting your overspent categories by 25–30% frees up ₹3,500–₹5,000/month immediately.`
    );
  }

  if (q.includes('5,000') || q.includes('5000') || q.includes('save') || q.includes('samippu') || priorTopic === 'save5000') {
    const foodLine = foodCat
      ? `1) Cap ${foodCat.category} (currently ${formatINR(foodCat.spent)}) by skipping 4–5 delivery orders -> saves ~₹2,800.`
      : `1) Trim ${topCat ? `${topCat.category} (${formatINR(topCat.spent)})` : 'dining/delivery'} by 15% -> saves ~₹2,500.`;

    const shoppingCat = summary.topCategories.find((c) =>
      c.category.toLowerCase().includes('shop')
    );
    const shopLine = shoppingCat
      ? `2) Apply a 48-hour wait rule on ${shoppingCat.category} (${formatINR(shoppingCat.spent)}) -> saves ~₹1,500.`
      : `2) Pause unused OTT/subscriptions & batch quick-commerce orders -> saves ~₹1,500.`;

    return (
      `₹5,000/Month Savings Plan (${summary.activeMonth}):\n\n` +
      `${foodLine}\n` +
      `${shopLine}\n` +
      `3) Sweep ₹1,000+ of idle savings cash into a 7.1% Liquid Fund / auto-sweep FD -> adds ~₹1,000 buffer.\n\n` +
      `Investing ₹5,000/month at 12% XIRR compounds to ~₹11.61 Lakhs in 10 years.`
    );
  }

  if (q.includes('tax') || q.includes('regime') || q.includes('80c') || q.includes('nps') || priorTopic === 'tax') {
    const annualIncome = summary.monthIncome * 12;
    return (
      `New vs Old Tax Regime (Est. Annual Income ${formatINR(annualIncome)}):\n\n` +
      `• New Regime (Default): ₹75,000 Standard Deduction + lower slab rates with zero lock-in. Usually wins if total deductions (HRA + 80C ₹1.5L + 80D + Home Loan) are under ~₹4.25 Lakhs.\n` +
      `• Section 80CCD(2) Employer NPS: Tax-exempt up to 14% of Basic even inside the New Regime.\n` +
      `• Old Regime: Only better if your HRA + full ₹1.5L 80C + ₹50k NPS 80CCD(1B) + 80D exceed ~₹4.25 Lakhs.`
    );
  }

  if (q.includes('sip') || q.includes('split') || q.includes('mutual') || q.includes('invest') || priorTopic === 'sip') {
    const targetSip = Math.max(
      10000,
      summary.monthSip || Math.round((summary.monthIncome - summary.nonSipSpend) * 0.6)
    );
    const nifty = Math.round(targetSip * 0.45);
    const flexi = Math.round(targetSip * 0.3);
    const midSmall = Math.round(targetSip * 0.15);
    const debtGold = Math.max(0, targetSip - nifty - flexi - midSmall);

    return (
      `Monthly SIP Split for ${formatINR(targetSip)}/mo:\n\n` +
      `• 45% Nifty 50 Index (${formatINR(nifty)}): Core large-cap stability\n` +
      `• 30% Flexi Cap (${formatINR(flexi)}): Domestic + global diversification\n` +
      `• 15% Mid / Small Cap (${formatINR(midSmall)}): High-growth satellite for 7+ yrs\n` +
      `• 10% Debt / Gold (${formatINR(debtGold)}): PPF / Arbitrage / SGB cushion`
    );
  }

  if (q.includes('goal') || q.includes('emergency') || priorTopic === 'goals') {
    const gap = Math.max(0, summary.efTarget - summary.efCurrent);
    const goalLines = summary.goals
      .slice(0, 5)
      .map((g) => `• ${g.title}: ${formatINR(g.currentAmount)} / ${formatINR(g.targetAmount)} (${g.progressPct}%)`)
      .join('\n');

    return (
      `Your Active Goals:\n\n${goalLines}\n\n` +
      `Emergency Fund gap is ${formatINR(gap)}. Keep top-ups steady until you hit 100%.`
    );
  }

  if (q.includes('emi') || q.includes('loan')) {
    const safeEmiCap = Math.round(summary.monthIncome * 0.3);
    return (
      `On your ${formatINR(summary.monthIncome)} monthly income, keep total EMIs under 30% (${formatINR(safeEmiCap)}/mo) so your ${formatINR(summary.monthSip)}/mo SIP stays undisturbed.\n\n` +
      `You can test exact loan amounts, rates, and tenures inside the What-If Simulator's Quick EMI Impact Checker.`
    );
  }

  if (q.includes('balance') || q.includes('budget') || q.includes('income') || q.includes('how much')) {
    return (
      `Here are your current figures (${summary.activeMonth}):\n` +
      `• Net Ledger Balance: ${formatINR(summary.totalBalance)}\n` +
      `• Monthly Income: ${formatINR(summary.monthIncome)}\n` +
      `• Monthly Outflow: ${formatINR(summary.monthExpense)} (Budget Limit: ${formatINR(summary.monthlyLimit)})\n` +
      `• Monthly SIPs: ${formatINR(summary.monthSip)} · Savings Rate: ${summary.savingsRatePct}%`
    );
  }

  return (
    `I'm Buddy, your RupeePilot assistant (currently in local fallback mode because the live Gemini AI service didn't respond).\n\n` +
    `Regarding "${message}": your ${summary.activeMonth} income is ${formatINR(summary.monthIncome)}, outflow is ${formatINR(summary.monthExpense)}, and net balance is ${formatINR(summary.totalBalance)}. ` +
    `Try asking specifically about spending leaks, saving ₹5,000, a merchant name (like Swiggy/Zomato/Rent), SIP split, EMI limits, tax regime, or your goals!`
  );
}

function buildGeminiContents(message, history = []) {
  const contents = [];

  if (Array.isArray(history)) {
    const recent = history.slice(-10);
    for (const item of recent) {
      const text = String(item?.text || '').trim();
      if (!text) continue;
      const role = item?.role === 'assistant' || item?.role === 'model' ? 'model' : 'user';

      // Gemini requires starting with a user turn and alternating or merging cleanly
      if (contents.length === 0 && role === 'model') {
        continue;
      }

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

async function callGeminiIfConfigured(message, summary, history = []) {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    console.warn('[RupeePilot Agent] GEMINI_API_KEY is not configured; using fallback.');
    return null;
  }

  const model = (process.env.GEMINI_MODEL || 'gemini-2.5-flash').trim();
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const systemInstructionText = [
    'You are Buddy, RupeePilot’s friendly, sharp Personal Finance Planning Agent for an Indian user.',
    'Rules:',
    '1. Directly answer the user’s EXACT question first. Do NOT dump a generic dashboard overview unless they specifically ask for a summary.',
    '2. Maintain natural multi-turn conversation memory across follow-ups ("what about next month?", "explain that more", "how do I cut that?").',
    '3. Ground your answers in the live database snapshot below using Indian Rupee formatting (₹, Lakhs, Crores) and Indian context (UPI, Swiggy/Zomato, SIPs, Nifty 50, PPF, NPS 80CCD(2), Old vs New Tax Regime) whenever relevant.',
    '4. If the user asks a general finance, tax, SIP, or EMI question, answer it clearly and concisely, then briefly connect it to their actual numbers if helpful.',
    '5. Language matching: if the user writes in Tamil or Tanglish, respond naturally in Tanglish/English matching their style; otherwise respond in crisp Indian English.',
    '6. Keep replies clear, scannable, and under ~200 words unless asked for deep detail.',
    '',
    'Live User Database Snapshot (JSON):',
    JSON.stringify(summary),
  ].join('\n');

  const contents = buildGeminiContents(message, history);

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: systemInstructionText }],
      },
      contents,
      generationConfig: {
        temperature: 0.45,
        maxOutputTokens: 700,
      },
    }),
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

  return {
    reply: text,
    source: 'gemini',
    model,
    usedGemini: true,
  };
}

export async function generateChatResponse(message, db, history = []) {
  const summary = summarizeFinancialState(db);

  try {
    const geminiResult = await callGeminiIfConfigured(message, summary, history);
    if (geminiResult) {
      return geminiResult;
    }
  } catch (err) {
    console.error('[RupeePilot Agent] Gemini API call failed:', err);
  }

  return {
    reply: buildLocalFallbackReply(message, summary, history),
    source: 'fallback',
    isFallback: true,
  };
}
