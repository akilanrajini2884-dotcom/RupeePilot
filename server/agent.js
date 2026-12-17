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
  let monthIncome = 0;
  let monthExpense = 0;
  let monthSip = 0;
  const categorySpend = {};

  for (const txn of transactions) {
    const amt = Number(txn.amount) || 0;
    totalBalance += amt;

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
    .slice(0, 5)
    .map(([category, spent]) => ({ category, spent }));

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

  return {
    activeMonth,
    totalBalance,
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
    goals,
  };
}

function buildLocalFallbackReply(message, summary) {
  const q = message.toLowerCase();
  const topCat = summary.topCategories[0];
  const foodCat = summary.topCategories.find((c) =>
    c.category.toLowerCase().includes('food') || c.category.toLowerCase().includes('swiggy')
  );

  if (q.includes('leak') || q.includes('overspend') || q.includes('spend')) {
    const overList =
      summary.overspentCategories.length > 0
        ? summary.overspentCategories
            .map(
              (o) =>
                `• ${o.category}: ${formatINR(o.spent)} spent vs ${formatINR(o.limit)} budget (+${formatINR(o.overBy)} over)`
            )
            .join('\n')
        : topCat
        ? `• Top spend category in ${summary.activeMonth}: ${topCat.category} at ${formatINR(topCat.spent)}`
        : '• No category overspends detected yet.';

    return (
      `Spending Leak Audit (${summary.activeMonth}):\n` +
      `${overList}\n\n` +
      `Total monthly outflow is ${formatINR(summary.monthExpense)} (including ${formatINR(summary.monthSip)} in SIPs) against ${formatINR(summary.monthIncome)} income. ` +
      `Trimming your top discretionary leak by 25–30% immediately frees up ₹3,500–₹5,000/month for your goals.`
    );
  }

  if (q.includes('5,000') || q.includes('5000') || q.includes('save')) {
    const foodLine = foodCat
      ? `1) Cap ${foodCat.category} (currently ${formatINR(foodCat.spent)}) by cutting 4–5 delivery orders/month -> saves ~₹2,800.`
      : `1) Trim top discretionary category (${topCat ? `${topCat.category} at ${formatINR(topCat.spent)}` : 'Dining/Shopping'}) by 15% -> saves ~₹2,500.`;

    const shoppingCat = summary.topCategories.find((c) =>
      c.category.toLowerCase().includes('shop')
    );
    const shopLine = shoppingCat
      ? `2) Hold impulse orders in ${shoppingCat.category} (currently ${formatINR(shoppingCat.spent)}) using a 48-hour cart rule -> saves ~₹1,500.`
      : `2) Audit recurring OTT/UPI subscriptions and UPI P2P impulse spends -> saves ~₹1,500.`;

    return (
      `Here is a concrete ₹5,000/month savings blueprint based on your ${summary.activeMonth} ledger:\n\n` +
      `${foodLine}\n` +
      `${shopLine}\n` +
      `3) Shift ₹1,000 from idle savings interest into an auto-sweep FD / Liquid Fund (~7.1% p.a.) or batch Blinkit/Zepto orders to save delivery fees -> saves ~₹1,000.\n\n` +
      `Redirecting that ₹5,000/month into a Nifty 50 Index SIP at 12% XIRR builds ~₹11.61 Lakhs in 10 years.`
    );
  }

  if (q.includes('tax') || q.includes('regime') || q.includes('80c') || q.includes('nps')) {
    const annualIncome = summary.monthIncome * 12;
    return (
      `New vs Old Tax Regime Check (Est. Annual Inflow ${formatINR(annualIncome)}):\n\n` +
      `• New Tax Regime (Default): Offers ₹75,000 Standard Deduction and lower slab rates without locking money in 80C instruments. Best if your total deductions (HRA + 80C ₹1.5L + 80D + Home Loan Interest) are under ~₹4.25 Lakhs.\n` +
      `• Employer NPS (Section 80CCD(2)): Even under the New Regime, employer contribution up to 14% of Basic Salary is tax-exempt.\n` +
      `• Old Regime: Only beats New Regime if you claim high Bengaluru HRA (e.g., on ${formatINR(38000)}/mo rent) plus full ₹1.5L 80C + ₹50k NPS 80CCD(1B) + ₹25k–₹50k 80D health insurance.`
    );
  }

  if (q.includes('sip') || q.includes('split') || q.includes('invest') || q.includes('mutual')) {
    const targetSip = Math.max(
      10000,
      summary.monthSip || Math.round((summary.monthIncome - summary.nonSipSpend) * 0.6)
    );
    const nifty = Math.round(targetSip * 0.45);
    const flexi = Math.round(targetSip * 0.3);
    const midSmall = Math.round(targetSip * 0.15);
    const debtGold = Math.max(0, targetSip - nifty - flexi - midSmall);

    return (
      `Recommended Monthly SIP Split for ${formatINR(targetSip)}/mo (Balanced Growth + Stability):\n\n` +
      `• 45% Large Cap / Index (${formatINR(nifty)}): UTI / HDFC Nifty 50 Index Direct Growth (core stability)\n` +
      `• 30% Flexi Cap (${formatINR(flexi)}): Parag Parikh Flexi Cap Direct (domestic + global diversification)\n` +
      `• 15% Mid/Small Cap (${formatINR(midSmall)}): Alpha satellite allocation for 7+ yr horizon\n` +
      `• 10% Debt / Gold (${formatINR(debtGold)}): PPF / Arbitrage / Sovereign Gold for volatility cushion\n\n` +
      `Tip: Enable an 8–10% annual SIP step-up as your salary grows.`
    );
  }

  if (q.includes('goal') || q.includes('emergency')) {
    const gap = Math.max(0, summary.efTarget - summary.efCurrent);
    const goalLines = summary.goals
      .slice(0, 4)
      .map((g) => {
        const pct = g.targetAmount > 0 ? Math.round((g.currentAmount / g.targetAmount) * 100) : 0;
        return `• ${g.title}: ${formatINR(g.currentAmount)} / ${formatINR(g.targetAmount)} (${pct}%)`;
      })
      .join('\n');

    return (
      `Goal & Emergency Fund Status:\n\n` +
      `${goalLines}\n\n` +
      `Emergency Fund gap is ${formatINR(gap)} (${formatINR(summary.efCurrent)} of ${formatINR(summary.efTarget)}). Prioritizing this buffer before aggressive mid/small-cap top-ups keeps your plan resilient.`
    );
  }

  const overspentNote =
    summary.overspentCategories.length > 0
      ? `Watchlist: ${summary.overspentCategories.map((o) => `${o.category} (+${formatINR(o.overBy)})`).join(', ')} exceeded budget.`
      : 'All tracked categories are within their monthly limits.';

  return (
    `RupeePilot Snapshot (${summary.activeMonth}):\n` +
    `• Monthly Income: ${formatINR(summary.monthIncome)}\n` +
    `• Total Outflow: ${formatINR(summary.monthExpense)} (SIPs: ${formatINR(summary.monthSip)})\n` +
    `• Effective Savings Rate (incl. SIPs): ${summary.savingsRatePct}%\n` +
    `• Net Ledger Balance: ${formatINR(summary.totalBalance)}\n\n` +
    `${overspentNote} Ask me to "Analyze my spending leaks" or "Suggest a monthly SIP split" for specific next steps.`
  );
}

async function callGeminiIfConfigured(message, summary) {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    return null;
  }

  const model = (process.env.GEMINI_MODEL || 'gemini-2.5-flash').trim();
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const systemContext = [
    'You are RupeePilot, a concise, practical Personal Finance Planning Agent for an Indian user.',
    'Use Indian Rupee formatting (₹, Lakhs, Crores) and Indian context (UPI, SIPs, Nifty 50, PPF, NPS 80CCD(2), Old vs New Tax Regime).',
    'Ground your advice strictly in this live database snapshot:',
    JSON.stringify(summary),
    'Keep responses under 180 words with clear bullet points and exact ₹ numbers.',
  ].join('\n');

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          role: 'user',
          parts: [{ text: `${systemContext}\n\nUser question: ${message}` }],
        },
      ],
      generationConfig: {
        temperature: 0.4,
        maxOutputTokens: 450,
      },
    }),
  });

  if (!response.ok) {
    throw new Error(`Gemini API returned ${response.status}`);
  }

  const data = await response.json();
  const text = data?.candidates?.[0]?.content?.parts
    ?.map((p) => p.text)
    .filter(Boolean)
    .join('\n')
    .trim();

  if (!text) {
    throw new Error('Empty response from Gemini API');
  }

  return {
    reply: text,
    source: 'gemini',
    model,
    usedGemini: true,
  };
}

export async function generateChatResponse(message, db) {
  const summary = summarizeFinancialState(db);

  try {
    const geminiResult = await callGeminiIfConfigured(message, summary);
    if (geminiResult) {
      return geminiResult;
    }
  } catch (err) {
    console.warn('[RupeePilot Agent] Gemini fallback triggered:', err.message);
  }

  return {
    reply: buildLocalFallbackReply(message, summary),
    source: 'fallback',
    isFallback: true,
  };
}
