import crypto from 'node:crypto';
import { db, HttpError } from './db.js';

const SESSION_COOKIE = 'acido_session';
const DEVICE_COOKIE = 'acido_device';
const SESSION_DAYS = 30;

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(password), salt, 32).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password, stored) {
  try {
    const [salt, hash] = String(stored).split(':');
    if (!salt || !hash) return false;
    const derived = crypto.scryptSync(String(password), salt, 32);
    const expected = Buffer.from(hash, 'hex');
    return derived.length === expected.length && crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function validatePhoto(foto) {
  if (foto === null || foto === undefined || foto === '') return null;
  if (typeof foto !== 'string') throw new HttpError(400, 'Foto inválida.');
  const m = /^data:image\/(png|jpeg|jpg|webp|gif);base64,([A-Za-z0-9+/=]+)$/.exec(foto);
  if (!m) throw new HttpError(400, 'Formato de foto inválido. Use PNG, JPG, WEBP ou GIF.');
  const bytes = Buffer.from(m[2], 'base64').length;
  if (bytes > 5_000_000) throw new HttpError(400, 'A foto deve ter no máximo 5 MB.');
  return foto;
}

export function createSession(res, userId) {
  const id = crypto.randomBytes(32).toString('hex');
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  db.prepare('INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)').run(id, userId, expires.toISOString());
  res.cookie(SESSION_COOKIE, id, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_DAYS * 24 * 60 * 60 * 1000,
  });
  return id;
}

export function destroySession(req, res) {
  const sid = req.cookies?.[SESSION_COOKIE];
  if (sid) db.prepare('DELETE FROM sessions WHERE id = ?').run(sid);
  res.clearCookie(SESSION_COOKIE, { path: '/' });
}

export function ensureDeviceCookie(req, res, next) {
  let deviceId = req.cookies?.[DEVICE_COOKIE];
  if (!deviceId || !/^[a-zA-Z0-9-]{8,64}$/.test(deviceId)) {
    deviceId = crypto.randomUUID();
    res.cookie(DEVICE_COOKIE, deviceId, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 365 * 24 * 60 * 60 * 1000,
    });
  }
  req.deviceId = deviceId;
  next();
}

export function attachUser(req, res, next) {
  const sid = req.cookies?.[SESSION_COOKIE];
  if (!sid) return next();
  const row = db
    .prepare(
      `SELECT u.id, u.nome, u.foto, u.dispositivo, u.n_proposals, u.n_selecions, s.expires_at
       FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.id = ?`
    )
    .get(sid);
  if (row && new Date(row.expires_at).getTime() > Date.now()) {
    req.user = {
      id: row.id,
      nome: row.nome,
      foto: row.foto,
      dispositivo: row.dispositivo,
      n_proposals: row.n_proposals,
      n_selecions: row.n_selecions,
    };
  }
  next();
}

export function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Você precisa entrar para continuar.' });
  next();
}

export function publicUser(user) {
  return {
    id: user.id,
    nome: user.nome,
    foto: user.foto || null,
    n_proposals: user.n_proposals,
    n_selecions: user.n_selecions,
  };
}
