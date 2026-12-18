import { db, getSetting, setSetting, recalcUser, tx } from './db.js';
import { hashPassword } from './auth.js';
import { getNow, getStage, getDeadlines, getConfig, formatDateTimeBR } from './clock.js';
import { ensureFinalCategories, getFinalCategories } from './logic.js';

export const MOCK_PASSWORD = '1234';

export const MOCK_USER_NAMES = [
  'Ana', 'Bruno', 'Carla', 'Diego', 'Elisa',
  'Felipe', 'Gabi', 'Hugo', 'Igor', 'Júlia',
];

export const AWARD_NAMES = [
  // bloco 0
  'Melhor Cozinheiro(a)', 'Chef do Grupo', 'Mais Atrasado(a)', 'Rei do Atraso',
  // bloco 1
  'Melhor Playlist', 'DJ Oficial da Turma', 'Pior Motorista', 'Motorista Mais Perigoso',
  // bloco 2
  'Mais Cansado(a) do Grupo', 'Zumbi Oficial do Rolê', 'Melhor Churrasqueiro(a)', 'Mestre da Picanha',
  // bloco 3
  'Mais Dramático(a)', 'Rei/Rainha do Bufô', 'Melhor Piada', 'Comediante da Galera',
  // bloco 4
  'Mais Generoso(a)', 'Coração de Ouro', 'Mais Tecnológico(a)', 'Suporte Técnico Oficial',
  // bloco 5
  'Melhor Fotógrafo(a)', 'Olho de Águia', 'Mais Bagunceiro(a)', 'Terror da Bagunça',
  // bloco 6
  'Melhor Argumentador(a)', 'Advogado(a) do Grupo', 'Mais Sortudo(a)', 'Pé de Coelho',
  // bloco 7
  'Mais Estiloso(a)', 'Look do Ano', 'Melhor Gamer', 'Lenda do Videogame',
  // bloco 8
  'Mais Pontual', 'Relógio Suíço', 'Melhor Karaokê', 'Voz de Ouro',
  // bloco 9
  'Mais Econômico(a)', 'Mão de Vaca', 'Melhor Anfitrião(ã)', 'Casa Mais Acolhedora',
];

// Pares que os usuários do mock consideram a mesma coisa (índices em AWARD_NAMES)
export const STRONG_PAIRS = [
  [0, 1], [4, 5], [8, 9], [12, 13], [16, 17], [20, 21], [24, 25], [28, 29], [32, 33], [36, 37],
  [2, 3], [6, 7], [10, 11], [14, 15],
];

export const SCENARIOS = {
  etapa1: {
    title: 'Etapa 1 — Propostas (limite de 4)',
    description:
      'Simula 20/12. Cada usuário pode propor até 4 categorias e o total global é limitado a 40. Ideal para testar a lista, adicionar/excluir propostas, o aviso amarelo e o botão esmaecido.',
    now: '2026-12-20T15:00:00-03:00',
    recommended: 'Ana',
    recommendedNote: 'Tem 2 propostas e pode adicionar mais 2.',
    tags: ['Etapa 1'],
  },
  etapa1_ilimitado: {
    title: 'Etapa 1 — Propostas ilimitadas (até 40 no total)',
    description:
      'Simula 23/12. As propostas ilimitadas já foram liberadas: cada usuário pode propor quantas categorias quiser até completar 40 no total (ordem de criação). Já existem 32 propostas.',
    now: '2026-12-23T15:00:00-03:00',
    recommended: 'Ana',
    recommendedNote: 'Tem 6 propostas; restam 8 vagas até 40 no total.',
    tags: ['Etapa 1'],
  },
  etapa2: {
    title: 'Etapa 2 — Votação, mesclagem e dashboard',
    description:
      'Simula 26/12 com 40 categorias propostas. Permite testar a parte 1 (selecionar 6), os pop-ups, a parte 2 (relações e inconsistências) e o dashboard com edição de relações.',
    now: '2026-12-26T15:00:00-03:00',
    recommended: 'Ana',
    recommendedNote: 'Etapa 2 concluída: cai direto no dashboard (clique nas categorias para refazer relações).',
    tags: ['Etapa 2'],
  },
  etapa3: {
    title: 'Etapa 3 — Votação dos vencedores',
    description:
      'Simula 30/12 às 15h (antes da meia-noite de 31/12). As 20 categorias finais já foram calculadas. O botão Continuar só libera com 2 votos para cada usuário.',
    now: '2026-12-30T15:00:00-03:00',
    recommended: 'Ana',
    recommendedNote: 'Ainda não votou: abre a Etapa 3 com todos os cards azuis.',
    tags: ['Etapa 3'],
  },
  etapa3_liberada: {
    title: 'Etapa 3 — Continuar liberado pelo horário',
    description:
      'Simula 31/12 às 00h30. O botão Continuar já está liberado mesmo com votos parciais. Ana tem votos parciais para testar essa regra.',
    now: '2026-12-31T00:30:00-03:00',
    recommended: 'Ana',
    recommendedNote: 'Votos parciais (5/20), mas o Continuar está liberado por já ser 31/12.',
    tags: ['Etapa 3'],
  },
  final: {
    title: 'Final — Resultados e cards premiados',
    description:
      'Simula 01/01 às 06h (após o prazo). Todos votaram e finalizaram: o botão "Ver categorias" está liberado com os cards em ordem alfabética para deslizar.',
    now: '2027-01-01T06:00:00-03:00',
    recommended: 'Ana',
    recommendedNote: 'Abre o dashboard final com "Ver categorias" liberado.',
    tags: ['Final'],
  },
};

const PHOTO_USER_IDXS = new Set([0, 1, 2, 3, 4, 5, 6, 9]);

const AVATAR_STYLES = [
  ['#FFD43B', '#FF8A3D', '#3B2A1A'],
  ['#7C5CFF', '#FF5DA2', '#2A1A3A'],
  ['#00D26A', '#FFD43B', '#3A2A1A'],
  ['#2F6BFF', '#FF5DA2', '#1A1A2A'],
  ['#FF8A3D', '#FFD43B', '#3A1A1A'],
  ['#FF5DA2', '#2F6BFF', '#2A1A2A'],
  ['#00C2FF', '#FFD43B', '#1A2A3A'],
  ['#B6FF3B', '#FF8A3D', '#1A2A1A'],
  ['#FF4D4D', '#FFD43B', '#2A1A1A'],
  ['#A78BFA', '#00D26A', '#2A1A3A'],
];

function makeAvatar(idx) {
  const [bg, accent, dark] = AVATAR_STYLES[idx % AVATAR_STYLES.length];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160">
  <rect width="160" height="160" fill="${bg}"/>
  <circle cx="80" cy="86" r="38" fill="#FFE0C2" stroke="#111" stroke-width="6"/>
  <path d="M42 78 C44 38, 116 38, 118 78 C108 58, 96 52, 80 52 C64 52, 52 58, 42 78 Z" fill="${dark}" stroke="#111" stroke-width="6" stroke-linejoin="round"/>
  <circle cx="67" cy="86" r="5" fill="#111"/>
  <circle cx="93" cy="86" r="5" fill="#111"/>
  <path d="M66 101 Q80 114 94 101" fill="none" stroke="#111" stroke-width="5" stroke-linecap="round"/>
  <path d="M30 160 C34 128, 126 128, 130 160 Z" fill="${accent}" stroke="#111" stroke-width="6"/>
</svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function stringSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function isStrongPair(a, b) {
  const min = Math.min(a, b);
  const max = Math.max(a, b);
  return STRONG_PAIRS.some(([x, y]) => Math.min(x, y) === min && Math.max(x, y) === max);
}

function clearDatabase() {
  db.exec(`
    DELETE FROM votes;
    DELETE FROM tie_breaks;
    DELETE FROM final_categories;
    DELETE FROM awards_relations;
    DELETE FROM awards_selection;
    DELETE FROM user_progress;
    DELETE FROM sessions;
    DELETE FROM awards;
    DELETE FROM users;
    DELETE FROM settings;
    DELETE FROM sqlite_sequence;
  `);
}

function selectionsForUser(u) {
  const base = [4 * u, 4 * u + 1, 4 * u + 2, 4 * u + 3];
  const extras = [4 * ((u + 1) % 10), 4 * ((u + 3) % 10) + 2];
  return [...new Set([...base, ...extras])].sort((a, b) => a - b);
}

function insertUserSelections(userId, userIds, selectionIdxs) {
  const ins = db.prepare('INSERT INTO awards_selection (id_usuario, id_award) VALUES (?, ?)');
  const selectedSet = new Set(selectionIdxs);
  for (const idx of selectedSet) ins.run(userId, userIds[idx]);
  recalcUser(userId);
  return selectedSet;
}

function insertRelationsFor(userId, analyzedIdxs, allIdxs, userIds) {
  // analyzedIdxs: índices das categorias que o usuário "analisou" (a linha é
  // criada para cada par envolvendo uma delas, sempre nas duas direções).
  const decisions = new Map();
  for (const a of analyzedIdxs) {
    for (const b of allIdxs) {
      if (a === b) continue;
      const lo = Math.min(a, b);
      const hi = Math.max(a, b);
      decisions.set(`${lo}:${hi}`, isStrongPair(lo, hi));
    }
  }
  const ins = db.prepare(
    'INSERT OR REPLACE INTO awards_relations (id_award1, id_award2, user, related) VALUES (?, ?, ?, ?)'
  );
  for (const [key, related] of decisions) {
    const [lo, hi] = key.split(':').map(Number);
    const val = related ? 1 : 0;
    ins.run(userIds[lo], userIds[hi], userId, val);
    ins.run(userIds[hi], userIds[lo], userId, val);
  }
}

/*
 * Cada linha é uma permutação das 20 categorias finais. O alvo t recebe as
 * categorias row[2t] e row[2t+1], então cada eleitor usa cada categoria
 * exatamente uma vez (regra: não repetir categoria entre usuários diferentes).
 */
const VOTE_ROWS = [
  [1, 12, 5, 18, 11, 7, 17, 2, 16, 9, 10, 3, 8, 6, 14, 15, 0, 4, 13, 19],
  [19, 1, 9, 14, 7, 2, 11, 16, 8, 15, 18, 5, 0, 13, 10, 3, 6, 4, 12, 17],
  [19, 2, 6, 4, 0, 7, 17, 16, 3, 15, 9, 8, 5, 13, 18, 14, 1, 10, 12, 11],
  [12, 10, 8, 5, 2, 4, 9, 0, 17, 15, 19, 6, 18, 1, 13, 14, 3, 7, 11, 16],
  [2, 13, 1, 12, 4, 11, 10, 14, 8, 15, 7, 3, 0, 5, 17, 19, 6, 16, 18, 9],
  [4, 12, 19, 8, 13, 17, 10, 6, 0, 14, 2, 3, 5, 9, 16, 18, 11, 7, 15, 1],
  [14, 16, 8, 13, 15, 11, 2, 3, 18, 17, 7, 12, 19, 1, 6, 10, 5, 0, 9, 4],
  [0, 1, 15, 8, 16, 11, 12, 5, 17, 7, 4, 3, 2, 19, 9, 18, 10, 6, 14, 13],
  [6, 11, 17, 7, 4, 2, 10, 16, 15, 18, 12, 1, 0, 8, 13, 5, 14, 9, 3, 19],
  [7, 0, 18, 14, 8, 6, 4, 3, 10, 15, 2, 1, 19, 17, 16, 13, 12, 5, 9, 11],
];

function insertFullVotes(voterUserId, voterOrdinal, userIds, finalIds) {
  const ins = db.prepare('INSERT OR IGNORE INTO votes (user, award, user_voted) VALUES (?, ?, ?)');
  const row = VOTE_ROWS[voterOrdinal % VOTE_ROWS.length];
  for (let t = 0; t < 10; t++) {
    ins.run(voterUserId, finalIds[row[t * 2]], userIds[t]);
    ins.run(voterUserId, finalIds[row[t * 2 + 1]], userIds[t]);
  }
}

function insertPartialVotes(voterUserId, userIds, finalIds, voterOrdinal) {
  const ins = db.prepare('INSERT OR IGNORE INTO votes (user, award, user_voted) VALUES (?, ?, ?)');
  const row = VOTE_ROWS[voterOrdinal % VOTE_ROWS.length];
  for (let t = 0; t < 5; t++) {
    ins.run(voterUserId, finalIds[row[t * 2]], userIds[t]);
  }
}

function setProgress(userId, { phase, part2Index = 0, doneAt = null, continued = 0, finalized = 0, finalizedAt = null }) {
  db.prepare(
    `UPDATE user_progress SET stage2_phase = ?, stage2_part2_index = ?, stage2_done_at = ?,
       stage3_continued = ?, stage3_finalized = ?, stage3_finalized_at = ? WHERE user_id = ?`
  ).run(phase || 'part1', part2Index, doneAt, continued, finalized, finalizedAt, userId);
}

export function seedScenario(key) {
  const scenario = SCENARIOS[key];
  if (!scenario) throw new Error(`Cenário de mock desconhecido: ${key}`);
  const nowIso = new Date(scenario.now).toISOString();
  const rng = mulberry32(stringSeed(key));
  const passwordHash = hashPassword(MOCK_PASSWORD);
  const allIdxs = AWARD_NAMES.map((_, i) => i);
  const userIds = [];

  db.exec('BEGIN IMMEDIATE');
  try {
    clearDatabase();
    setSetting('mock_now', nowIso);
    setSetting('mock_scenario', key);

    const insUser = db.prepare(
      'INSERT INTO users (nome, senha, foto, dispositivo, n_proposals, n_selecions, created_at) VALUES (?, ?, ?, ?, 0, 0, ?)'
    );
    for (let i = 0; i < MOCK_USER_NAMES.length; i++) {
      const res = insUser.run(
        MOCK_USER_NAMES[i],
        passwordHash,
        PHOTO_USER_IDXS.has(i) ? makeAvatar(i) : null,
        `mock-${key}-${i}`,
        nowIso
      );
      userIds.push(Number(res.lastInsertRowid));
      db.prepare('INSERT INTO user_progress (user_id) VALUES (?)').run(userIds[i]);
    }

    const insAward = db.prepare('INSERT INTO awards (nome, user_proposal) VALUES (?, ?)');
    const awardIds = [];

    if (key === 'etapa1' || key === 'etapa1_ilimitado') {
      const counts = key === 'etapa1' ? [2, 3, 2, 2, 1, 1, 1, 0, 0, 0] : [6, 4, 3, 4, 3, 2, 3, 2, 3, 2];
      let awardIdx = 0;
      for (let u = 0; u < 10; u++) {
        for (let k = 0; k < counts[u]; k++) {
          const res = insAward.run(AWARD_NAMES[awardIdx], userIds[u]);
          awardIds.push(Number(res.lastInsertRowid));
          awardIdx++;
        }
      }
      for (let u = 0; u < 10; u++) recalcUser(userIds[u]);
    } else {
      for (let idx = 0; idx < AWARD_NAMES.length; idx++) {
        const owner = Math.floor(idx / 4);
        const res = insAward.run(AWARD_NAMES[idx], userIds[owner]);
        awardIds.push(Number(res.lastInsertRowid));
      }
      // awardIds[idx] = id da categoria AWARD_NAMES[idx]
      const fullSelectionIdxs = Array.from({ length: 10 }, (_, u) => selectionsForUser(u));

      if (key === 'etapa2') {
        const doneUsers = [0, 4, 5, 6, 7, 8, 9];
        for (const u of doneUsers) {
          const set = insertUserSelections(userIds[u], awardIds, fullSelectionIdxs[u]);
          insertRelationsFor(userIds[u], [...set], allIdxs, awardIds);
          setProgress(userIds[u], { phase: 'done', part2Index: 6, doneAt: nowIso });
        }
        // Bruno: parte 1 com 2 seleções
        insertUserSelections(userIds[1], awardIds, fullSelectionIdxs[1].slice(0, 2));
        setProgress(userIds[1], { phase: 'part1' });
        // Carla: parte 1 completa (6/6)
        insertUserSelections(userIds[2], awardIds, fullSelectionIdxs[2]);
        setProgress(userIds[2], { phase: 'part1' });
        // Diego: parte 2, já analisou a 1ª categoria selecionada
        const diegoSet = insertUserSelections(userIds[3], awardIds, fullSelectionIdxs[3]);
        insertRelationsFor(userIds[3], [[...diegoSet][0]], allIdxs, awardIds);
        setProgress(userIds[3], { phase: 'part2', part2Index: 1 });
      } else {
        // etapa3, etapa3_liberada, final: todos concluíram a etapa 2
        for (let u = 0; u < 10; u++) {
          const set = insertUserSelections(userIds[u], awardIds, fullSelectionIdxs[u]);
          insertRelationsFor(userIds[u], [...set], allIdxs, awardIds);
          setProgress(userIds[u], { phase: 'done', part2Index: 6, doneAt: nowIso });
        }
      }
    }
    db.exec('COMMIT');
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      /* ignore */
    }
    throw err;
  }

  // Calcula e persiste as 20 categorias finais para cenários de etapa 3/final
  if (['etapa3', 'etapa3_liberada', 'final', 'etapa2'].includes(key)) {
    ensureFinalCategories(rng);
  }

  if (key === 'etapa3' || key === 'etapa3_liberada' || key === 'final') {
    const cats = getFinalCategories();
    const finalIds = cats.map((c) => c.award_id).sort((a, b) => a - b);
    if (finalIds.length !== 20) {
      throw new Error(`Mock ${key}: esperadas 20 categorias finais, obtidas ${finalIds.length}`);
    }
    tx(() => {
      if (key === 'final') {
        for (let v = 0; v < 10; v++) {
          insertFullVotes(userIds[v], v, userIds, finalIds);
          setProgress(userIds[v], {
            phase: 'done',
            part2Index: 6,
            doneAt: nowIso,
            continued: 1,
            finalized: 1,
            finalizedAt: nowIso,
          });
        }
      } else {
        const fullVoters = [1, 2, 3, 4, 5, 6, 9];
        fullVoters.forEach((u, ordinal) => {
          insertFullVotes(userIds[u], ordinal, userIds, finalIds);
          const finalized = key === 'etapa3' && (u === 2 || u === 4) ? 1 : 0;
          setProgress(userIds[u], {
            phase: 'done',
            part2Index: 6,
            doneAt: nowIso,
            continued: 1,
            finalized,
            finalizedAt: finalized ? nowIso : null,
          });
        });
        if (key === 'etapa3') {
          insertPartialVotes(userIds[7], userIds, finalIds, 7); // Hugo
        } else {
          insertPartialVotes(userIds[0], userIds, finalIds, 7); // Ana
        }
      }
    });
  }
  return { key, now: nowIso };
}

export function describeUserStatus(scenarioKey, userRow, progress, votesCount, now) {
  const stage = getStage(now);
  const config = getConfig(now);
  if (stage === 'etapa1') {
    if (config.stage1.unlimitedActive) {
      const remaining = Math.max(0, 40 - userRow.n_proposals);
      return `${userRow.n_proposals} proposta(s) — propostas ilimitadas (pode adicionar até completar 40 no total; individual restante: ${remaining})`;
    }
    const remaining = Math.max(0, 4 - userRow.n_proposals);
    return userRow.n_proposals > 0
      ? `${userRow.n_proposals} proposta(s) — ainda pode adicionar ${remaining}`
      : 'Nenhuma proposta ainda — pode adicionar até 4';
  }
  if (stage === 'etapa2') {
    if (progress.stage2_phase === 'done') return 'Etapa 2 concluída → abre o Dashboard';
    if (progress.stage2_phase === 'part2') {
      return `Etapa 2, parte 2 — respondendo a categoria ${progress.stage2_part2_index + 1} de 6`;
    }
    if (userRow.n_selecions === 6) return 'Etapa 2, parte 1 completa (6/6) → confirmação e parte 2';
    return `Etapa 2, parte 1 — ${userRow.n_selecions}/6 selecionada(s)`;
  }
  const freeNow = now.getTime() >= getDeadlines(now).stage3FreeAt.getTime();
  if (progress.stage3_finalized) {
    return `Votou e finalizou (${votesCount}/20 votos) → Dashboard (Finalizado)`;
  }
  if (progress.stage3_continued) {
    return `Votou (${votesCount}/20 votos) e clicou em Continuar → Dashboard`;
  }
  if (votesCount > 0) {
    if (progress.stage2_phase !== 'done') return `Etapa 3 — ${votesCount}/20 votos (pulou a etapa 2)`;
    return `Etapa 3 — ${votesCount}/20 votos (parcial)${freeNow ? ' — Continuar liberado pelo horário' : ' — Continuar bloqueado até completar'}`;
  }
  return 'Etapa 3 — ainda não votou';
}

export function getMockState() {
  if (process.env.ENABLE_MOCK !== 'true') return { enabled: false };
  const now = getNow();
  const config = getConfig(now);
  const activeScenario = getSetting('mock_scenario');
  const userRows = db.prepare('SELECT id, nome, foto, n_proposals, n_selecions FROM users ORDER BY id ASC').all();
  const progressRows = db.prepare('SELECT * FROM user_progress').all();
  const progressByUser = new Map(progressRows.map((p) => [p.user_id, p]));
  const voteCounts = db.prepare('SELECT user, COUNT(*) AS c FROM votes GROUP BY user').all();
  const votesByUser = new Map(voteCounts.map((v) => [v.user, v.c]));
  const recommendedName = SCENARIOS[activeScenario]?.recommended || SCENARIOS.etapa1.recommended;

  const users = userRows.map((u) => ({
    id: u.id,
    nome: u.nome,
    foto: u.foto || null,
    n_proposals: u.n_proposals,
    n_selecions: u.n_selecions,
    votesCount: votesByUser.get(u.id) || 0,
    recommended: u.nome === recommendedName,
    status: progressByUser.has(u.id)
      ? describeUserStatus(activeScenario, u, progressByUser.get(u.id), votesByUser.get(u.id) || 0, now)
      : 'Sem progresso',
  }));

  const scenarios = Object.entries(SCENARIOS).map(([key, s]) => ({
    key,
    title: s.title,
    description: s.description,
    whenISO: new Date(s.now).toISOString(),
    whenLabel: formatDateTimeBR(new Date(s.now)),
    recommended: s.recommended,
    recommendedNote: s.recommendedNote,
    tags: s.tags,
    active: key === activeScenario && config.mockActive,
  }));

  return {
    enabled: true,
    activeScenario,
    mockActive: config.mockActive,
    now: now.toISOString(),
    nowLabel: formatDateTimeBR(now),
    stage: config.stage,
    scenarios,
    users,
    password: MOCK_PASSWORD,
  };
}
