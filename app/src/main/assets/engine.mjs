// GPL-3.0-or-later. Thin UCI wrapper around the bundled Stockfish WASM worker.
export class LocalEngine {
  constructor() {
    this.worker = null;
    this.version = null;
    this.startup = null;
    this.waiters = [];
    this.active = null;
    this.queue = Promise.resolve();
    this.status = 'Не запущен';
    this.onStatus = () => {};
  }

  updateStatus(message) {
    this.status = message;
    this.onStatus(message);
  }

  async boot(version) {
    if (this.version === version && this.worker && this.startup) {
      return this.startup;
    }
    this.close();
    this.version = version;
    const url = new URL(
      './engine/sf' + version + '/stockfish-' + version + '-lite-single.js',
      import.meta.url
    );
    this.updateStatus('Загружаю Stockfish ' + version + '…');
    try {
      this.worker = new Worker(url.href);
    } catch (error) {
      this.updateStatus('Движок не запустился');
      throw error;
    }
    this.worker.onmessage = event => {
      const data = typeof event.data === 'string' ? event.data : String(event.data);
      for (const line of data.split(/\r?\n/)) this.handle(line.trim());
    };
    this.worker.onerror = event => {
      const error = new Error(event.message || 'Ошибка WASM Worker');
      this.updateStatus(error.message);
      if (this.active) this.finish(error);
      for (const wait of this.waiters.splice(0)) {
        clearTimeout(wait.timer);
        wait.reject(error);
      }
    };
    this.startup = (async () => {
      const uci = this.waitFor('uciok', 35000);
      this.send('uci');
      await uci;
      const ready = this.waitFor('readyok', 35000);
      this.send('isready');
      await ready;
      this.updateStatus('Stockfish ' + version + ' готов');
    })().catch(error => {
      this.close();
      this.updateStatus('Ошибка загрузки: ' + error.message);
      throw error;
    });
    return this.startup;
  }

  send(line) {
    if (!this.worker) throw new Error('Движок не загружен');
    this.worker.postMessage(line);
  }

  waitFor(token, timeoutMs) {
    return new Promise((resolve, reject) => {
      const wait = { token, resolve, reject, timer: null };
      wait.timer = setTimeout(() => {
        this.waiters = this.waiters.filter(w => w !== wait);
        reject(new Error('Stockfish не ответил: ' + token));
      }, timeoutMs);
      this.waiters.push(wait);
    });
  }

  handle(line) {
    if (!line) return;
    for (const wait of [...this.waiters]) {
      if (line === wait.token || line.startsWith(wait.token + ' ')) {
        clearTimeout(wait.timer);
        this.waiters = this.waiters.filter(w => w !== wait);
        wait.resolve();
      }
    }
    const task = this.active;
    if (!task) return;
    if (line.startsWith('info ')) {
      const score = line.match(/\bscore\s+(cp|mate)\s+(-?\d+)/);
      const depth = line.match(/\bdepth\s+(\d+)/);
      const pv = line.match(/\bpv\s+([a-h][1-8][a-h][1-8][qrbn]?)/);
      const rank = Number(line.match(/\bmultipv\s+(\d+)/)?.[1] || 1);
      const currentDepth = Number(depth?.[1] || 0);
      if (score && rank <= task.multiPV && currentDepth >= (task.lines[rank]?.depth || 0)) {
        task.lines[rank] = { scoreType:score[1], score:Number(score[2]),
          depth:currentDepth, move:pv?.[1] || null };
        if (rank === 1) {
          task.evalType = score[1];
          task.evalNumber = Number(score[2]);
          task.depth = currentDepth;
          if (pv) task.pv = pv[1];
        }
      }
    }
    if (line.startsWith('bestmove ')) {
      const best = line.split(/\s+/)[1];
      this.finish(null, {
        move: /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(best) ? best : null,
        scoreType: task.evalType,
        score: task.depth>0 ? task.evalNumber : null,
        depth: task.depth,
        pv: task.pv,
        alternatives: Object.entries(task.lines).map(([rank, item]) =>
          ({ rank:Number(rank), ...item })).sort((a,b) => a.rank-b.rank),
        cancelled: task.cancelled
      });
    }
  }

  finish(error, result) {
    const task = this.active;
    if (!task) return;
    clearTimeout(task.timer);
    this.active = null;
    if (error) task.reject(error);
    else task.resolve(result);
  }

  // Serializes UCI commands so an old bestmove cannot be misattributed.
  search(fen, { version = '19', level = 10, ms = 500, multiPV = 1, searchMove = null, elo = null } = {}) {
    const next = this.queue.catch(() => {}).then(async () => {
      await this.boot(version);
      const strength = Math.max(0, Math.min(20, Math.round((Number(level) - 1) * 20 / 9)));
      const duration = Math.max(70, Math.min(10000, Math.round(Number(ms))));
      const limited=Number.isFinite(elo);
      if(limited)this.send('setoption name UCI_Elo value '+Math.max(1320,Math.min(3190,Math.round(elo))));
      this.send('setoption name Skill Level value ' + strength);
      this.send('setoption name UCI_LimitStrength value '+(limited?'true':'false'));
      const lineCount = Math.max(1, Math.min(3, Math.round(Number(multiPV) || 1)));
      this.send('setoption name MultiPV value ' + lineCount);
      if(searchMove!==null && !/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(searchMove))throw new Error('Invalid search move');
      this.send('position fen ' + fen);
      return new Promise((resolve, reject) => {
        const task = {
          resolve, reject, depth: 0, evalType: 'cp', evalNumber: 0,
          pv: null, multiPV:lineCount, lines:{}, cancelled: false, timer: null
        };
        task.timer = setTimeout(() => {
          this.finish(new Error('Превышено время расчёта позиции'));
          this.close();
        }, duration + 30000);
        this.active = task;
        this.send('go movetime ' + duration + (searchMove ? ' searchmoves '+searchMove : ''));
      });
    });
    this.queue = next.catch(() => {});
    return next;
  }

  cancel() {
    if (this.active) {
      this.active.cancelled = true;
      this.send('stop');
    }
  }

  close() {
    if (this.active) this.finish(new Error('Движок перезапущен'));
    for (const wait of this.waiters.splice(0)) {
      clearTimeout(wait.timer);
      wait.reject(new Error('Движок остановлен'));
    }
    if (this.worker) this.worker.terminate();
    this.worker = null;
    this.startup = null;
    this.version = null;
  }
}
