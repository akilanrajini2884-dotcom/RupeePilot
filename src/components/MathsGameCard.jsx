import React, { useMemo, useState } from 'react';
import { Calculator, Play, RotateCcw, Trophy, Sparkles, CheckCircle2, XCircle } from 'lucide-react';
import { submitGameScore } from '../api/client';

function makeQuestion() {
  const roll = Math.random();
  if (roll < 0.35) {
    // Quick % savings question
    const income = [1000, 2000, 5000, 10000, 20000, 50000][Math.floor(Math.random() * 6)];
    const pct = [5, 10, 15, 20, 25][Math.floor(Math.random() * 5)];
    const answer = Math.round((income * pct) / 100);
    return { prompt: `What is ${pct}% of ₹${income.toLocaleString('en-IN')}?`, answer, prefix: '₹' };
  }
  if (roll < 0.65) {
    const a = 120 + Math.floor(Math.random() * 480);
    const b = 80 + Math.floor(Math.random() * 320);
    return { prompt: `₹${a} + ₹${b} = ?`, answer: a + b, prefix: '₹' };
  }
  if (roll < 0.85) {
    const monthly = [500, 1000, 1500, 2000, 3000, 5000][Math.floor(Math.random() * 6)];
    const months = [3, 4, 6, 12][Math.floor(Math.random() * 4)];
    return { prompt: `Save ₹${monthly}/mo for ${months} months = ?`, answer: monthly * months, prefix: '₹' };
  }
  const budget = 1000 + Math.floor(Math.random() * 9) * 500;
  const spent = 250 + Math.floor(Math.random() * 10) * 150;
  const realSpent = Math.min(spent, budget - 100);
  return { prompt: `Budget ₹${budget} − Spent ₹${realSpent} = ?`, answer: budget - realSpent, prefix: '₹' };
}

export default function MathsGameCard({ onPointsEarned }) {
  const TOTAL_ROUNDS = 5;
  const [stage, setStage] = useState('idle'); // 'idle' | 'playing' | 'done'
  const [round, setRound] = useState(1);
  const [score, setScore] = useState(0);
  const [question, setQuestion] = useState(() => makeQuestion());
  const [answerInput, setAnswerInput] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [rewardInfo, setRewardInfo] = useState(null);

  const options = useMemo(() => {
    const set = new Set([question.answer]);
    while (set.size < 4) {
      const jitter = (Math.floor(Math.random() * 5) + 1) * (Math.random() < 0.5 ? -1 : 1) * (question.answer >= 1000 ? 100 : 25);
      const val = Math.max(0, question.answer + jitter);
      if (val !== question.answer) set.add(val);
    }
    return Array.from(set).sort(() => Math.random() - 0.5);
  }, [question]);

  const startGame = () => {
    setStage('playing');
    setRound(1);
    setScore(0);
    setFeedback(null);
    setRewardInfo(null);
    setAnswerInput('');
    setQuestion(makeQuestion());
  };

  const finishGame = async (finalScore) => {
    setStage('done');
    if (finalScore > 0) {
      try {
        const res = await submitGameScore(finalScore);
        setRewardInfo(res);
        if (onPointsEarned) onPointsEarned(res);
      } catch {
        setRewardInfo({ awarded: 0, message: 'Could not claim points right now.' });
      }
    }
  };

  const handleAnswer = (val) => {
    if (feedback) return;
    const correct = Number(val) === question.answer;
    const nextScore = correct ? score + 1 : score;
    setScore(nextScore);
    setFeedback(correct ? 'correct' : `wrong:${question.answer}`);

    setTimeout(() => {
      setFeedback(null);
      setAnswerInput('');
      if (round >= TOTAL_ROUNDS) {
        finishGame(nextScore);
      } else {
        setRound((r) => r + 1);
        setQuestion(makeQuestion());
      }
    }, 650);
  };

  return (
    <div className="rounded-3xl bg-rp-surface border border-rp-border shadow-soft p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2.5 rounded-2xl bg-[#FACC15]/15 text-[#FACC15] border border-[#FACC15]/30">
            <Calculator className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-rp-text">Quick Money Maths Game</h3>
            <p className="text-xs text-rp-muted">
              5 fast mental-math rounds · Earn +3 pts per right answer!
            </p>
          </div>
        </div>
        {stage === 'playing' && (
          <span className="px-3 py-1 rounded-full bg-rp-alt border border-rp-border text-xs font-bold text-rp-text">
            Q {round}/{TOTAL_ROUNDS} · Score {score}
          </span>
        )}
      </div>

      {stage === 'idle' && (
        <div className="rounded-2xl bg-rp-alt border border-rp-border p-6 text-center space-y-3">
          <Sparkles className="w-8 h-8 text-[#6B7AFF] mx-auto" />
          <p className="text-sm font-semibold text-rp-text">
            Sharpen your rupee instincts &amp; stack bonus reward points!
          </p>
          <button
            type="button"
            onClick={startGame}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#5264FF] hover:bg-[#4355EE] text-white text-xs font-bold shadow-pill transition-colors"
          >
            <Play className="w-4 h-4" /> Start Mini-Game
          </button>
        </div>
      )}

      {stage === 'playing' && (
        <div className="rounded-2xl bg-rp-alt border border-rp-border p-5 space-y-4">
          <p className="text-lg font-extrabold text-rp-text text-center">{question.prompt}</p>

          <div className="grid grid-cols-2 gap-2.5">
            {options.map((opt) => (
              <button
                key={opt}
                type="button"
                disabled={Boolean(feedback)}
                onClick={() => handleAnswer(opt)}
                className={`py-3 rounded-2xl border text-sm font-extrabold transition-all ${
                  feedback === 'correct' && opt === question.answer
                    ? 'bg-[#4ADE80]/20 border-[#4ADE80] text-rp-green'
                    : feedback?.startsWith('wrong') && opt === question.answer
                    ? 'bg-[#4ADE80]/15 border-[#4ADE80]/50 text-rp-green'
                    : 'bg-rp-surface border-rp-border hover:border-[#5264FF] text-rp-text'
                }`}
              >
                {question.prefix}{opt.toLocaleString('en-IN')}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (answerInput !== '') handleAnswer(answerInput);
            }}
            className="flex gap-2"
          >
            <input
              type="number"
              value={answerInput}
              onChange={(e) => setAnswerInput(e.target.value)}
              placeholder="Or type answer..."
              className="flex-1 rounded-full bg-rp-input border border-rp-borderStrong px-4 py-2 text-xs text-rp-text focus:outline-none focus:border-[#5264FF]"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-full bg-[#5264FF] text-white text-xs font-bold"
            >
              Check
            </button>
          </form>

          {feedback && (
            <div className="flex items-center justify-center gap-1.5 text-xs font-bold">
              {feedback === 'correct' ? (
                <span className="text-rp-green inline-flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4" /> Spot on! +3 pts
                </span>
              ) : (
                <span className="text-rp-coral inline-flex items-center gap-1">
                  <XCircle className="w-4 h-4" /> Answer was ₹{Number(feedback.split(':')[1]).toLocaleString('en-IN')}
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {stage === 'done' && (
        <div className="rounded-2xl bg-rp-alt border border-rp-border p-6 text-center space-y-3">
          <Trophy className="w-9 h-9 text-[#FACC15] mx-auto" />
          <p className="text-lg font-extrabold text-rp-text">
            Round Complete! {score} / {TOTAL_ROUNDS}
          </p>
          <p className="text-xs text-rp-muted">
            {rewardInfo?.awarded > 0
              ? `Awesome! You earned +${rewardInfo.awarded} bonus points (Total: ${rewardInfo.points} pts).`
              : rewardInfo?.message || 'Play again to sharpen your money maths!'}
          </p>
          <button
            type="button"
            onClick={startGame}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#5264FF] hover:bg-[#4355EE] text-white text-xs font-bold shadow-pill"
          >
            <RotateCcw className="w-4 h-4" /> Play Again
          </button>
        </div>
      )}
    </div>
  );
}
