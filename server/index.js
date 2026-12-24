import express from 'express';
import cookieParser from 'cookie-parser';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { db, HttpError, tx, recalcUser } from './db.js';
import {
  getNow,
  getStage,
  getConfig,
  isUnlimitedActive,
} from './clock.js';
import {
  hashPassword,
  verifyPassword,
  validatePhoto,
  createSession,
  destroySession,
  ensureDeviceCookie,
  attachUser,
  requireAuth,
  publicUser,
} from './auth.js';
import {
  findUserById,
  getProgress,
  getUserHomeRoute,
  getStage2Data,
  selectStage2Award,
  deselectStage2Award,
  continueStage2Part1,
  resetStage2,
  getPart2Data,
  submitPart2,
  analyzeRelations,
  getDashboardRelations,
  getDashboardData,
  getStage3State,
  toggleStage3Vote,
  resetStage3VotesForTarget,
  resetStage3AllVotes,
  continueStage3,
  backStage3,
  finalizeStage3,
  getCategoriesCards,
} from './logic.js';
import {
  seedScenario,
  getMockState,
  SCENARIOS,
  MOCK_PASSWORD,
} from './seed.js';
import { translateTexts } from './translate.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'web', 'dist');
const PORT = Number(process.env.PORT || 3000);
const MOCK_ENABLED = process.env.ENABLE_MOCK === 'true';

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '10mb' }));
app.use(cookieParser());
app.use('/api', ensureDeviceCookie, attachUser);

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

function assertMock() {
  if (!MOCK_ENABLED) throw new HttpError(404, 'Mocks desabilitados.');
}

function assertStage(expected, userId) {
  const now = getNow();
  const stage = getStage(now);
  if (stage !== expected) {
    const messages = {
      etapa1: 'A etapa 1 foi encerrada.',
      etapa2: 'A etapa 2 não está ativa.',
      etapa3: 'A etapa 3 não está ativa.',
    };
    throw new HttpError(409, messages[expected] || 'Etapa indisponível.', {
      code: 'STAGE_CLOSED',
      stage,
      redirect: userId ? getUserHomeRoute(userId, now) : '/',
    });
  }
  return now;
}

function parseAwardId(raw) {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(400, 'Categoria inválida.');
  return id;
}

/* ------------------------------------------------------------------ */
/* Configuração e autenticação                                         */
/* ------------------------------------------------------------------ */

app.get('/api/config', (req, res) => {
  const config = getConfig();
  const deviceUser = db.prepare('SELECT id FROM users WHERE dispositivo = ?').get(req.deviceId);
  res.json({ ...config, deviceLocked: !!deviceUser });
});

app.post('/api/auth/register', (req, res) => {
  const nome = String(req.body?.nome ?? '').trim().replace(/\s+/g, ' ');
  const senha = String(req.body?.senha ?? '');
  const foto = validatePhoto(req.body?.foto ?? null);
  if (nome.length < 1 || nome.length > 40) {
    throw new HttpError(400, 'Informe um nome entre 1 e 40 caracteres.');
  }
  if (senha.length < 4 || senha.length > 100) {
    throw new HttpError(400, 'A senha deve ter pelo menos 4 caracteres.');
  }
  const now = getNow();
  const nowIso = now.toISOString();

  const userId = tx(() => {
    const byDevice = db.prepare('SELECT id FROM users WHERE dispositivo = ?').get(req.deviceId);
    if (byDevice) {
      throw new HttpError(409, 'Este dispositivo já está registrado. Faça login com o usuário já cadastrado.', {
        code: 'DEVICE_LOCKED',
      });
    }
    const byName = db.prepare('SELECT id FROM users WHERE nome = ? COLLATE NOCASE').get(nome);
    if (byName) {
      throw new HttpError(409, 'Este nome já está em uso. Escolha outro.', { code: 'NAME_TAKEN' });
    }
    const senhaHash = hashPassword(senha);
    const result = db
      .prepare(
        'INSERT INTO users (nome, senha, foto, dispositivo, n_proposals, n_selecions, created_at) VALUES (?, ?, ?, ?, 0, 0, ?)'
      )
      .run(nome, senhaHash, foto, req.deviceId, nowIso);
    const id = Number(result.lastInsertRowid);
    db.prepare('INSERT INTO user_progress (user_id) VALUES (?)').run(id);
    return id;
  });

  createSession(res, userId);
  const user = findUserById(userId);
  res.status(201).json({
    user: publicUser(user),
    redirect: getUserHomeRoute(userId, now),
    now: now.toISOString(),
  });
});

app.post('/api/auth/login', (req, res) => {
  const nome = String(req.body?.nome ?? '').trim().replace(/\s+/g, ' ');
  const senha = String(req.body?.senha ?? '');
  if (!nome || !senha) throw new HttpError(400, 'Informe nome e senha.');
  const row = db.prepare('SELECT * FROM users WHERE nome = ? COLLATE NOCASE').get(nome);
  if (!row || !verifyPassword(senha, row.senha)) {
    throw new HttpError(401, 'Nome ou senha inválidos.');
  }
  createSession(res, row.id);
  const now = getNow();
  res.json({
    user: publicUser(row),
    redirect: getUserHomeRoute(row.id, now),
    now: now.toISOString(),
  });
});

app.post('/api/auth/logout', (req, res) => {
  destroySession(req, res);
  res.json({ ok: true });
});

app.get('/api/me', requireAuth, (req, res) => {
  const now = getNow();
  const user = findUserById(req.user.id);
  res.json({
    user: publicUser(user),
    homeRoute: getUserHomeRoute(user.id, now),
    stage: getStage(now),
    now: now.toISOString(),
  });
});

app.put('/api/me/photo', requireAuth, (req, res) => {
  const foto = validatePhoto(req.body?.foto ?? null);
  db.prepare('UPDATE users SET foto = ? WHERE id = ?').run(foto, req.user.id);
  const user = findUserById(req.user.id);
  res.json({ user: publicUser(user) });
});

/* ------------------------------------------------------------------ */
/* Mocks                                                               */
/* ------------------------------------------------------------------ */

app.get('/api/mock/state', (req, res) => {
  res.json(getMockState());
});

app.post('/api/mock/scenario/:key', (req, res) => {
  assertMock();
  const key = req.params.key;
  if (!SCENARIOS[key]) throw new HttpError(400, 'Cenário de mock inválido.');
  seedScenario(key);
  res.json(getMockState());
});

app.post('/api/mock/login', (req, res) => {
  assertMock();
  const userId = Number(req.body?.userId);
  if (!Number.isInteger(userId)) throw new HttpError(400, 'Usuário inválido.');
  const user = findUserById(userId);
  if (!user) throw new HttpError(404, 'Usuário de mock não encontrado.');
  createSession(res, userId);
  const now = getNow();
  res.json({
    user: publicUser(user),
    redirect: getUserHomeRoute(userId, now),
    now: now.toISOString(),
  });
});

/* ------------------------------------------------------------------ */
/* Etapa 1                                                             */
/* ------------------------------------------------------------------ */

function buildStage1Data(userId, now) {
  const config = getConfig(now);
  const totalProposals = db.prepare('SELECT COUNT(*) AS c FROM awards').get().c;
  const mine = db
    .prepare('SELECT id, nome FROM awards WHERE user_proposal = ? ORDER BY id ASC')
    .all(userId);
  const unlimitedActive = config.stage1.unlimitedActive;
  const userLimit = unlimitedActive ? config.stage1.unlimitedPerUserLimit : config.stage1.perUserLimit;
  let canAdd = true;
  let disabledReason = null;
  if (totalProposals >= config.stage1.globalLimit) {
    canAdd = false;
    disabledReason = 'As 40 categorias já foram propostas.';
  } else if (mine.length >= userLimit) {
    canAdd = false;
    disabledReason = unlimitedActive
      ? 'Você já propôs 40 categorias.'
      : `Você já propôs ${config.stage1.perUserLimit} categorias. No dia ${config.labels.unlimitedFrom} o limite será liberado.`;
  }
  return {
    awards: mine,
    totalProposals,
    userProposals: mine.length,
    perUserLimit: userLimit,
    basePerUserLimit: config.stage1.perUserLimit,
    unlimitedActive,
    globalLimit: config.stage1.globalLimit,
    canAdd,
    disabledReason,
    labels: {
      unlimitedFrom: config.labels.unlimitedFrom,
      deadline: config.labels.etapa1Deadline,
    },
    deadlines: { etapa1: config.deadlines.etapa1, unlimitedFrom: config.deadlines.unlimitedFrom },
    now: now.toISOString(),
  };
}

app.get('/api/stage1', requireAuth, (req, res) => {
  const now = assertStage('etapa1', req.user.id);
  res.json(buildStage1Data(req.user.id, now));
});

app.post('/api/stage1/awards', requireAuth, (req, res) => {
  const now = assertStage('etapa1', req.user.id);
  const nome = String(req.body?.nome ?? '').trim().replace(/\s+/g, ' ');
  if (nome.length < 1 || nome.length > 80) {
    throw new HttpError(400, 'O nome da categoria deve ter entre 1 e 80 caracteres.');
  }
  const unlimitedActive = isUnlimitedActive(now);
  const userId = req.user.id;
  tx(() => {
    const total = db.prepare('SELECT COUNT(*) AS c FROM awards').get().c;
    if (total >= 40) throw new HttpError(400, 'As 40 categorias já foram propostas (ordem de criação).');
    const mineCount = db.prepare('SELECT COUNT(*) AS c FROM awards WHERE user_proposal = ?').get(userId).c;
    const limit = unlimitedActive ? 40 : 4;
    if (mineCount >= limit) {
      throw new HttpError(
        400,
        unlimitedActive
          ? 'Você já propôs 40 categorias.'
          : 'Você já propôs 4 categorias. O limite será liberado no dia 23 de dezembro.'
      );
    }
    db.prepare('INSERT INTO awards (nome, user_proposal) VALUES (?, ?)').run(nome, userId);
    recalcUser(userId);
  });
  res.status(201).json(buildStage1Data(userId, now));
});

app.delete('/api/stage1/awards/:id', requireAuth, (req, res) => {
  const now = assertStage('etapa1', req.user.id);
  const awardId = parseAwardId(req.params.id);
  const userId = req.user.id;
  tx(() => {
    const award = db.prepare('SELECT id, user_proposal FROM awards WHERE id = ?').get(awardId);
    if (!award) throw new HttpError(404, 'Categoria não encontrada.');
    if (award.user_proposal !== userId) throw new HttpError(403, 'Você só pode excluir categorias que propôs.');
    db.prepare('DELETE FROM awards WHERE id = ?').run(awardId);
    recalcUser(userId);
  });
  res.json(buildStage1Data(userId, now));
});

/* ------------------------------------------------------------------ */
/* Etapa 2                                                             */
/* ------------------------------------------------------------------ */

app.get('/api/stage2', requireAuth, (req, res) => {
  assertStage('etapa2', req.user.id);
  res.json(getStage2Data(req.user.id));
});

app.post('/api/stage2/selections/:awardId', requireAuth, (req, res) => {
  assertStage('etapa2', req.user.id);
  res.json(selectStage2Award(req.user.id, parseAwardId(req.params.awardId)));
});

app.delete('/api/stage2/selections/:awardId', requireAuth, (req, res) => {
  assertStage('etapa2', req.user.id);
  res.json(deselectStage2Award(req.user.id, parseAwardId(req.params.awardId)));
});

app.post('/api/stage2/continue', requireAuth, (req, res) => {
  assertStage('etapa2', req.user.id);
  res.json(continueStage2Part1(req.user.id));
});

app.post('/api/stage2/reset', requireAuth, (req, res) => {
  assertStage('etapa2', req.user.id);
  res.json(resetStage2(req.user.id));
});

app.get('/api/stage2/part2', requireAuth, (req, res) => {
  assertStage('etapa2', req.user.id);
  res.json(getPart2Data(req.user.id));
});

app.post('/api/stage2/part2/continue', requireAuth, (req, res) => {
  assertStage('etapa2', req.user.id);
  const body = req.body || {};
  res.json(
    submitPart2(req.user.id, {
      awardId: Number(body.awardId),
      relatedAwardIds: body.relatedAwardIds,
      skip: !!body.skip,
      confirmInconsistency: !!body.confirmInconsistency,
    })
  );
});

/* ------------------------------------------------------------------ */
/* Dashboard                                                           */
/* ------------------------------------------------------------------ */

app.get('/api/dashboard', requireAuth, (req, res) => {
  res.json(getDashboardData(req.user.id, getNow()));
});

function assertStage2Dashboard(userId) {
  const now = assertStage('etapa2', userId);
  const progress = getProgress(userId);
  if (progress.stage2_phase !== 'done') {
    throw new HttpError(409, 'Conclua a etapa 2 para acessar o dashboard.', {
      code: 'STAGE2_INCOMPLETE',
      redirect: '/etapa2',
    });
  }
  return now;
}

app.get('/api/dashboard/relations/:awardId', requireAuth, (req, res) => {
  assertStage2Dashboard(req.user.id);
  res.json(getDashboardRelations(req.user.id, parseAwardId(req.params.awardId)));
});

app.put('/api/dashboard/relations/:awardId', requireAuth, (req, res) => {
  assertStage2Dashboard(req.user.id);
  const awardId = parseAwardId(req.params.awardId);
  const body = req.body || {};
  res.json(analyzeRelations(req.user.id, awardId, body.relatedAwardIds, !!body.confirmInconsistency));
});

/* ------------------------------------------------------------------ */
/* Etapa 3                                                             */
/* ------------------------------------------------------------------ */

app.get('/api/stage3', requireAuth, (req, res) => {
  const now = assertStage('etapa3', req.user.id);
  res.json(getStage3State(req.user.id, now));
});

app.post('/api/stage3/votes', requireAuth, (req, res) => {
  const now = assertStage('etapa3', req.user.id);
  const body = req.body || {};
  const targetUserId = Number(body.targetUserId);
  const awardId = Number(body.awardId);
  if (!Number.isInteger(targetUserId) || !Number.isInteger(awardId)) {
    throw new HttpError(400, 'Dados de voto inválidos.');
  }
  res.json(toggleStage3Vote(req.user.id, targetUserId, awardId, !!body.selected, now));
});

app.post('/api/stage3/reset/:targetId', requireAuth, (req, res) => {
  const now = assertStage('etapa3', req.user.id);
  const targetUserId = Number(req.params.targetId);
  if (!Number.isInteger(targetUserId)) throw new HttpError(400, 'Usuário inválido.');
  res.json(resetStage3VotesForTarget(req.user.id, targetUserId, now));
});

app.post('/api/stage3/reset', requireAuth, (req, res) => {
  const now = assertStage('etapa3', req.user.id);
  res.json(resetStage3AllVotes(req.user.id, now));
});

app.post('/api/stage3/continue', requireAuth, (req, res) => {
  const now = assertStage('etapa3', req.user.id);
  res.json(continueStage3(req.user.id, now));
});

app.post('/api/stage3/back', requireAuth, (req, res) => {
  assertStage('etapa3', req.user.id);
  res.json(backStage3(req.user.id));
});

app.post('/api/stage3/finalize', requireAuth, (req, res) => {
  assertStage('etapa3', req.user.id);
  res.json(finalizeStage3(req.user.id));
});

app.get('/api/categories', requireAuth, (req, res) => {
  res.json(getCategoriesCards(getNow()));
});

/* ------------------------------------------------------------------ */
/* Tradução automática (espanhol)                                      */
/* ------------------------------------------------------------------ */

app.post('/api/translate', (req, res, next) => {
  const texts = Array.isArray(req.body?.texts) ? req.body.texts : [];
  const target = req.body?.target === 'es' ? 'es' : 'pt';
  translateTexts(texts, target)
    .then((translations) => res.json({ translations }))
    .catch(next);
});

/* ------------------------------------------------------------------ */
/* 404 API, estáticos e erros                                          */
/* ------------------------------------------------------------------ */

app.use('/api', (req, res) => {
  res.status(404).json({ error: 'Rota não encontrada.' });
});

if (fs.existsSync(DIST)) {
  app.use(express.static(DIST));
  app.get(/^(?!\/api).*/, (req, res) => {
    res.sendFile(path.join(DIST, 'index.html'));
  });
} else {
  app.get(/^(?!\/api).*/, (req, res) => {
    res.status(503).send('Frontend ainda não compilado. Rode "npm run build" ou use o Docker.');
  });
}

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message, ...err.extra });
  }
  if (err && err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Requisição muito grande.' });
  }
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ error: 'JSON inválido.' });
  }
  if (err && typeof err.code === 'string' && err.code.startsWith('SQLITE_CONSTRAINT')) {
    return res.status(409).json({ error: 'Não foi possível concluir: registro duplicado ou inválido.' });
  }
  console.error(err);
  res.status(500).json({ error: 'Erro interno do servidor.' });
});

/* ------------------------------------------------------------------ */
/* Seed automático e start                                             */
/* ------------------------------------------------------------------ */

if (MOCK_ENABLED && process.env.AUTO_SEED_SCENARIO) {
  const autoKey = process.env.AUTO_SEED_SCENARIO;
  const userCount = db.prepare('SELECT COUNT(*) AS c FROM users').get().c;
  if (userCount === 0 && SCENARIOS[autoKey]) {
    seedScenario(autoKey);
    console.log(`[mock] Cenário inicial "${autoKey}" carregado (senha dos usuários: ${MOCK_PASSWORD}).`);
  }
}

app.listen(PORT, () => {
  console.log(`Ácido Awards rodando em http://localhost:${PORT}`);
  if (MOCK_ENABLED) {
    console.log(`[mock] Painel de testes: http://localhost:${PORT}/mock (senha dos usuários: ${MOCK_PASSWORD})`);
  }
});
