import { db } from './db.js';

const MAX_TEXTS = 120;
const MAX_TEXT_LENGTH = 300;
const MAX_BATCH_CHARS = 1800;
const MAX_BATCH_ITEMS = 30;
const GOOGLE_TIMEOUT_MS = 8000;
const BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36';

/*
 * Glossário das categorias que já vêm nos cenários de mock. Garante traduções
 * naturais para esses nomes (o tradutor automático erra expressões como
 * "Mais Atrasado(a)" e "Melhor Churrasqueiro(a)"). Nomes propostos pelos
 * usuários continuam sendo traduzidos automaticamente pelo Google Translate.
 */
const PT_ES_GLOSSARY = {
  'Melhor Cozinheiro(a)': 'Mejor cocinero(a)',
  'Chef do Grupo': 'Chef del grupo',
  'Mais Atrasado(a)': 'Más atrasado(a)',
  'Rei do Atraso': 'Rey del retraso',
  'Melhor Playlist': 'Mejor playlist',
  'DJ Oficial da Turma': 'DJ oficial del grupo',
  'Pior Motorista': 'Peor conductor(a)',
  'Motorista Mais Perigoso': 'Conductor más peligroso',
  'Mais Cansado(a) do Grupo': 'El/La más cansado(a) del grupo',
  'Zumbi Oficial do Rolê': 'Zombi oficial de la salida',
  'Melhor Churrasqueiro(a)': 'Mejor asador(a)',
  'Mestre da Picanha': 'Maestro de la picanha',
  'Mais Dramático(a)': 'Más dramático(a)',
  'Rei/Rainha do Bufô': 'Rey/Reina de Bufô',
  'Melhor Piada': 'Mejor chiste',
  'Comediante da Galera': 'Comediante del grupo',
  'Mais Generoso(a)': 'Más generoso(a)',
  'Coração de Ouro': 'Corazón de oro',
  'Mais Tecnológico(a)': 'Más tecnológico(a)',
  'Suporte Técnico Oficial': 'Soporte técnico oficial',
  'Melhor Fotógrafo(a)': 'Mejor fotógrafo(a)',
  'Olho de Águia': 'Ojo de águila',
  'Mais Bagunceiro(a)': 'Más desordenado(a)',
  'Terror da Bagunça': 'Terror del desorden',
  'Melhor Argumentador(a)': 'Mejor argumentador(a)',
  'Advogado(a) do Grupo': 'Abogado(a) del grupo',
  'Mais Sortudo(a)': 'Más afortunado(a)',
  'Pé de Coelho': 'Pata de conejo',
  'Mais Estiloso(a)': 'Más elegante',
  'Look do Ano': 'Look del año',
  'Melhor Gamer': 'Mejor gamer',
  'Lenda do Videogame': 'Leyenda de los videojuegos',
  'Mais Pontual': 'Más puntual',
  'Relógio Suíço': 'Reloj suizo',
  'Melhor Karaokê': 'Mejor karaoke',
  'Voz de Ouro': 'Voz de oro',
  'Mais Econômico(a)': 'Más económico(a)',
  'Mão de Vaca': 'Tacaño(a)',
  'Melhor Anfitrião(ã)': 'Mejor anfitrión(ona)',
  'Casa Mais Acolhedora': 'Casa más acogedora',
};

function cacheGet(source, target) {
  const row = db
    .prepare('SELECT translated FROM translations WHERE source = ? AND target = ?')
    .get(source, target);
  return row ? row.translated : null;
}

function cacheSet(source, target, translated) {
  db.prepare(
    `INSERT INTO translations (source, target, translated, created_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(source, target) DO UPDATE SET translated = excluded.translated`
  ).run(source, target, translated, new Date().toISOString());
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function extractTranslated(data) {
  if (typeof data === 'string') return data;
  if (Array.isArray(data)) {
    if (data.length && data.every((item) => typeof item === 'string')) return data.join('');
    if (Array.isArray(data[0])) {
      if (Array.isArray(data[0][0])) {
        // formato translate_a/single: [[[texto, original, ...], ...], ...]
        return data[0].map((seg) => (Array.isArray(seg) ? seg[0] || '' : '')).join('');
      }
      return data[0].map((seg) => (typeof seg === 'string' ? seg : '')).join('');
    }
  }
  throw new Error('Formato de resposta inesperado');
}

async function fetchGoogle(url) {
  const res = await fetch(url, {
    signal: AbortSignal.timeout(GOOGLE_TIMEOUT_MS),
    headers: {
      'User-Agent': BROWSER_UA,
      Accept: '*/*',
      'Accept-Language': 'pt-BR,pt;q=0.9,es;q=0.8',
    },
  });
  if (!res.ok) {
    const err = new Error(`Google Translate respondeu ${res.status}`);
    err.status = res.status;
    throw err;
  }
  const data = await res.json();
  return extractTranslated(data);
}

/*
 * Chama o endpoint público do Google Translate. Usa três endpoints
 * equivalentes como alternativa e repete em caso de 429/5xx para reduzir
 * falhas temporárias de limite de uso.
 */
async function callGoogle(texts, target) {
  const normalized = texts.map((t) => String(t).replace(/\s*\r?\n+\s*/g, ' '));
  const q = encodeURIComponent(normalized.join('\n'));
  const sl = 'pt';
  const tl = encodeURIComponent(target);
  const providers = [
    `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${sl}&dt=t&tl=${tl}&q=${q}`,
    `https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=${sl}&tl=${tl}&q=${q}`,
    `https://translate.google.com/translate_a/single?client=gtx&sl=${sl}&dt=t&tl=${tl}&q=${q}`,
  ];

  let lastError = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    for (const url of providers) {
      try {
        const translatedText = await fetchGoogle(url);
        const lines = translatedText.split('\n').map((line) => line.trim());
        if (lines.length !== texts.length) {
          throw new Error('Quantidade de linhas traduzidas diferente da enviada');
        }
        return lines;
      } catch (err) {
        lastError = err;
        if (err.status && err.status !== 429 && err.status < 500) break;
      }
    }
    if (attempt === 0) await sleep(600);
  }
  throw lastError || new Error('Falha ao traduzir');
}

function makeChunks(texts) {
  const chunks = [];
  let current = [];
  let chars = 0;
  for (const text of texts) {
    if (
      current.length &&
      (current.length >= MAX_BATCH_ITEMS || chars + text.length > MAX_BATCH_CHARS)
    ) {
      chunks.push(current);
      current = [];
      chars = 0;
    }
    current.push(text);
    chars += text.length;
  }
  if (current.length) chunks.push(current);
  return chunks;
}

/*
 * Traduz textos livres (ex.: nomes de categorias propostos pelos usuários)
 * para o espanhol e guarda o resultado em cache no banco. Em caso de falha de
 * rede/API, devolve o próprio texto original, sem quebrar a página.
 */
export async function translateTexts(rawTexts, target = 'es') {
  const texts = [...new Set(
    (Array.isArray(rawTexts) ? rawTexts : [])
      .map((t) => String(t ?? '').trim().slice(0, MAX_TEXT_LENGTH))
      .filter(Boolean)
  )].slice(0, MAX_TEXTS);

  if (!texts.length) return {};
  if (target !== 'es') {
    const same = {};
    for (const text of texts) same[text] = text;
    return same;
  }

  const result = {};
  const missing = [];
  for (const text of texts) {
    const known = PT_ES_GLOSSARY[text];
    if (known) {
      result[text] = known;
      if (cacheGet(text, target) !== known) cacheSet(text, target, known);
      continue;
    }
    const cached = cacheGet(text, target);
    if (cached) result[text] = cached;
    else missing.push(text);
  }
  if (!missing.length) return result;

  for (const chunk of makeChunks(missing)) {
    try {
      const translated = await callGoogle(chunk, target);
      chunk.forEach((source, index) => {
        const dst = translated[index] || source;
        result[source] = dst;
        if (dst && dst !== source) cacheSet(source, target, dst);
      });
    } catch (err) {
      console.warn(`[translate] falha ao traduzir para ${target}: ${err.message}`);
      for (const source of chunk) result[source] = result[source] || source;
    }
  }
  return result;
}
