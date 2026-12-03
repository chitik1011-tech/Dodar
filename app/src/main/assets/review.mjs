// Local approximate game-review metrics, intentionally not Chess.com labels.
export function whiteScore(result, turn) {
  if (!result) return null;
  let points = result.scoreType === 'mate'
    ? Math.sign(result.score) * (10000 - Math.min(9000, Math.abs(result.score) * 40))
    : result.score;
  if (!Number.isFinite(points)) return null;
  return turn === 'w' ? points : -points;
}
export function centipawnLoss(before, after, mover) {
  if (!Number.isFinite(before) || !Number.isFinite(after)) return null;
  return Math.max(0, Math.min(2000, mover === 'w' ? before - after : after - before));
}
export function labelForLoss(loss, isSacrifice = false) {
  if (loss === null) return { text: 'Не оценён', css: 'neutral', mark: '·' };
  if (loss <= 18 && isSacrifice) return { text: 'Бриллиант*', css: 'brilliant', mark: '!!' };
  if (loss <= 12) return { text: 'Лучший', css: 'best', mark: '★' };
  if (loss <= 35) return { text: 'Отличный', css: 'great', mark: '!' };
  if (loss <= 75) return { text: 'Хороший', css: 'good', mark: '✓' };
  if (loss <= 155) return { text: 'Неточность', css: 'inaccuracy', mark: '?!' };
  if (loss <= 300) return { text: 'Ошибка', css: 'mistake', mark: '?' };
  return { text: 'Зевок', css: 'blunder', mark: '??' };
}
export function moveAccuracy(loss) {
  if (loss === null || !Number.isFinite(loss)) return null;
  return Math.max(0, Math.min(100, 100 * Math.exp(-loss / 170)));
}
export function averageAccuracy(rows, color) {
  const values = rows
    .filter(row => row.mover === color)
    .map(row => moveAccuracy(row.loss))
    .filter(value => value !== null);
  return values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) : null;
}
export function toPoints(scores, width = 400, height = 100) {
  if (!Array.isArray(scores) || scores.length < 2) return '';
  const xs = Math.max(1, scores.length - 1);
  return scores.map((s, i) => {
    const y = height / 2 - Math.max(-700, Math.min(700, Number(s) || 0)) / 700 * (height / 2 - 7);
    return (i === 0 ? 'M ' : ' L ') + (i * width / xs).toFixed(1) + ' ' + y.toFixed(1);
  }).join('');
}
