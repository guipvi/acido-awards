import { getStoredLang, translateServerMessage } from './i18n.js';

export class ApiError extends Error {
  constructor(status, data) {
    const raw = data?.error || `Erro ${status}`;
    super(translateServerMessage(getStoredLang(), raw));
    this.status = status;
    this.data = data || {};
    this.code = data?.code;
    this.redirect = data?.redirect;
    this.rawMessage = raw;
  }
}

export async function api(path, { method = 'GET', body } = {}) {
  const lang = getStoredLang();
  const opts = {
    method,
    credentials: 'include',
    headers: {
      'Accept-Language': lang === 'es' ? 'es' : 'pt-BR',
    },
  };
  if (body !== undefined) {
    opts.headers['Content-Type'] = 'application/json';
    opts.body = JSON.stringify(body);
  }
  let res;
  try {
    res = await fetch(`/api${path}`, opts);
  } catch {
    throw new ApiError(0, { error: 'Não foi possível conectar ao servidor. Tente novamente.' });
  }
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  if (!res.ok) throw new ApiError(res.status, data);
  return data;
}

/* Limite folgado para a foto (em bytes). */
export const MAX_PHOTO_BYTES = 5_000_000;

const PHOTO_TYPES = /^image\/(png|jpeg|webp|gif)$/;

/* Calcula quantos bytes a imagem original tinha a partir do data URL base64. */
export function dataUrlBytes(dataUrl) {
  const comma = String(dataUrl).indexOf(',');
  if (comma < 0) return 0;
  const b64 = String(dataUrl).slice(comma + 1);
  const padding = b64.endsWith('==') ? 2 : b64.endsWith('=') ? 1 : 0;
  return Math.floor((b64.length * 3) / 4) - padding;
}

function readAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Não foi possível ler a imagem.'));
    reader.readAsDataURL(file);
  });
}

/*
 * Redimensiona/recomprime via canvas até caber no limite.
 * Fotos de câmera de celular costumam ter vários MB, então sem isso
 * o botão "Tirar foto" nunca funcionaria com o limite de 1,5 MB.
 */
async function shrinkToFit(file, maxBytes) {
  if (!/^image\/(png|jpeg|webp|heic|heif)$/.test(file.type)) return null;
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Não foi possível ler a imagem.'));
      el.src = url;
    });
    let scale = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight) || 1);
    for (let attempt = 0; attempt < 10; attempt++) {
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const quality = Math.max(0.5, 0.9 - attempt * 0.05);
      const dataUrl = canvas.toDataURL('image/jpeg', quality);
      if (dataUrlBytes(dataUrl) <= maxBytes) return dataUrl;
      scale *= 0.8;
    }
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function fileToDataUrl(file, maxBytes = MAX_PHOTO_BYTES) {
  const fail = (message) => new Error(translateServerMessage(getStoredLang(), message));
  if (!file) throw fail('Escolha uma imagem.');
  const raw = await readAsDataUrl(file);
  if (dataUrlBytes(raw) <= maxBytes) {
    if (!PHOTO_TYPES.test(file.type)) throw fail('Use uma imagem PNG, JPG, WEBP ou GIF.');
    return raw;
  }
  const shrunk = await shrinkToFit(file, maxBytes);
  if (shrunk && dataUrlBytes(shrunk) <= maxBytes) return shrunk;
  throw fail('A imagem é grande demais. Use uma foto menor ou tire outra.');
}

export function formatDateBR(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return new Intl.DateTimeFormat(getStoredLang() === 'es' ? 'es-ES' : 'pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

export function stageLabel(stage) {
  switch (stage) {
    case 'etapa1':
      return 'Etapa 1';
    case 'etapa2':
      return 'Etapa 2';
    case 'etapa3':
      return 'Etapa 3';
    default:
      return 'Final';
  }
}
