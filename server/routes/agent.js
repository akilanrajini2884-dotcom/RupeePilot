import express from 'express';
import Transaction, { serializeTransaction } from '../models/Transaction.js';
import Goal from '../models/Goal.js';
import { requireAuth } from '../middleware/auth.js';
import {
  generateChatResponse,
  parseReceiptImage,
  parseVoiceToTransaction,
} from '../agent.js';
import { getCycleMetaForDate, syncCycleSnapshot } from '../utils/cycle.js';
import { awardPoints, recordDailyCheckIn } from '../utils/rewards.js';

const router = express.Router();
router.use(requireAuth);

// POST /api/agent/chat
router.post('/chat', async (req, res) => {
  try {
    const message = String(req.body?.message || '').trim();
    if (!message) {
      return res.status(400).json({ error: 'Message is required.' });
    }

    const history = Array.isArray(req.body?.history) ? req.body.history : [];
    const language = String(req.body?.language || req.user.language || 'en');

    const [transactions, goals] = await Promise.all([
      Transaction.find({ userId: req.userId }).sort({ date: -1 }).limit(120).lean(),
      Goal.find({ userId: req.userId }).lean(),
    ]);

    const userContext = {
      userName: req.user.name,
      salaryDay: req.user.salaryDay || 1,
      budget: req.user.budget || {},
      goals,
      transactions,
    };

    const result = await generateChatResponse(message, userContext, history, language);
    res.json(result);
  } catch (err) {
    console.error('[Agent Chat]', err);
    res.status(500).json({ error: 'AI agent failed to respond.', details: err.message });
  }
});

// POST /api/agent/voice-parse — Convert voice transcript to structured transaction (+ optional autoSave)
router.post('/voice-parse', async (req, res) => {
  try {
    const transcript = String(req.body?.transcript || '').trim();
    if (!transcript) {
      return res.status(400).json({ error: 'Voice transcript is required.' });
    }
    const language = String(req.body?.language || req.user.language || 'en');
    const autoSave = Boolean(req.body?.autoSave);

    const parsed = await parseVoiceToTransaction(transcript, language);

    if (autoSave && parsed.amount > 0) {
      const signedAmount =
        parsed.type === 'expense' ? -Math.abs(parsed.amount) : Math.abs(parsed.amount);
      const cycleMeta = getCycleMetaForDate(parsed.date, req.user.salaryDay || 1);

      const created = await Transaction.create({
        userId: req.userId,
        date: parsed.date,
        cycleKey: cycleMeta.cycleKey,
        description: parsed.description,
        amount: signedAmount,
        type: parsed.type,
        category: parsed.category,
        subCategory: parsed.subCategory || '',
        mode: parsed.mode || 'Voice',
        source: 'voice',
        isMaintenance: Boolean(parsed.isMaintenance),
        isEmi: Boolean(parsed.isEmi),
      });

      await Promise.all([
        syncCycleSnapshot(req.userId, cycleMeta.cycleKey, req.user.salaryDay || 1),
        awardPoints(req.userId, 10, `Voice logged: ${parsed.description.slice(0, 40)}`, 'voice'),
        recordDailyCheckIn(req.userId),
      ]);

      return res.status(201).json({ parsed, saved: serializeTransaction(created) });
    }

    res.json({ parsed, saved: null });
  } catch (err) {
    console.error('[Voice Parse]', err);
    res.status(500).json({ error: 'Voice parsing failed.', details: err.message });
  }
});

// POST /api/agent/receipt-parse — Gemini Vision OCR for bills & screenshots
router.post('/receipt-parse', async (req, res) => {
  try {
    const imageBase64 = String(req.body?.imageBase64 || req.body?.image || '');
    const mimeType = String(req.body?.mimeType || 'image/jpeg');
    const language = String(req.body?.language || req.user.language || 'en');
    const autoSave = Boolean(req.body?.autoSave);

    if (!imageBase64) {
      return res.status(400).json({ error: 'Please upload a receipt or bill image.' });
    }

    const parsed = await parseReceiptImage(imageBase64, mimeType, language);

    if (autoSave && parsed.amount > 0) {
      const signedAmount =
        parsed.type === 'expense' ? -Math.abs(parsed.amount) : Math.abs(parsed.amount);
      const cycleMeta = getCycleMetaForDate(parsed.date, req.user.salaryDay || 1);

      const created = await Transaction.create({
        userId: req.userId,
        date: parsed.date,
        cycleKey: cycleMeta.cycleKey,
        description: parsed.description,
        amount: signedAmount,
        type: parsed.type,
        category: parsed.category,
        subCategory: parsed.subCategory || '',
        mode: parsed.mode || 'UPI',
        source: 'image',
        isMaintenance: Boolean(parsed.isMaintenance),
        isEmi: Boolean(parsed.isEmi),
      });

      await Promise.all([
        syncCycleSnapshot(req.userId, cycleMeta.cycleKey, req.user.salaryDay || 1),
        awardPoints(req.userId, 10, `Receipt scanned: ${parsed.description.slice(0, 40)}`, 'receipt'),
        recordDailyCheckIn(req.userId),
      ]);

      return res.status(201).json({ parsed, saved: serializeTransaction(created) });
    }

    res.json({ parsed, saved: null });
  } catch (err) {
    console.error('[Receipt Parse]', err);
    res.status(500).json({ error: err.message || 'Receipt extraction failed.' });
  }
});

export default router;
