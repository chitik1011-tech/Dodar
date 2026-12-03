// GPL-3.0-or-later. Offline, independent approximations: NOT Chess.com ratings.
export const REVIEW_CATEGORIES = Object.freeze([
  { css:'brilliant', text:'Блестящий', mark:'!!' },
  { css:'great', text:'Выдающийся', mark:'!' },
  { css:'best', text:'Лучший', mark:'★' },
  { css:'excellent', text:'Отличный', mark:'✓' },
  { css:'good', text:'Хороший', mark:'+' },
  { css:'inaccuracy', text:'Неточность', mark:'?!' },
  { css:'mistake', text:'Ошибка', mark:'?' },
  { css:'miss', text:'Упущенная возможность', mark:'×' },
  { css:'blunder', text:'Зевок', mark:'??' }
]);
const LABELS = Object.fromEntries(REVIEW_CATEGORIES.map(item => [item.css, item]));
const label = key => LABELS[key] || { css:'neutral', text:'Без оценки', mark:'·' };

export function whiteScore(result, turn) {
  if (!result || !Number.isFinite(result.score)) return null;
  let points = result.scoreType === 'mate'
    ? (result.score === 0 ? -10000 :
       Math.sign(result.score) * (10000 - Math.min(9000, Math.abs(result.score) * 40)))
    : result.score;
  if (!Number.isFinite(points)) return null;
  return turn === 'w' ? points : -points;
}
export function centipawnLoss(before, after, mover) {
  if (!Number.isFinite(before) || !Number.isFinite(after)) return null;
  return Math.max(0, Math.min(2000, mover === 'w' ? before - after : after - before));
}

// Expected score for a position from White's point of view. We do not use
// Chess.com's proprietary, rating-dependent Expected Points Model.
export function expectedPoints(score) {
  if (!Number.isFinite(score)) return null;
  return 1 / (1 + Math.exp(-score / 190));
}
export function expectedLoss(before, after, mover) {
  if(!Number.isFinite(before)||!Number.isFinite(after))return null;
  const b = expectedPoints(mover === 'w' ? before : -before);
  const a = expectedPoints(mover === 'w' ? after : -after);
  return b === null || a === null ? null : Math.max(0, b - a);
}
export function classifyMove({
  before, after, mover, move, bestMove,
  sacrifice = false, secondBest = null
}) {
  const loss = centipawnLoss(before, after, mover);
  const chanceLoss = expectedLoss(before, after, mover);
  if (loss === null || chanceLoss === null)
    return { label:label('neutral'), loss:null, expectedLoss:null, exactBest:false };
  const actual = move ? move.from + move.to + (move.promotion || '') : '';
  const exactBest = Boolean(bestMove && actual === bestMove);
  const beforeChance = expectedPoints(mover === 'w' ? before : -before);
  const afterChance = expectedPoints(mover === 'w' ? after : -after);
  const secondChance = Number.isFinite(secondBest) ? expectedPoints(mover === 'w' ? secondBest : -secondBest) : null;
  const uniqueGoodMove = exactBest && secondChance !== null &&
    beforeChance < .88 && afterChance - secondChance > .12;
  let kind;
  if (sacrifice && chanceLoss <= .015 && afterChance >= .34 &&
      beforeChance <= .87 && (exactBest || loss <= 12)) kind = 'brilliant';
  else if (uniqueGoodMove) kind = 'great';
  else if (exactBest) kind = 'best';
  else if (chanceLoss <= .02 && loss <= 30) kind = 'excellent';
  else if (beforeChance >= .72 && afterChance < .62 &&
      chanceLoss >= .10) kind = 'miss';
  else if (chanceLoss >= .20 || loss >= 350) kind = 'blunder';
  else if (chanceLoss >= .10 || loss >= 170) kind = 'mistake';
  else if (chanceLoss >= .05 || loss >= 80) kind = 'inaccuracy';
  else kind = 'good';
  return { label:label(kind), loss, expectedLoss:chanceLoss, exactBest };
}

// Backwards-compatible, centipawn-only fallback for partial analysis.
export function labelForLoss(loss, isSacrifice = false) {
  if (!Number.isFinite(loss)) return label('neutral');
  if (loss <= 18 && isSacrifice) return label('brilliant');
  if (loss <= 12) return label('best');
  if (loss <= 35) return label('excellent');
  if (loss <= 75) return label('good');
  if (loss <= 155) return label('inaccuracy');
  if (loss <= 300) return label('mistake');
  return label('blunder');
}
// Independent conservative metric. Combining expected-score and centipawn
// quality avoids giving nearly 100% to a major material loss merely because
// a side was already winning or losing. Forced single legal moves are excluded.
export function moveAccuracy(loss, fromExpectedPoints = false) {
  if (!Number.isFinite(loss)) return null;
  return Math.max(0,Math.min(100,fromExpectedPoints
    ? 103.1668*Math.exp(-4.354*Math.max(0,loss))-3.1669
    : 100*Math.exp(-Math.max(0,loss)/145)));
}
export function rowAccuracy(row) {
  if(row.forced)return null;
  if(row.exactBest)return 100;
  const cp=moveAccuracy(row.loss);
  const win=moveAccuracy(row.expectedLoss,true);
  if(cp===null)return win;
  if(win===null)return cp;
  return Math.min(win,cp);
}
export function averageAccuracy(rows, color) {
  const values=rows.filter(row=>row.mover===color).map(rowAccuracy)
    .filter(Number.isFinite);
  if(!values.length)return null;
  const mean=values.reduce((sum,v)=>sum+v,0)/values.length;
  const harmonic=values.length/values.reduce((sum,v)=>sum+1/Math.max(1,v),0);
  return Math.round((mean+harmonic)/2);
}
export function countMoves(rows, color) {
  const totals = Object.fromEntries(REVIEW_CATEGORIES.map(item => [item.css, 0]));
  for (const row of rows)
    if (row.mover === color && row.label && row.label.css in totals)
      totals[row.label.css]++;
  return totals;
}
export function keyMoments(rows) {
  return rows.flatMap((row, i) =>
    ['brilliant','great','inaccuracy','mistake','blunder','miss'].includes(row.label?.css) ? [i + 1] : []);
}
export function explanationFor(row, move, bestSan) {
  if (!row) return 'Идёт оценка этого хода.';
  const description = {
    brilliant: 'Сильная жертва материала, сохраняющая хорошие шансы.',
    great: 'Важное решение: другие варианты значительно хуже.',
    best: 'Первый выбор Stockfish в этой позиции.',
    excellent: 'Очень близко к лучшему продолжению.',
    good: 'Нормальный ход, но у движка был вариант точнее.',
    inaccuracy: 'Небольшая потеря преимущества или ухудшение позиции.',
    mistake: 'Этот ход заметно ухудшил твою позицию.',
    miss: 'Упущен шанс воспользоваться ошибкой соперника.',
    blunder: 'Серьёзная ошибка, существенно меняющая оценку партии.',
    neutral: 'Пока недостаточно данных для оценки.'
  };
  const key = row.label?.css || 'neutral';
  const base = description[key] || description.neutral;
  return bestSan && !row.exactBest && move?.san !== bestSan
    ? base + ' Вместо этого лучше: ' + bestSan + '.'
    : base;
}
export function toPoints(scores, width = 400, height = 100) {
  if (!Array.isArray(scores) || scores.length < 2) return '';
  const xs = Math.max(1, scores.length - 1);
  return scores.map((s, i) => {
    const y = height / 2 - Math.max(-700, Math.min(700, Number(s) || 0)) / 700 * (height / 2 - 7);
    return (i === 0 ? 'M ' : ' L ') + (i * width / xs).toFixed(1) + ' ' + y.toFixed(1);
  }).join('');
}
