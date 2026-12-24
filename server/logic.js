import crypto from 'node:crypto';
import { db, tx, HttpError } from './db.js';
import {
  getNow,
  getStage,
  getDeadlines,
  formatDateTimeBR,
  getConfig,
} from './clock.js';

/* ------------------------------------------------------------------ */
/* Utilidades gerais                                                   */
/* ------------------------------------------------------------------ */

/* Embaralha (Fisher-Yates) para exibir opções em ordem aleatória. */
function shuffleArray(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function findUserById(id) {
  return db.prepare('SELECT id, nome, foto, n_proposals, n_selecions, dispositivo FROM users WHERE id = ?').get(id);
}

export function ensureProgress(userId) {
  db.prepare('INSERT OR IGNORE INTO user_progress (user_id) VALUES (?)').run(userId);
  return db.prepare('SELECT * FROM user_progress WHERE user_id = ?').get(userId);
}

export function getProgress(userId) {
  return ensureProgress(userId);
}

export function getUserHomeRoute(userId, now = getNow()) {
  const stage = getStage(now);
  if (stage === 'etapa1') return '/etapa1';
  const progress = getProgress(userId);
  if (stage === 'etapa2') {
    return progress.stage2_phase === 'done' ? '/dashboard' : '/etapa2';
  }
  if (stage === 'etapa3') {
    if (progress.stage3_finalized || progress.stage3_continued) return '/dashboard';
    const votes = db
      .prepare(
        `SELECT COUNT(*) AS total,
                SUM(CASE WHEN c = 2 THEN 1 ELSE 0 END) AS complete
         FROM (
           SELECT user_voted, COUNT(*) AS c FROM votes WHERE user = ? GROUP BY user_voted
         )`
      )
      .get(userId);
    const totalUsers = db.prepare('SELECT COUNT(*) AS c FROM users').get().c;
    if (totalUsers > 0 && (votes.complete || 0) >= totalUsers) return '/dashboard';
    return '/etapa3';
  }
  return '/dashboard';
}

function shuffle(arr, rng = Math.random) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function gcd(a, b) {
  while (b) [a, b] = [b, a % b];
  return a || 1;
}

function ratioKey(pos, total) {
  const g = gcd(pos, total);
  return `${pos / g}/${total / g}`;
}

function parseRatio(key) {
  const [p, q] = key.split('/').map(Number);
  return { p, q };
}

/* ------------------------------------------------------------------ */
/* Seleção final das 20 categorias (awards-selection + relations)      */
/* ------------------------------------------------------------------ */

function buildComponents(awardIds, edges) {
  const parent = new Map(awardIds.map((id) => [id, id]));
  const find = (x) => {
    let r = x;
    while (parent.get(r) !== r) r = parent.get(r);
    while (parent.get(x) !== r) {
      const next = parent.get(x);
      parent.set(x, r);
      x = next;
    }
    return r;
  };
  const union = (a, b) => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent.set(rb, ra);
  };
  for (const e of edges) union(e.a, e.b);
  const groupsMap = new Map();
  for (const id of awardIds) {
    const root = find(id);
    if (!groupsMap.has(root)) groupsMap.set(root, []);
    groupsMap.get(root).push(id);
  }
  return [...groupsMap.values()];
}

export function computeFinalCategories(rng = Math.random) {
  const awards = db.prepare('SELECT id, nome FROM awards ORDER BY id').all();
  if (!awards.length) return [];
  const awardIds = awards.map((a) => a.id);
  const awardMap = new Map(awards.map((a) => [a.id, a]));
  const target = Math.min(20, awards.length);

  const votes = new Map(awardIds.map((id) => [id, 0]));
  for (const row of db.prepare('SELECT id_award, COUNT(*) AS c FROM awards_selection GROUP BY id_award').all()) {
    if (votes.has(row.id_award)) votes.set(row.id_award, row.c);
  }

  // analyses: pairKey -> Map(userId -> related bool)
  const analyses = new Map();
  const relationRows = db
    .prepare('SELECT id_award1, id_award2, user, related FROM awards_relations ORDER BY id ASC')
    .all();
  for (const r of relationRows) {
    if (r.id_award1 === r.id_award2) continue;
    if (!votes.has(r.id_award1) || !votes.has(r.id_award2)) continue;
    const a = Math.min(r.id_award1, r.id_award2);
    const b = Math.max(r.id_award1, r.id_award2);
    const key = `${a}:${b}`;
    if (!analyses.has(key)) analyses.set(key, new Map());
    const m = analyses.get(key);
    const prev = m.get(r.user);
    const val = !!r.related;
    // Linhas espelhadas têm o mesmo valor; em caso de dado legado divergente,
    // prevalece a linha mais recente (id maior).
    if (prev === undefined) m.set(r.user, val);
    else if (prev !== val) m.set(r.user, val);
  }

  const activeEdges = [];
  for (const [key, m] of analyses) {
    const total = m.size;
    if (!total) continue;
    let pos = 0;
    for (const val of m.values()) if (val) pos++;
    if (pos * 2 < total) continue; // menos de 50% -> não mescla
    const [a, b] = key.split(':').map(Number);
    activeEdges.push({ key, a, b, pos, total, ratio: ratioKey(pos, total) });
  }

  let remainingEdges = [...activeEdges];
  let components = buildComponents(awardIds, remainingEdges);

  if (components.length < target) {
    // Desconsidera relações em ordem decrescente de índice de relacionamento
    // até ser possível fechar as 20 categorias.
    const tiers = new Map();
    for (const e of activeEdges) {
      if (!tiers.has(e.ratio)) tiers.set(e.ratio, []);
      tiers.get(e.ratio).push(e);
    }
    const sortedTierKeys = [...tiers.keys()].sort((k1, k2) => {
      const r1 = parseRatio(k1);
      const r2 = parseRatio(k2);
      return r2.p * r1.q - r1.p * r2.q;
    });
    const removed = new Set();
    let reached = false;
    for (const tierKey of sortedTierKeys) {
      const tierEdges = shuffle(tiers.get(tierKey), rng);
      for (const e of tierEdges) {
        removed.add(e.key);
        const testEdges = activeEdges.filter((x) => !removed.has(x.key));
        const testComponents = buildComponents(awardIds, testEdges);
        if (testComponents.length >= target) {
          remainingEdges = testEdges;
          components = testComponents;
          reached = true;
          break;
        }
      }
      if (reached) break;
    }
    if (!reached) {
      remainingEdges = [];
      components = buildComponents(awardIds, remainingEdges);
    }
  }

  const groups = components.map((memberIds) => {
    const totalVotes = memberIds.reduce((sum, id) => sum + (votes.get(id) || 0), 0);
    return { memberIds: [...memberIds].sort((a, b) => a - b), totalVotes };
  });

  let selectedGroups;
  if (groups.length <= target) {
    selectedGroups = groups;
  } else {
    const sorted = [...groups].sort((a, b) => b.totalVotes - a.totalVotes);
    const cutoffVotes = sorted[target - 1].totalVotes;
    const above = sorted.filter((g) => g.totalVotes > cutoffVotes);
    const tied = shuffle(sorted.filter((g) => g.totalVotes === cutoffVotes), rng);
    selectedGroups = [...above, ...tied.slice(0, target - above.length)];
  }

  const chosen = selectedGroups.map((group) => {
    const maxVotes = Math.max(...group.memberIds.map((id) => votes.get(id) || 0));
    const candidates = group.memberIds.filter((id) => (votes.get(id) || 0) === maxVotes);
    const canonicalId = candidates.length === 1 ? candidates[0] : shuffle(candidates, rng)[0];
    return {
      awardId: canonicalId,
      name: awardMap.get(canonicalId).nome,
      memberIds: group.memberIds,
      totalVotes: group.totalVotes,
    };
  });

  chosen.sort((a, b) => b.totalVotes - a.totalVotes || a.awardId - b.awardId);
  return chosen;
}

export function getFinalCategories() {
  return db
    .prepare('SELECT award_id, name, member_ids, total_votes, rank FROM final_categories ORDER BY rank ASC')
    .all()
    .map((r) => ({
      award_id: r.award_id,
      name: r.name,
      member_ids: JSON.parse(r.member_ids),
      total_votes: r.total_votes,
      rank: r.rank,
    }));
}

export function ensureFinalCategories(rng = Math.random) {
  const existing = getFinalCategories();
  if (existing.length) return existing;
  return tx(() => {
    const again = getFinalCategories();
    if (again.length) return again;
    const result = computeFinalCategories(rng);
    const nowIso = new Date().toISOString();
    const ins = db.prepare(
      'INSERT INTO final_categories (award_id, name, member_ids, total_votes, rank, created_at) VALUES (?, ?, ?, ?, ?, ?)'
    );
    result.forEach((c, idx) => {
      ins.run(c.awardId, c.name, JSON.stringify(c.memberIds), c.totalVotes, idx + 1, nowIso);
    });
    return getFinalCategories();
  });
}

export function sortFinalCategoriesByName(cats) {
  return [...cats].sort((a, b) =>
    a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' })
  );
}

/* ------------------------------------------------------------------ */
/* Etapa 2: seleções e relações                                        */
/* ------------------------------------------------------------------ */

function selectedAwardsFor(userId) {
  return db
    .prepare(
      `SELECT a.id, a.nome, a.user_proposal AS userProposal
       FROM awards_selection s JOIN awards a ON a.id = s.id_award
       WHERE s.id_usuario = ? ORDER BY a.id ASC`
    )
    .all(userId);
}

function allAwards() {
  return db
    .prepare(
      `SELECT a.id, a.nome, a.user_proposal AS userProposal, u.nome AS proposer
       FROM awards a JOIN users u ON u.id = a.user_proposal
       ORDER BY a.id ASC`
    )
    .all();
}

export function getStage2Data(userId) {
  const progress = getProgress(userId);
  const selected = selectedAwardsFor(userId);
  if (progress.stage2_phase === 'part2' && progress.stage2_part2_index >= selected.length) {
    db.prepare(
      "UPDATE user_progress SET stage2_phase = 'done', stage2_done_at = COALESCE(stage2_done_at, ?) WHERE user_id = ?"
    ).run(new Date().toISOString(), userId);
    return { phase: 'done', redirect: '/dashboard' };
  }
  const selectedIds = selected.map((a) => a.id);
  return {
    phase: progress.stage2_phase,
    part2Index: progress.stage2_part2_index,
    selections: selectedIds,
    awards: shuffleArray(allAwards()),
    limit: 6,
  };
}

export function selectStage2Award(userId, awardId) {
  const progress = getProgress(userId);
  if (progress.stage2_phase !== 'part1') throw new HttpError(409, 'As seleções já foram confirmadas.');
  const award = db.prepare('SELECT id FROM awards WHERE id = ?').get(awardId);
  if (!award) throw new HttpError(404, 'Categoria não encontrada.');
  return tx(() => {
    const existing = db
      .prepare('SELECT 1 AS x FROM awards_selection WHERE id_usuario = ? AND id_award = ?')
      .get(userId, awardId);
    if (existing) return { selections: selectedAwardsFor(userId).map((a) => a.id) };
    const count = db
      .prepare('SELECT COUNT(*) AS c FROM awards_selection WHERE id_usuario = ?')
      .get(userId).c;
    if (count >= 6) throw new HttpError(400, 'Você só pode selecionar 6 categorias.');
    db.prepare('INSERT INTO awards_selection (id_usuario, id_award) VALUES (?, ?)').run(userId, awardId);
    db.prepare(
      'UPDATE users SET n_selecions = (SELECT COUNT(*) FROM awards_selection WHERE id_usuario = ?) WHERE id = ?'
    ).run(userId, userId);
    return { selections: selectedAwardsFor(userId).map((a) => a.id) };
  });
}

export function deselectStage2Award(userId, awardId) {
  const progress = getProgress(userId);
  if (progress.stage2_phase !== 'part1') throw new HttpError(409, 'As seleções já foram confirmadas.');
  return tx(() => {
    db.prepare('DELETE FROM awards_selection WHERE id_usuario = ? AND id_award = ?').run(userId, awardId);
    db.prepare(
      'UPDATE users SET n_selecions = (SELECT COUNT(*) FROM awards_selection WHERE id_usuario = ?) WHERE id = ?'
    ).run(userId, userId);
    return { selections: selectedAwardsFor(userId).map((a) => a.id) };
  });
}

export function continueStage2Part1(userId) {
  const progress = getProgress(userId);
  if (progress.stage2_phase !== 'part1') throw new HttpError(409, 'Você já avançou para a parte 2.');
  const count = db.prepare('SELECT COUNT(*) AS c FROM awards_selection WHERE id_usuario = ?').get(userId).c;
  if (count !== 6) throw new HttpError(400, 'Selecione 6 categorias para continuar.');
  db.prepare("UPDATE user_progress SET stage2_phase = 'part2', stage2_part2_index = 0 WHERE user_id = ?").run(userId);
  return { phase: 'part2', part2Index: 0 };
}

/* Remove todas as seleções e relações da etapa 2 do usuário (volta para a parte 1). */
export function resetStage2(userId) {
  const progress = getProgress(userId);
  if (progress.stage3_continued || progress.stage3_finalized) {
    throw new HttpError(
      'Não é possível resetar a etapa 2 depois que a etapa 3 começou.',
      { code: 'STAGE3_LOCKED' }
    );
  }
  db.prepare('DELETE FROM awards_selection WHERE id_usuario = ?').run(userId);
  db.prepare('DELETE FROM awards_relations WHERE user = ?').run(userId);
  db.prepare(
    "UPDATE user_progress SET stage2_phase = 'part1', stage2_part2_index = 0, stage2_done_at = NULL WHERE user_id = ?"
  ).run(userId);
  db.prepare(
    'UPDATE users SET n_selecions = (SELECT COUNT(*) FROM awards_selection WHERE id_usuario = ?) WHERE id = ?'
  ).run(userId, userId);
  return getStage2Data(userId);
}

function getExistingRelationMap(userId, awardId) {
  const rows = db
    .prepare(
      `SELECT id_award1, id_award2, related FROM awards_relations
       WHERE user = ? AND (id_award1 = ? OR id_award2 = ?) ORDER BY id ASC`
    )
    .all(userId, awardId, awardId);
  const map = new Map();
  for (const r of rows) {
    const other = r.id_award1 === awardId ? r.id_award2 : r.id_award1;
    if (other === awardId) continue;
    if (r.id_award1 === awardId) map.set(other, !!r.related);
    else if (!map.has(other)) map.set(other, !!r.related);
  }
  return map;
}

export function analyzeRelations(userId, awardId, relatedAwardIds, confirmInconsistency = false) {
  const award = db.prepare('SELECT id, nome FROM awards WHERE id = ?').get(awardId);
  if (!award) throw new HttpError(404, 'Categoria não encontrada.');
  const others = db.prepare('SELECT id, nome FROM awards WHERE id != ? ORDER BY id ASC').all(awardId);
  const otherIds = new Set(others.map((o) => o.id));
  const desiredSet = new Set();
  for (const raw of Array.isArray(relatedAwardIds) ? relatedAwardIds : []) {
    const id = Number(raw);
    if (!Number.isInteger(id) || !otherIds.has(id)) {
      throw new HttpError(400, 'Categoria inválida na lista de relações.');
    }
    desiredSet.add(id);
  }

  const existing = getExistingRelationMap(userId, awardId);
  const conflicts = [];
  for (const o of others) {
    const desired = desiredSet.has(o.id);
    if (existing.has(o.id) && existing.get(o.id) !== desired) {
      conflicts.push({ awardId: o.id, nome: o.nome, existing: existing.get(o.id), desired });
    }
  }
  if (conflicts.length && !confirmInconsistency) {
    return { inconsistency: true, conflicts };
  }

  tx(() => {
    const del = db.prepare(
      `DELETE FROM awards_relations
       WHERE user = ? AND ((id_award1 = ? AND id_award2 = ?) OR (id_award1 = ? AND id_award2 = ?))`
    );
    const ins = db.prepare(
      'INSERT INTO awards_relations (id_award1, id_award2, user, related) VALUES (?, ?, ?, ?)'
    );
    for (const o of others) {
      const desired = desiredSet.has(o.id) ? 1 : 0;
      del.run(userId, awardId, o.id, o.id, awardId);
      ins.run(awardId, o.id, userId, desired);
      ins.run(o.id, awardId, userId, desired);
    }
  });
  return { inconsistency: false, saved: true, conflicts: [] };
}

export function getPart2Data(userId) {
  const progress = getProgress(userId);
  if (progress.stage2_phase === 'done') return { done: true, redirect: '/dashboard' };
  if (progress.stage2_phase !== 'part2') throw new HttpError(409, 'Você precisa concluir a parte 1 primeiro.', { redirect: '/etapa2' });
  const selected = selectedAwardsFor(userId);
  const index = progress.stage2_part2_index;
  if (index >= selected.length) {
    db.prepare("UPDATE user_progress SET stage2_phase = 'done', stage2_done_at = ? WHERE user_id = ?").run(new Date().toISOString(), userId);
    return { done: true, redirect: '/dashboard' };
  }
  const current = selected[index];
  const others = shuffleArray(allAwards().filter((a) => a.id !== current.id));
  const existing = getExistingRelationMap(userId, current.id);
  const relatedIds = [...existing.entries()].filter(([, v]) => v).map(([k]) => k);
  return {
    done: false,
    index,
    total: selected.length,
    award: { id: current.id, nome: current.nome },
    awards: others,
    relatedIds,
  };
}

function advancePart2(userId, index, total) {
  const next = index + 1;
  if (next >= total) {
    db.prepare(
      "UPDATE user_progress SET stage2_phase = 'done', stage2_part2_index = ?, stage2_done_at = ? WHERE user_id = ?"
    ).run(next, new Date().toISOString(), userId);
    return { done: true, redirect: '/dashboard' };
  }
  db.prepare('UPDATE user_progress SET stage2_part2_index = ? WHERE user_id = ?').run(next, userId);
  return { done: false, nextIndex: next };
}

export function submitPart2(userId, { awardId, relatedAwardIds, skip, confirmInconsistency }) {
  const progress = getProgress(userId);
  if (progress.stage2_phase !== 'part2') throw new HttpError(409, 'Você não está na parte 2.');
  const selected = selectedAwardsFor(userId);
  const index = progress.stage2_part2_index;
  if (index >= selected.length) throw new HttpError(409, 'A parte 2 já foi concluída.', { redirect: '/dashboard' });
  const current = selected[index];
  if (Number(awardId) !== current.id) {
    throw new HttpError(409, 'A categoria atual mudou. Recarregue a página.', { code: 'OUTDATED' });
  }
  if (skip) {
    return tx(() => advancePart2(userId, index, selected.length));
  }
  const result = analyzeRelations(userId, current.id, relatedAwardIds, !!confirmInconsistency);
  if (result.inconsistency) return result;
  const advanced = tx(() => advancePart2(userId, index, selected.length));
  return { saved: true, inconsistency: false, conflicts: [], ...advanced };
}

/* ------------------------------------------------------------------ */
/* Etapa 3: votos e resultados                                         */
/* ------------------------------------------------------------------ */

function getStage3VotesForVoter(voterId) {
  return db
    .prepare(
      `SELECT v.user_voted AS targetId, v.award AS awardId
       FROM votes v JOIN final_categories f ON f.award_id = v.award
       WHERE v.user = ? ORDER BY f.name COLLATE NOCASE ASC`
    )
    .all(voterId);
}

export function getStage3State(userId, now = getNow()) {
  const cats = sortFinalCategoriesByName(ensureFinalCategories());
  const users = db.prepare('SELECT id, nome, foto FROM users ORDER BY nome COLLATE NOCASE ASC').all();
  const votes = getStage3VotesForVoter(userId);
  const byTarget = new Map();
  for (const v of votes) {
    if (!byTarget.has(v.targetId)) byTarget.set(v.targetId, []);
    byTarget.get(v.targetId).push(v.awardId);
  }
  const usersOut = users.map((u) => {
    const selections = byTarget.get(u.id) || [];
    return { id: u.id, nome: u.nome, foto: u.foto || null, selections, count: selections.length };
  });
  const completeCount = usersOut.filter((u) => u.count === 2).length;
  const totalUsers = usersOut.length;
  const allComplete = totalUsers > 0 && completeCount === totalUsers;
  const deadlines = getDeadlines(now);
  const freeNow = now.getTime() >= deadlines.stage3FreeAt.getTime();
  return {
    categories: cats.map((c) => ({ id: c.award_id, name: c.name })),
    users: usersOut,
    viewerId: userId,
    allComplete,
    canContinue: freeNow || allComplete,
    freeNow,
    completeCount,
    totalUsers,
    labels: {
      freeAt: formatDateTimeBR(deadlines.stage3FreeAt),
      deadline: formatDateTimeBR(deadlines.stage3Deadline),
    },
    deadlines: {
      freeAt: deadlines.stage3FreeAt.toISOString(),
      deadline: deadlines.stage3Deadline.toISOString(),
    },
  };
}

export function toggleStage3Vote(userId, targetUserId, awardId, selected, now = getNow()) {
  const target = db.prepare('SELECT id FROM users WHERE id = ?').get(targetUserId);
  if (!target) throw new HttpError(404, 'Usuário não encontrado.');
  const cat = db.prepare('SELECT award_id FROM final_categories WHERE award_id = ?').get(awardId);
  if (!cat) throw new HttpError(400, 'Categoria inválida.');
  if (selected) {
    const exists = db
      .prepare('SELECT 1 AS x FROM votes WHERE user = ? AND award = ? AND user_voted = ?')
      .get(userId, awardId, targetUserId);
    if (!exists) {
      tx(() => {
        const usedElsewhere = db
          .prepare('SELECT user_voted FROM votes WHERE user = ? AND award = ? LIMIT 1')
          .get(userId, awardId);
        if (usedElsewhere && usedElsewhere.user_voted !== targetUserId) {
          throw new HttpError(
            409,
            'Você já votou nesta categoria para outro usuário. Cada categoria só pode ser usada uma vez.',
            { code: 'CATEGORY_ALREADY_USED' }
          );
        }
        const count = db
          .prepare('SELECT COUNT(*) AS c FROM votes WHERE user = ? AND user_voted = ?')
          .get(userId, targetUserId).c;
        if (count >= 2) throw new HttpError(409, 'Você só pode votar no mesmo usuário 2 vezes.');
        db.prepare('INSERT INTO votes (user, award, user_voted) VALUES (?, ?, ?)').run(userId, awardId, targetUserId);
      });
    }
  } else {
    db.prepare('DELETE FROM votes WHERE user = ? AND award = ? AND user_voted = ?').run(userId, awardId, targetUserId);
  }
  return getStage3State(userId, now);
}

export function resetStage3VotesForTarget(userId, targetUserId, now = getNow()) {
  const target = db.prepare('SELECT id FROM users WHERE id = ?').get(targetUserId);
  if (!target) throw new HttpError(404, 'Usuário não encontrado.');
  db.prepare('DELETE FROM votes WHERE user = ? AND user_voted = ?').run(userId, targetUserId);
  return getStage3State(userId, now);
}

export function resetStage3AllVotes(userId, now = getNow()) {
  db.prepare('DELETE FROM votes WHERE user = ?').run(userId);
  return getStage3State(userId, now);
}

export function continueStage3(userId, now = getNow()) {
  const state = getStage3State(userId, now);
  if (!state.canContinue) {
    throw new HttpError(
      400,
      'Para continuar, dê 2 votos para cada usuário (ou aguarde a meia-noite de 31/12).'
    );
  }
  db.prepare('UPDATE user_progress SET stage3_continued = 1 WHERE user_id = ?').run(userId);
  return { redirect: '/dashboard' };
}

export function backStage3(userId) {
  db.prepare('UPDATE user_progress SET stage3_continued = 0, stage3_finalized = 0, stage3_finalized_at = NULL WHERE user_id = ?').run(userId);
  return { redirect: '/etapa3' };
}

export function finalizeStage3(userId) {
  db.prepare(
    'UPDATE user_progress SET stage3_continued = 1, stage3_finalized = 1, stage3_finalized_at = ? WHERE user_id = ?'
  ).run(new Date().toISOString(), userId);
  return { finalized: true };
}

/* ------------------------------------------------------------------ */
/* Resultados / dashboard / cards                                      */
/* ------------------------------------------------------------------ */

function pickTieBreak(contextKey, candidateIds) {
  const sorted = [...candidateIds].sort((a, b) => a - b);
  const row = db.prepare('SELECT chosen FROM tie_breaks WHERE context_key = ?').get(contextKey);
  if (row && sorted.includes(row.chosen)) return row.chosen;
  const chosen = sorted[crypto.randomInt(sorted.length)];
  db.prepare(
    'INSERT INTO tie_breaks (context_key, chosen) VALUES (?, ?) ON CONFLICT(context_key) DO UPDATE SET chosen = excluded.chosen'
  ).run(contextKey, chosen);
  return chosen;
}

export function computeResults() {
  const cats = getFinalCategories();
  const users = db.prepare('SELECT id, nome, foto FROM users').all();
  const userMap = new Map(users.map((u) => [u.id, u]));
  const wins = new Map(users.map((u) => [u.id, 0]));
  const winnerRows = [];
  const stmt = db.prepare(
    'SELECT user_voted AS uid, COUNT(*) AS c FROM votes WHERE award = ? GROUP BY user_voted ORDER BY c DESC, user_voted ASC'
  );
  for (const c of cats) {
    const rows = stmt.all(c.award_id);
    if (!rows.length) {
      winnerRows.push({ id: c.award_id, nome: c.name, winner: null, winnerVotes: 0 });
      continue;
    }
    const max = rows[0].c;
    const tiedRows = rows.filter((r) => r.c === max);
    let winnerId;
    if (tiedRows.length === 1) {
      winnerId = tiedRows[0].uid;
    } else {
      const key = `winner:${c.award_id}:${tiedRows.map((r) => `${r.uid}x${r.c}`).sort().join(',')}`;
      winnerId = pickTieBreak(key, tiedRows.map((r) => r.uid));
    }
    if (wins.has(winnerId)) wins.set(winnerId, wins.get(winnerId) + 1);
    const wu = userMap.get(winnerId);
    winnerRows.push({
      id: c.award_id,
      nome: c.name,
      winner: wu ? { id: wu.id, nome: wu.nome, foto: wu.foto || null } : null,
      winnerVotes: max,
    });
  }
  const ranking = users
    .map((u) => ({ id: u.id, nome: u.nome, foto: u.foto || null, wins: wins.get(u.id) || 0 }))
    .sort(
      (a, b) =>
        b.wins - a.wins || a.nome.localeCompare(b.nome, 'pt-BR', { sensitivity: 'base' })
    );
  const maxWins = ranking.length ? Math.max(...ranking.map((r) => r.wins)) : 0;
  return { categories: winnerRows, ranking, maxWins };
}

export function getUnlockInfo(now = getNow()) {
  const stage = getStage(now);
  const totalUsers = db.prepare('SELECT COUNT(*) AS c FROM users').get().c;
  const finalizedCount = db
    .prepare(
      `SELECT COUNT(*) AS c FROM user_progress p JOIN users u ON u.id = p.user_id WHERE p.stage3_finalized = 1`
    )
    .get().c;
  const allFinalized = totalUsers > 0 && finalizedCount >= totalUsers;
  const unlocked = stage === 'final' || (stage === 'etapa3' && allFinalized);
  return { stage, totalUsers, finalizedCount, allFinalized, unlocked };
}

export function getDashboardData(userId, now = getNow()) {
  const config = getConfig(now);
  const stage = config.stage;
  if (stage === 'etapa1') {
    throw new HttpError(409, 'O dashboard fica indisponível durante a etapa 1.', {
      code: 'STAGE1_LOCKED',
      redirect: '/etapa1',
    });
  }
  if (stage === 'etapa2') {
    const progress = getProgress(userId);
    if (progress.stage2_phase !== 'done') {
      throw new HttpError(409, 'Conclua a etapa 2 para acessar o dashboard.', {
        code: 'STAGE2_INCOMPLETE',
        redirect: '/etapa2',
      });
    }
    const ranking = db
      .prepare(
        `SELECT a.id, a.nome, COUNT(s.id_usuario) AS votes
         FROM awards a LEFT JOIN awards_selection s ON s.id_award = a.id
         GROUP BY a.id
         ORDER BY votes DESC, a.nome COLLATE NOCASE ASC`
      )
      .all();
    const maxVotes = ranking.length ? Math.max(...ranking.map((r) => r.votes)) : 0;
    return {
      stage,
      ranking,
      maxVotes,
      labels: { deadline: config.labels.etapa2Deadline },
    };
  }
  // etapa3 ou final
  ensureFinalCategories();
  const results = computeResults();
  const progress = getProgress(userId);
  const unlock = getUnlockInfo(now);
  return {
    stage,
    ranking: results.ranking,
    maxWins: results.maxWins,
    canVoteBack: stage === 'etapa3',
    stage3Finalized: !!progress.stage3_finalized,
    unlockCategories: unlock.unlocked,
    allFinalized: unlock.allFinalized,
    finalizedCount: unlock.finalizedCount,
    totalUsers: unlock.totalUsers,
    labels: {
      deadline: config.labels.etapa3Deadline,
      freeAt: config.labels.etapa3FreeAt,
    },
  };
}

export function getDashboardRelations(userId, awardId) {
  const award = db.prepare('SELECT id, nome FROM awards WHERE id = ?').get(awardId);
  if (!award) throw new HttpError(404, 'Categoria não encontrada.');
  const others = shuffleArray(allAwards().filter((a) => a.id !== award.id));
  const existing = getExistingRelationMap(userId, award.id);
  return {
    award: { id: award.id, nome: award.nome },
    awards: others,
    relatedIds: [...existing.entries()].filter(([, v]) => v).map(([k]) => k),
  };
}

export function getCategoriesCards(now = getNow()) {
  const unlock = getUnlockInfo(now);
  if (!unlock.unlocked) {
    throw new HttpError(403, 'As categorias serão liberadas após o prazo ou quando o último usuário finalizar.', {
      code: 'CATEGORIES_LOCKED',
    });
  }
  ensureFinalCategories();
  const results = computeResults();
  const cards = results.categories
    .map((c) => ({ id: c.id, nome: c.nome, winner: c.winner }))
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR', { sensitivity: 'base' }));
  return { categories: cards };
}
