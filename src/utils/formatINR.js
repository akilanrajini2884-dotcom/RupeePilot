/**
 * Format a number into Indian Rupee currency string (e.g., ₹1,25,000).
 */
export function formatINR(amount, { showDecimals = false, showSign = false } = {}) {
  const num = Number(amount) || 0;
  const abs = Math.abs(num);
  const formatted = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(abs);

  if (num < 0) return `-${formatted}`;
  if (showSign && num > 0) return `+${formatted}`;
  return formatted;
}

/**
 * Format large INR amounts into Lakhs (L) or Crores (Cr).
 * Examples: 145000 -> ₹1.45 L, 24300000 -> ₹2.43 Cr, 48500 -> ₹48,500
 */
export function formatCompactINR(amount, { decimals = 2 } = {}) {
  const num = Number(amount) || 0;
  const sign = num < 0 ? '-' : '';
  const abs = Math.abs(num);

  if (abs >= 10000000) {
    return `${sign}₹${(abs / 10000000).toFixed(decimals)} Cr`;
  }
  if (abs >= 100000) {
    return `${sign}₹${(abs / 100000).toFixed(decimals)} L`;
  }
  if (abs >= 1000) {
    return `${sign}₹${(abs / 1000).toFixed(abs >= 10000 ? 1 : 1)}k`;
  }
  return formatINR(num);
}

/**
 * Future value of monthly SIP with annual step-up percentage.
 */
export function simulateWealthTrajectory({
  startingCorpus,
  monthlySIP,
  annualStepUpPct,
  annualReturnPct,
  years,
  lumpSumYear1 = 0,
}) {
  const points = [];
  let corpus = startingCorpus + lumpSumYear1;
  let totalInvested = startingCorpus + lumpSumYear1;
  let currentMonthlySIP = monthlySIP;
  const monthlyRate = annualReturnPct / 100 / 12;

  points.push({
    year: 0,
    label: 'Now',
    corpus: Math.round(corpus),
    invested: Math.round(totalInvested),
  });

  for (let y = 1; y <= years; y++) {
    for (let m = 0; m < 12; m++) {
      corpus = (corpus + currentMonthlySIP) * (1 + monthlyRate);
      totalInvested += currentMonthlySIP;
    }
    points.push({
      year: y,
      label: `Yr ${y}`,
      corpus: Math.round(corpus),
      invested: Math.round(totalInvested),
    });
    currentMonthlySIP = currentMonthlySIP * (1 + annualStepUpPct / 100);
  }

  return points;
}

/**
 * Calculate monthly EMI, total payment, and total interest for an Indian loan.
 */
export function calculateEMI(principal, annualRatePct, tenureYears) {
  const P = Number(principal) || 0;
  const months = Math.max(1, Math.round((Number(tenureYears) || 1) * 12));
  const r = (Number(annualRatePct) || 0) / 12 / 100;

  if (P <= 0) {
    return { emi: 0, totalPayment: 0, totalInterest: 0, months };
  }

  if (r === 0) {
    const emi = Math.round(P / months);
    return { emi, totalPayment: P, totalInterest: 0, months };
  }

  const factor = Math.pow(1 + r, months);
  const emi = Math.round((P * r * factor) / (factor - 1));
  const totalPayment = emi * months;
  const totalInterest = Math.max(0, totalPayment - P);

  return { emi, totalPayment, totalInterest, months };
}
