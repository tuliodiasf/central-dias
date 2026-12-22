// Check Dias: leitura de placa pela foto e transcrição de voz.
// A chave da IA fica só aqui no servidor. Só membro ativo do Check Dias (chk_membros) pode usar.
// A função confere o login por conta própria (por isso verify_jwt fica desligado no cadastro).
import { createClient } from 'npm:@supabase/supabase-js@2';

const URL_SB = Deno.env.get('SUPABASE_URL')!;
const SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const ANON = Deno.env.get('SUPABASE_ANON_KEY')!;
const KEY = Deno.env.get('OPENAI_API_KEY') || '';
const M_VISAO = (Deno.env.get('CHK_MODELOS_VISAO') || 'gpt-6-luna,gpt-6.1-terra,gpt-4.1-mini').split(',');
const M_VOZ = (Deno.env.get('CHK_MODELOS_VOZ') || 'gpt-transcribe,gpt-4o-transcribe,whisper-1').split(',');

const svc = createClient(URL_SB, SERVICE);
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};
const json = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...cors, 'content-type': 'application/json' } });

const VOCAB = 'Oficina mecânica. Quantidades sempre em algarismos (2 bieletas, 1 par de amortecedores). Termos comuns: pastilha, disco de freio, fluido DOT 4, coxim, bieleta, pivô, bandeja, terminal de direção, coifa, homocinética, amortecedor, batente, rolamento, cubo, correia dentada, tensor, bomba d\'água, válvula termostática, vela, bobina, bico injetor, corpo de borboleta, sonda lambda, catalisador, junta do cabeçote, retentor, cárter, filtro de óleo, filtro de ar, filtro de cabine, palheta, alinhamento, balanceamento, cambagem, scanner, código de falha.';

async function membro(req: Request) {
  const auth = req.headers.get('authorization') || '';
  if (!auth) return null;
  const uc = createClient(URL_SB, ANON, { global: { headers: { Authorization: auth } } });
  const { data: { user } } = await uc.auth.getUser();
  if (!user) return null;
  const { data } = await svc.from('chk_membros').select('id,oficina_id,papel').eq('user_id', user.id).eq('ativo', true).maybeSingle();
  return data ? { ...data, auth } : null;
}

function normPlaca(bruto: string): string | null {
  const s = (bruto || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const paraLetra: Record<string, string> = { '0': 'O', '1': 'I', '5': 'S', '8': 'B', '2': 'Z', '6': 'G' };
  const paraNum: Record<string, string> = { O: '0', Q: '0', D: '0', I: '1', L: '1', S: '5', B: '8', Z: '2', G: '6' };
  for (let i = 0; i + 7 <= s.length; i++) {
    const c = s.slice(i, i + 7).split('');
    for (const p of [0, 1, 2]) c[p] = paraLetra[c[p]] || c[p];
    for (const p of [3, 5, 6]) c[p] = paraNum[c[p]] || c[p];
    const t = c.join('');
    if (/^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$/.test(t)) return t;
  }
  return null;
}

async function lerPlaca(imagem: string) {
  const pergunta = 'Leia a placa do veículo brasileiro nesta foto. Responda somente com os 7 caracteres da placa, sem espaço e sem hífen. Se não for possível ler, responda NAO.';
  let ultimo = '';
  for (const model of M_VISAO) {
    const r = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST', headers: { Authorization: 'Bearer ' + KEY, 'content-type': 'application/json' },
      body: JSON.stringify({ model, messages: [{ role: 'user', content: [{ type: 'text', text: pergunta }, { type: 'image_url', image_url: { url: imagem } }] }] })
    });
    const j = await r.json().catch(() => null);
    if (!r.ok) { ultimo = model + ':' + r.status + ':' + String(j?.error?.code || j?.error?.type || ''); continue; }
    const txt = String(j?.choices?.[0]?.message?.content || '');
    return { placa: normPlaca(txt), lido: txt.slice(0, 40), modelo: model };
  }
  return { placa: null, lido: '', modelo: '', erro: ultimo };
}

async function transcrever(arq: Blob, nome: string) {
  let ultimo = '';
  for (const model of M_VOZ) {
    const fd = new FormData();
    fd.append('file', arq, nome);
    fd.append('model', model);
    fd.append('language', 'pt');
    fd.append('prompt', VOCAB);
    const r = await fetch('https://api.openai.com/v1/audio/transcriptions', { method: 'POST', headers: { Authorization: 'Bearer ' + KEY }, body: fd });
    const j = await r.json().catch(() => null);
    if (!r.ok) { ultimo = model + ':' + r.status + ':' + String(j?.error?.code || j?.error?.type || j?.error?.message || '').slice(0, 80); continue; }
    return { texto: String(j?.text || '').trim(), modelo: model };
  }
  return { texto: '', modelo: '', erro: ultimo };
}

// Pedido de peças falado: devolve uma lista com quantidade e nome, para o mecânico só conferir.
async function listaPecas(texto: string) {
  const instr = 'Você recebe a fala de um mecânico brasileiro pedindo peças. Responda somente um JSON no formato {"itens":[{"q":1,"nome":""}]}. Regras: uma linha por peça; "q" é a quantidade em número inteiro; "par", "dois", "duas", "os dois lados" valem 2; "jogo" ou "kit" contam como 1 unidade do jogo ou kit, a não ser que a pessoa diga quantos; sem quantidade dita, use 1. "nome" no singular, com a primeira letra maiúscula, mantendo posição e lado quando ditos (dianteiro, traseiro, esquerdo, direito) e a especificação (DOT 4, 5W30). Quando houver unidade de medida (litro, metro), mantenha no nome, por exemplo "Litro de óleo 5W30". Não invente peça que não foi dita e não repita a mesma peça. Se a fala não tiver nenhuma peça, responda {"itens":[]}.';
  for (const model of M_VISAO) {
    const r = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST', headers: { Authorization: 'Bearer ' + KEY, 'content-type': 'application/json' },
      body: JSON.stringify({ model, response_format: { type: 'json_object' }, messages: [{ role: 'system', content: instr }, { role: 'user', content: texto }] })
    });
    const j = await r.json().catch(() => null);
    if (!r.ok) continue;
    try {
      const o = JSON.parse(String(j?.choices?.[0]?.message?.content || '{}'));
      const itens = (Array.isArray(o.itens) ? o.itens : []).map((i: any) => ({ q: Math.max(1, Math.min(99, parseInt(i?.q, 10) || 1)), nome: String(i?.nome || '').trim().slice(0, 80) })).filter((i: any) => i.nome);
      return itens.slice(0, 40);
    } catch (_e) { return []; }
  }
  return [];
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'Método não suportado.' }, 405);
  if (!KEY) return json({ error: 'Serviço de IA não configurado.' }, 503);
  try {
    const m = await membro(req);
    if (!m) return json({ error: 'Acesso não liberado para este usuário.' }, 401);
    const tipo = req.headers.get('content-type') || '';

    if (tipo.includes('multipart/form-data')) {
      const fd = await req.formData();
      const a = fd.get('audio');
      if (!(a instanceof File)) return json({ error: 'Envie o áudio no campo audio.' }, 400);
      if (a.size > 20 * 1024 * 1024) return json({ error: 'Áudio muito longo. Grave em partes menores.' }, 413);
      const t = await transcrever(a, a.name || 'audio.webm');
      if (t.erro) return json({ error: 'Não consegui transcrever agora. Tente de novo.' }, 502);
      if (String(fd.get('modo') || '') === 'pecas' && t.texto) {
        let itens: unknown[] = [];
        try { itens = await listaPecas(t.texto); } catch (_e) { /* se a lista falhar, o texto transcrito ainda volta */ }
        return json({ texto: t.texto, itens });
      }
      return json({ texto: t.texto });
    }

    const b = await req.json().catch(() => ({}));

    if (b.acao === 'placa') {
      const img = String(b.imagem || '');
      if (!img.startsWith('data:image/')) return json({ error: 'Envie a foto da placa.' }, 400);
      if (img.length > 8 * 1024 * 1024) return json({ error: 'Foto muito grande.' }, 413);
      const l = await lerPlaca(img);
      if (!l.placa) return json({ placa: null, error: 'Não consegui ler a placa. Tire outra foto mais de perto ou digite.' });
      let ficha: unknown = null;
      try {
        const r = await fetch(URL_SB + '/functions/v1/consulta-placa?placa=' + l.placa, { headers: { Authorization: m.auth, apikey: ANON } });
        if (r.ok) ficha = await r.json();
      } catch (_e) { /* ficha é opcional: a placa lida já ajuda */ }
      return json({ placa: l.placa, ficha });
    }

    return json({ error: 'Ação desconhecida.' }, 400);
  } catch (_e) {
    return json({ error: 'Erro interno.' }, 500);
  }
});

