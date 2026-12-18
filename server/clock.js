import { DateTime } from 'luxon';
import { db, getSetting } from './db.js';

export const APP_TZ = process.env.APP_TZ || 'America/Sao_Paulo';

const MONTHS = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];

function envDate(name) {
  const raw = process.env[name];
  if (!raw) return null;
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return null;
  return d;
}

function zoneDate(year, month, day, hour = 0, minute = 0, second = 0, ms = 0) {
  const dt = DateTime.fromObject(
    { year, month, day, hour, minute, second, millisecond: ms },
    { zone: APP_TZ }
  );
  if (!dt.isValid) throw new Error(`Data inválida: ${dt.invalidReason}`);
  return dt.toJSDate();
}

export function getMockNow() {
  const v = getSetting('mock_now');
  if (!v) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function getNow() {
  return getMockNow() || new Date();
}

export function getEventYear(now) {
  const envYear = Number.parseInt(process.env.EVENT_YEAR || '', 10);
  if (Number.isFinite(envYear) && envYear > 2000) return envYear;
  const local = DateTime.fromJSDate(now).setZone(APP_TZ);
  return local.month >= 7 ? local.year : local.year - 1;
}

export function getDeadlines(now) {
  const year = getEventYear(now);
  const stage1Deadline = envDate('STAGE1_DEADLINE') || zoneDate(year, 12, 23, 23, 59, 59, 999);
  const unlimitedFrom = envDate('UNLIMITED_FROM') || zoneDate(year, 12, 23, 0, 0, 0, 0);
  const stage2Deadline = envDate('STAGE2_DEADLINE') || zoneDate(year, 12, 29, 23, 59, 59, 999);
  const stage3FreeAt = envDate('STAGE3_FREE_AT') || zoneDate(year, 12, 31, 0, 0, 0, 0);
  const stage3Deadline = envDate('STAGE3_DEADLINE') || zoneDate(year + 1, 1, 1, 5, 0, 0, 0);
  return {
    eventYear: year,
    stage1Deadline,
    unlimitedFrom,
    stage2Deadline,
    stage3FreeAt,
    stage3Deadline,
  };
}

export function getStage(now = getNow()) {
  const d = getDeadlines(now);
  const t = now.getTime();
  if (t < d.stage1Deadline.getTime()) return 'etapa1';
  if (t < d.stage2Deadline.getTime()) return 'etapa2';
  if (t < d.stage3Deadline.getTime()) return 'etapa3';
  return 'final';
}

export function isUnlimitedActive(now = getNow()) {
  const d = getDeadlines(now);
  return now.getTime() >= d.unlimitedFrom.getTime();
}

export function formatDateTimeBR(date) {
  const dt = DateTime.fromJSDate(date).setZone(APP_TZ).setLocale('pt-BR');
  return dt.toFormat("dd/MM/yyyy 'às' HH:mm");
}

export function formatDayMonthBR(date) {
  const dt = DateTime.fromJSDate(date).setZone(APP_TZ);
  return `${dt.day} de ${MONTHS[dt.month - 1]}`;
}

export function getConfig(now = getNow()) {
  const d = getDeadlines(now);
  const stage = getStage(now);
  const mockNow = getMockNow();
  const unlimitedActive = now.getTime() >= d.unlimitedFrom.getTime();
  const year = d.eventYear;
  return {
    now: now.toISOString(),
    stage,
    eventYear: year,
    timezone: APP_TZ,
    mockEnabled: process.env.ENABLE_MOCK === 'true',
    mockActive: !!mockNow,
    mockNow: mockNow ? mockNow.toISOString() : null,
    deadlines: {
      etapa1: d.stage1Deadline.toISOString(),
      unlimitedFrom: d.unlimitedFrom.toISOString(),
      etapa2: d.stage2Deadline.toISOString(),
      etapa3FreeAt: d.stage3FreeAt.toISOString(),
      etapa3: d.stage3Deadline.toISOString(),
    },
    labels: {
      etapa1Deadline: formatDateTimeBR(d.stage1Deadline),
      unlimitedFrom: formatDayMonthBR(d.unlimitedFrom),
      etapa2Deadline: formatDateTimeBR(d.stage2Deadline),
      etapa3FreeAt: formatDateTimeBR(d.stage3FreeAt),
      etapa3Deadline: formatDateTimeBR(d.stage3Deadline),
      etapa3Day: `${formatDayMonthBR(d.stage3Deadline)} às 05:00`,
    },
    stage1: {
      perUserLimit: 4,
      unlimitedPerUserLimit: 40,
      globalLimit: 40,
      unlimitedActive,
    },
  };
}
