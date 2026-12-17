/**
 * Generates contextual financial planning advice for RupeePilot AI Agent Chat
 * grounded in Aarav's actual mock financial state.
 */
export function generateAgentReply(userQuery, context) {
  const q = userQuery.toLowerCase();
  const { totalIncome, totalExpenses, totalSIPs, netWorth } = context;

  if (q.includes('swiggy') || q.includes('zomato') || q.includes('food') || q.includes('overspend') || q.includes('cut')) {
    return {
      text: 'Your Food, Swiggy & Zomato spend is ₹13,450 against a ₹9,500 budget (+₹3,950 overspend), mostly from 19 convenience orders averaging ₹708. If you cap delivery to 2 weekends/month and redirect ₹4,000/mo into your UTI Nifty 50 SIP (12% CAGR), that single habit creates ₹9.29 L in 10 years or finishes your Emergency Fund 2.5 months early.',
      highlights: [
        { label: 'Monthly Savings', value: '₹4,000', tone: 'emerald' },
        { label: '10-Yr SIP Value', value: '₹9.29 L', tone: 'emerald' },
        { label: 'Current Food Spend', value: '₹13,450', tone: 'rose' },
      ],
    };
  }

  if (q.includes('tax') || q.includes('80c') || q.includes('nps') || q.includes('regime')) {
    return {
      text: 'At your ₹21.24 L annual package under the New Tax Regime (FY 2026-27), standard deduction (₹75,000) + Employer NPS contribution under Section 80CCD(2) up to 14% of Basic is your cleanest tax lever. Traditional 80C/80D deductions only help if you switch to Old Regime and have HRA + home loan interest > ₹4.25 L.',
      highlights: [
        { label: 'Best Lever', value: '80CCD(2) NPS', tone: 'emerald' },
        { label: 'Std Deduction', value: '₹75,000', tone: 'emerald' },
        { label: 'Tax Regime', value: 'New Regime', tone: 'amber' },
      ],
    };
  }

  if (q.includes('1 cr') || q.includes('crore') || q.includes('fire') || q.includes('retire') || q.includes('step-up')) {
    return {
      text: `Starting from your ₹${(netWorth / 100000).toFixed(2)} L net worth and ₹${(totalSIPs / 1000).toFixed(0)}k/mo SIP at 12.5% expected XIRR: without a step-up, you hit ₹1 Cr in ~7.2 years. Adding a 10% annual SIP step-up drops that to ~5.9 years and takes you to ₹4.50 Cr FIRE corpus before age 47.`,
      highlights: [
        { label: 'Current SIP', value: '₹48,000/mo', tone: 'emerald' },
        { label: '₹1 Cr ETA (10% Step-up)', value: '~5.9 Years', tone: 'emerald' },
        { label: 'Target FIRE', value: '₹4.50 Cr', tone: 'amber' },
      ],
    };
  }

  if (q.includes('emergency') || q.includes('idle') || q.includes('cash') || q.includes('fd')) {
    return {
      text: `You currently have ₹3.85 L in Liquid/FD against a ₹5.10 L 6-month runway target (₹1.25 L gap) and ₹44,150 idle in savings after December SIPs. Moving ₹30,000 today into an auto-sweep FD or Parag Parikh Liquid Fund covers 24% of the gap immediately while earning ~7.1% instead of 3%.`,
      highlights: [
        { label: 'Emergency Gap', value: '₹1,25,000', tone: 'amber' },
        { label: 'Idle Cash Now', value: '₹44,150', tone: 'emerald' },
        { label: 'Runway', value: '4.8 / 6 mos', tone: 'amber' },
      ],
    };
  }

  if (q.includes('house') || q.includes('home') || q.includes('downpayment') || q.includes('car') || q.includes('nexon')) {
    return {
      text: 'Your Bengaluru Home Downpayment goal (₹35.00 L) is 33% funded at ₹11.60 L and on track for Dec 2030. However, your Tata Nexon EV goal (₹14.00 L) is slightly behind pace at ₹12,000/mo—raising its SIP by ₹4,500/mo or routing 40% of your annual bonus closes the Mar 2029 shortfall without touching equity SIPs.',
      highlights: [
        { label: 'Home Goal', value: '33% Funded', tone: 'emerald' },
        { label: 'Car Goal Gap', value: '+₹4,500/mo', tone: 'amber' },
        { label: 'Free Surplus', value: '₹44,150/mo', tone: 'emerald' },
      ],
    };
  }

  const surplus = totalIncome - totalExpenses - totalSIPs;
  return {
    text: `Here is your snapshot: Income ₹${(totalIncome / 1000).toFixed(1)}k, Expenses ₹${(totalExpenses / 1000).toFixed(1)}k, SIPs ₹${(totalSIPs / 1000).toFixed(0)}k, leaving ₹${surplus.toLocaleString('en-IN')} unallocated. My top 2 moves for this week: (1) Trim Swiggy/Zomato overspend (+₹3,950), and (2) Sweep ₹25,000 of idle cash toward your Emergency Fund before month-end.`,
    highlights: [
      { label: 'Surplus Cash', value: `₹${surplus.toLocaleString('en-IN')}`, tone: 'emerald' },
      { label: 'Savings Rate', value: '52.1%', tone: 'emerald' },
      { label: 'Action Alert', value: 'Food Overspend', tone: 'rose' },
    ],
  };
}
