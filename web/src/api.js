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

export function fileToDataUrl(file, maxBytes = 1_500_000) {
  const fail = (message) => new Error(translateServerMessage(getStoredLang(), message));
  return new Promise((resolve, reject) => {
    if (!file) return reject(fail('Escolha uma imagem.'));
    if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) {
      return reject(fail('Use uma imagem PNG, JPG, WEBP ou GIF.'));
    }
    if (file.size > maxBytes) {
      return reject(fail('A imagem deve ter no máximo 1,5 MB.'));
    }
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(fail('Não foi possível ler a imagem.'));
    reader.readAsDataURL(file);
  });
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
