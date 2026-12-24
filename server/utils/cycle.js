import MonthlyCycle from '../models/MonthlyCycle.js';
import Transaction from '../models/Transaction.js';
import User from '../models/User.js';

export const DEDICATED_GROUPS = [
  'Family',
  'Friends',
  'Workplace',
  'Food',
  'Vehicle',
  'Education',
  'Marriage',
  'Others',
];

export function clampSalaryDay(value) {
  const n = Math.round(Number(value) || 1);
  return Math.min(28, Math.max(1, n));
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

function formatIso(year, month1, day) {
  return `${year}-${pad2(month1)}-${pad2(day)}`;
}

function daysInMonth(year, month1) {
  return new Date(year, month1, 0).getDate();
}

/**
 * Given a transaction date (YYYY-MM-DD) and a user's salaryDay (1-28),
 * return the salary cycle metadata: cycleKey (YYYY-MM), startDate, endDate, slotIndex (0..11).
 */
export function getCycleMetaForDate(dateStr, salaryDay = 1) {
  const sDay = clampSalaryDay(salaryDay);
  const clean = String(dateStr || '').slice(0, 10);
  const parts = clean.split('-').map(Number);

  let y;
  let m;
  let d;
  if (parts.length === 3 && !parts.some(Number.isNaN)) {
    [y, m, d] = parts;
  } else {
    const now = new Date();
    y = now.getFullYear();
    m = now.getMonth() + 1;
    d = now.getDate();
  }

  let startY = y;
  let startM = m;
  if (d < sDay) {
    startM -= 1;
    if (startM === 0) {
      startM = 12;
      startY -= 1;
    }
  }

  let endY = startY;
  let endM = startM + 1;
  let endD;
  if (sDay === 1) {
    endD = daysInMonth(startY, startM);
  } else {
    if (endM === 13) {
      endM = 1;
      endY += 1;
    }
    endD = sDay - 1;
  }

  const cycleKey = `${startY}-${pad2(startM)}`;
  const startDate = formatIso(startY, startM, sDay);
  const endDate = sDay === 1 ? formatIso(startY, startM, endD) : formatIso(endY, endM, endD);
  const slotIndex = (startM - 1) % 12;

  return { cycleKey, startDate, endDate, slotIndex, salaryDay: sDay, year: startY, month: startM };
}

/**
 * Normalize any user category into our dedicated analysis buckets.
 */
export function mapToDedicatedGroup(category = '', description = '', isMaintenance = false) {
  const c = `${category} ${description}`.toLowerCase();
  if (isMaintenance || c.includes('vehicle') || c.includes('petrol') || c.includes('fuel') || c.includes('diesel') || c.includes('bike') || c.includes('car ') || c.includes('service') || c.includes('oil change') || c.includes('toll') || c.includes('parking') || c.includes('tyre')) {
    return 'Vehicle';
  }
  if (c.includes('family') || c.includes('parent') || c.includes('mom') || c.includes('dad') || c.includes('home') || c.includes('household')) {
    return 'Family';
  }
  if (c.includes('friend') || c.includes('splitwise') || c.includes('hangout') || c.includes('party') || c.includes('outing') || c.includes('gift')) {
    return 'Friends';
  }
  if (c.includes('workplace') || c.includes('office') || c.includes('commute') || c.includes('laptop') || c.includes('work') || c.includes('cowork')) {
    return 'Workplace';
  }
  if (c.includes('food') || c.includes('swiggy') || c.includes('zomato') || c.includes('restaurant') || c.includes('chai') || c.includes('coffee') || c.includes('dinner') || c.includes('lunch') || c.includes('breakfast') || c.includes('grocer') || c.includes('blinkit') || c.includes('zepto')) {
    return 'Food';
  }
  if (c.includes('education') || c.includes('school') || c.includes('college') || c.includes('tuition') || c.includes('course') || c.includes('fee') || c.includes('book') || c.includes('study')) {
    return 'Education';
  }
  if (c.includes('marriage') || c.includes('wedding') || c.includes('engagement') || c.includes('bridal')) {
    return 'Marriage';
  }
  return 'Others';
}

export function isVehicleMaintenance(txn) {
  if (txn.isMaintenance) return true;
  const hay = `${txn.category || ''} ${txn.subCategory || ''} ${txn.description || ''}`.toLowerCase();
  return (
    hay.includes('maintenance') ||
    hay.includes('service') ||
    hay.includes('repair') ||
    hay.includes('tyre') ||
    hay.includes('oil') ||
    hay.includes('brake') ||
    hay.includes('mechanic') ||
    hay.includes('insurance')
  );
}

export function isEmiTransaction(txn) {
  if (txn.isEmi) return true;
  const hay = `${txn.category || ''} ${txn.subCategory || ''} ${txn.description || ''}`.toLowerCase();
  return hay.includes('emi') || hay.includes('loan repayment') || hay.includes('installment');
}

/**
 * Recompute & atomically upsert a single MonthlyCycle slot for a user.
 */
export async function syncCycleSnapshot(userId, cycleKey, salaryDay = 1) {
  const sDay = clampSalaryDay(salaryDay);
  const [yStr, mStr] = String(cycleKey).split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  if (!y || !m) return null;

  const meta = getCycleMetaForDate(formatIso(y, m, sDay), sDay);

  // Slots are a 12-month ring keyed by month. A transaction older than the active window
  // (or future-dated) would otherwise overwrite the current year's snapshot for that slot.
  const inWindow = getLast12CycleMetas(sDay).some((c) => c.cycleKey === meta.cycleKey);
  if (!inWindow) return null;

  const txns = await Transaction.find({ userId, cycleKey: meta.cycleKey }).lean();

  let income = 0;
  let spending = 0;
  let emi = 0;
  const categoryBreakdown = {};
  const vehicleBreakdown = {
    total: 0,
    fuel: 0,
    maintenance: 0,
    insurance: 0,
    other: 0,
  };

  let maxSpendItem = null;

  for (const t of txns) {
    const amt = Number(t.amount) || 0;
    if (amt >= 0) {
      income += amt;
    } else {
      const abs = Math.abs(amt);
      spending += abs;

      const cat = t.category || 'Others';
      categoryBreakdown[cat] = (categoryBreakdown[cat] || 0) + abs;

      if (isEmiTransaction(t)) {
        emi += abs;
      }

      if (!maxSpendItem || abs > maxSpendItem.amount) {
        maxSpendItem = {
          id: String(t._id),
          description: t.description,
          category: cat,
          amount: abs,
          date: t.date,
        };
      }

      const grp = mapToDedicatedGroup(cat, t.description, t.isMaintenance);
      if (grp === 'Vehicle') {
        vehicleBreakdown.total += abs;
        const hay = `${t.subCategory || ''} ${t.description || ''}`.toLowerCase();
        if (hay.includes('petrol') || hay.includes('fuel') || hay.includes('diesel') || hay.includes('cng')) {
          vehicleBreakdown.fuel += abs;
        } else if (hay.includes('insurance')) {
          vehicleBreakdown.insurance += abs;
        } else if (isVehicleMaintenance(t)) {
          vehicleBreakdown.maintenance += abs;
        } else {
          vehicleBreakdown.other += abs;
        }
      }
    }
  }

  let maxSpendCategory = '';
  let maxSpendAmount = 0;
  for (const [cat, total] of Object.entries(categoryBreakdown)) {
    if (total > maxSpendAmount) {
      maxSpendAmount = total;
      maxSpendCategory = cat;
    }
  }

  const savings = income - spending;
  const spendingPct = income > 0 ? Number(((spending / income) * 100).toFixed(1)) : 0;
  const savingsPct = income > 0 ? Number(((Math.max(0, savings) / income) * 100).toFixed(1)) : 0;

  return MonthlyCycle.findOneAndUpdate(
    { userId, slotIndex: meta.slotIndex },
    {
      $set: {
        cycleKey: meta.cycleKey,
        startDate: meta.startDate,
        endDate: meta.endDate,
        salaryDay: sDay,
        income: Math.round(income),
        spending: Math.round(spending),
        emi: Math.round(emi),
        savings: Math.round(savings),
        spendingPct,
        savingsPct,
        maxSpendCategory,
        maxSpendAmount: Math.round(maxSpendAmount),
        maxSpendItem,
        categoryBreakdown,
        vehicleBreakdown,
      },
    },
    { upsert: true, new: true }
  ).lean();
}

/**
 * Generate the ordered list of the latest 12 salary cycles ending at today's active cycle.
 */
export function getLast12CycleMetas(salaryDay = 1) {
  const sDay = clampSalaryDay(salaryDay);
  const nowIso = new Date().toISOString().slice(0, 10);
  const active = getCycleMetaForDate(nowIso, sDay);
  const list = [];

  for (let i = 11; i >= 0; i--) {
    let m = active.month - i;
    let y = active.year;
    while (m <= 0) {
      m += 12;
      y -= 1;
    }
    list.push(getCycleMetaForDate(formatIso(y, m, sDay), sDay));
  }

  return list;
}

/**
 * Rebuild all transaction cycleKeys and refresh the 12-month looping MonthlyCycle slots
 * when a user updates their salaryDay.
 */
export async function rebuildUserCycles(userId, salaryDay) {
  const sDay = clampSalaryDay(salaryDay);
  await User.findByIdAndUpdate(userId, { $set: { salaryDay: sDay } });

  const txns = await Transaction.find({ userId }).select('_id date cycleKey').lean();
  const bulkOps = [];
  const touchedCycles = new Set();

  for (const t of txns) {
    const meta = getCycleMetaForDate(t.date, sDay);
    touchedCycles.add(meta.cycleKey);
    if (t.cycleKey !== meta.cycleKey) {
      bulkOps.push({
        updateOne: {
          filter: { _id: t._id, userId },
          update: { $set: { cycleKey: meta.cycleKey } },
        },
      });
    }
  }

  if (bulkOps.length > 0) {
    await Transaction.bulkWrite(bulkOps);
  }

  const last12 = getLast12CycleMetas(sDay);
  const activeSet = new Set(last12.map((m) => m.cycleKey));

  // Clear old slots and rebuild the 12 active looping slots cleanly
  await MonthlyCycle.deleteMany({ userId });
  await Promise.all(
    last12.map(async (meta) => {
      if (activeSet.has(meta.cycleKey)) {
        await syncCycleSnapshot(userId, meta.cycleKey, sDay);
      }
    })
  );

  return last12[last12.length - 1];
}

/**
 * Compute detailed analytics payload for a requested cycleKey (or active cycle).
 */
export async function buildAnalyticsResponse(user, requestedCycleKey = null) {
  const sDay = clampSalaryDay(user.salaryDay || 1);
  const last12Metas = getLast12CycleMetas(sDay);
  const activeMeta = last12Metas[last12Metas.length - 1];
  const selectedKey = requestedCycleKey || activeMeta.cycleKey;
  const selectedMeta = last12Metas.find((m) => m.cycleKey === selectedKey) || activeMeta;

  // Fetch existing 12-slot snapshots in one query
  const storedSnapshots = await MonthlyCycle.find({ userId: user._id }).lean();
  const snapByKey = new Map(storedSnapshots.map((s) => [s.cycleKey, s]));

  // Build ordered 12-month bar chart series
  const cycles = last12Metas.map((meta) => {
    const snap = snapByKey.get(meta.cycleKey);
    const labelDate = new Date(meta.year, meta.month - 1, 1);
    const label = labelDate.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
    return {
      cycleKey: meta.cycleKey,
      slotIndex: meta.slotIndex,
      label,
      startDate: meta.startDate,
      endDate: meta.endDate,
      salaryDay: sDay,
      income: snap?.income || 0,
      spending: snap?.spending || 0,
      emi: snap?.emi || 0,
      savings: snap?.savings || 0,
      spendingPct: snap?.spendingPct || 0,
      savingsPct: snap?.savingsPct || 0,
      maxSpendCategory: snap?.maxSpendCategory || '',
      maxSpendAmount: snap?.maxSpendAmount || 0,
    };
  });

  // Compute live dedicated breakdowns for the selected cycle
  const txns = await Transaction.find({ userId: user._id, cycleKey: selectedMeta.cycleKey })
    .sort({ date: -1 })
    .lean();

  let income = 0;
  let spending = 0;
  let emi = 0;
  let maxSpendItem = null;
  const rawCategoryTotals = {};
  const groupTotals = {
    Family: 0,
    Friends: 0,
    Workplace: 0,
    Food: 0,
    Vehicle: 0,
    Education: 0,
    Marriage: 0,
    Others: 0,
  };
  const vehicle = {
    total: 0,
    fuel: 0,
    maintenance: 0,
    insurance: 0,
    other: 0,
    entries: [],
  };

  for (const t of txns) {
    const amt = Number(t.amount) || 0;
    if (amt >= 0) {
      income += amt;
      continue;
    }

    const abs = Math.abs(amt);
    spending += abs;

    const cat = t.category || 'Others';
    rawCategoryTotals[cat] = (rawCategoryTotals[cat] || 0) + abs;

    if (isEmiTransaction(t)) emi += abs;

    if (!maxSpendItem || abs > maxSpendItem.amount) {
      maxSpendItem = {
        id: String(t._id),
        description: t.description,
        category: cat,
        amount: abs,
        date: t.date,
      };
    }

    const grp = mapToDedicatedGroup(cat, t.description, t.isMaintenance);
    groupTotals[grp] = (groupTotals[grp] || 0) + abs;

    if (grp === 'Vehicle') {
      vehicle.total += abs;
      const hay = `${t.subCategory || ''} ${t.description || ''}`.toLowerCase();
      const entry = {
        id: String(t._id),
        date: t.date,
        description: t.description,
        amount: abs,
        isMaintenance: isVehicleMaintenance(t),
        subCategory: t.subCategory || (isVehicleMaintenance(t) ? 'Maintenance' : 'Fuel/Travel'),
      };
      vehicle.entries.push(entry);

      if (hay.includes('petrol') || hay.includes('fuel') || hay.includes('diesel') || hay.includes('cng')) {
        vehicle.fuel += abs;
      } else if (hay.includes('insurance')) {
        vehicle.insurance += abs;
      } else if (entry.isMaintenance) {
        vehicle.maintenance += abs;
      } else {
        vehicle.other += abs;
      }
    }
  }

  let maxSpendCategory = '';
  let maxSpendCategoryAmount = 0;
  for (const [cat, total] of Object.entries(rawCategoryTotals)) {
    if (total > maxSpendCategoryAmount) {
      maxSpendCategoryAmount = total;
      maxSpendCategory = cat;
    }
  }

  // Fallback EMI to configured monthlyEmi budget if no EMI transaction logged yet
  const effectiveEmi = emi > 0 ? emi : Number(user.budget?.monthlyEmi || 0);
  const savings = income - spending;
  const spendingPct = income > 0 ? Number(((spending / income) * 100).toFixed(1)) : 0;
  const savingsPct = income > 0 ? Number(((Math.max(0, savings) / income) * 100).toFixed(1)) : 0;
  const emiPct = income > 0 ? Number(((effectiveEmi / income) * 100).toFixed(1)) : 0;

  return {
    salaryDay: sDay,
    activeCycleKey: activeMeta.cycleKey,
    selectedCycle: {
      cycleKey: selectedMeta.cycleKey,
      startDate: selectedMeta.startDate,
      endDate: selectedMeta.endDate,
      income: Math.round(income),
      spending: Math.round(spending),
      emi: Math.round(effectiveEmi),
      savings: Math.round(savings),
      spendingPct,
      savingsPct,
      emiPct,
      maxSpendCategory,
      maxSpendCategoryAmount: Math.round(maxSpendCategoryAmount),
      maxSpendItem,
      rawCategoryTotals,
      groupTotals,
      vehicle,
      transactionCount: txns.length,
    },
    cycles,
  };
}
