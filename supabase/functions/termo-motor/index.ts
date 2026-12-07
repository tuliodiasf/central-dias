// Termo de autorização de desmontagem e diagnóstico de motor (entrada e aditivo de ampliação).
// GET  ?t=token  → dados do termo para a página pública (termo-motor.html)
// POST { token, nome, cpf, telefone, email, endereco, checks:[ids], assinatura } → registra a assinatura
import { createClient } from 'npm:@supabase/supabase-js@2';

const supa = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS'
};
const json = (o: unknown, s = 200) =>
  new Response(JSON.stringify(o), { status: s, headers: { ...cors, 'content-type': 'application/json' } });
const agoraBR = () => new Date().toLocaleString('pt-BR', {
  timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'
});
const brl = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
function cpfValido(c: string) {
  if (c.length !== 11 || /^(\d)\1{10}$/.test(c)) return false;
  for (let t = 9; t < 11; t++) {
    let s = 0; for (let i = 0; i < t; i++) s += Number(c[i]) * (t + 1 - i);
    if ((s * 10) % 11 % 10 !== Number(c[t])) return false;
  }
  return true;
}
function cnpjValido(c: string) {
  if (c.length !== 14 || /^(\d)\1{13}$/.test(c)) return false;
  const calc = (n: number) => { let s = 0, p = n - 7; for (let i = 0; i < n; i++) { s += Number(c[i]) * p--; if (p < 2) p = 9; } const r = s % 11; return r < 2 ? 0 : 11 - r; };
  return calc(12) === Number(c[12]) && calc(13) === Number(c[13]);
}
function nomeValido(n: string) {
  if (/\d/.test(n)) return false;
  return n.length >= 6 && n.split(' ').filter((x) => x.replace(/\./g, '').length >= 2).length >= 2;
}
const mascCpf = (c: string) => (c || '').replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.***.***-$4');

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const url = new URL(req.url);

    if (req.method === 'GET') {
      const t = (url.searchParams.get('t') || '').trim();
      if (t.length < 20) return json({ error: 'Link inválido.' }, 400);
      const { data: a } = await supa.from('termos_motor')
        .select('status, tipo, expira_em, snapshot, aceito_nome, aceito_em, aceito_cpf, aceito_checks, hash, aceito_assinatura_img')
        .eq('token', t).maybeSingle();
      if (!a) return json({ error: 'Link inválido ou não encontrado.' }, 404);
      let status = a.status;
      if (status === 'pendente' && a.expira_em && new Date(a.expira_em) < new Date()) status = 'expirado';
      const out: Record<string, unknown> = { status, tipo: a.tipo, expira_em: a.expira_em, snapshot: a.snapshot };
      if (status === 'assinado') {
        out.aceito_nome = a.aceito_nome; out.aceito_em = a.aceito_em;
        out.aceito_cpf = mascCpf(a.aceito_cpf || ''); out.aceito_checks = a.aceito_checks; out.hash = a.hash; out.assinatura_img = a.aceito_assinatura_img;
      }
      return json(out);
    }

    if (req.method === 'POST') {
      const b = await req.json().catch(() => ({}));
      const t = String(b.token || '').trim();
      const nome = String(b.nome || '').trim().replace(/\s+/g, ' ');
      const cpf = String(b.cpf || '').replace(/\D/g, '');
      const telefone = String(b.telefone || '').replace(/\D/g, '');
      const email = String(b.email || '').trim().toLowerCase();
      const endereco = String(b.endereco || '').trim().replace(/\s+/g, ' ');
      const assinatura = String(b.assinatura || '');
      const checks: string[] = Array.isArray(b.checks) ? b.checks.map((x: unknown) => String(x)) : [];

      if (t.length < 20) return json({ error: 'Link inválido.' }, 400);
      if (!nomeValido(nome)) return json({ error: 'Digite o nome completo (nome e sobrenome), sem abreviar.' }, 400);
      if (cpf.length === 11 ? !cpfValido(cpf) : cpf.length === 14 ? !cnpjValido(cpf) : true) return json({ error: 'CPF ou CNPJ inválido. Confira os números.' }, 400);
      if (!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(assinatura) || assinatura.length < 1500 || assinatura.length > 400000) return json({ error: 'Desenhe sua assinatura no quadro.' }, 400);
      if (telefone.length < 10) return json({ error: 'Digite o WhatsApp com DDD.' }, 400);
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: 'E-mail inválido.' }, 400);
      if (endereco.length < 10) return json({ error: 'Digite o endereço completo.' }, 400);

      const { data: a } = await supa.from('termos_motor').select('*').eq('token', t).maybeSingle();
      if (!a) return json({ error: 'Link inválido ou não encontrado.' }, 404);
      if (a.status === 'assinado') return json({ ok: true, ja_assinado: true });
      if (a.status !== 'pendente') return json({ error: 'Este link foi cancelado pela oficina. Peça um novo link.' }, 410);
      if (a.expira_em && new Date(a.expira_em) < new Date()) return json({ error: 'Este link expirou. Peça um novo à oficina.' }, 410);

      const exigidos: string[] = ((a.snapshot?.checks || []) as { id: string }[]).map((c) => String(c.id));
      const faltando = exigidos.filter((id) => !checks.includes(id));
      if (!exigidos.length || faltando.length) return json({ error: 'Marque todas as condições para assinar.' }, 400);

      const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim();
      const ua = (req.headers.get('user-agent') || '').slice(0, 300);
      const agora = new Date().toISOString();
      const aceitos = (a.snapshot.checks as { id: string; txt: string }[]).map((c) => ({ id: c.id, txt: c.txt, aceito: true }));

      const { data: upd, error } = await supa.from('termos_motor').update({
        status: 'assinado', aceito_em: agora, aceito_nome: nome, aceito_cpf: cpf, aceito_ip: ip,
        aceito_user_agent: ua, aceito_contato: { telefone, email, endereco }, aceito_checks: aceitos, aceito_assinatura_img: assinatura
      }).eq('id', a.id).eq('status', 'pendente').select('id');
      if (error || !upd || !upd.length) return json({ error: 'Não foi possível registrar. Tente de novo.' }, 500);

      try {
        const s = a.snapshot || {};
        const tipoTxt = a.tipo === 'aditivo' ? 'ADITIVO DE AMPLIAÇÃO do termo de motor' : 'TERMO DE DESMONTAGEM E DIAGNÓSTICO de motor';
        const txt = '✍️ CLIENTE ASSINOU o ' + tipoTxt
          + (s.escopo_txt ? ' (' + s.escopo_txt + ')' : '')
          + (Number(a.valor) > 0 ? ' · Valor: ' + brl(Number(a.valor)) : '')
          + ' · em ' + agoraBR() + ' · Assinado por ' + nome + ' · CPF ' + mascCpf(cpf)
          + ' · ' + aceitos.length + ' condições aceitas · ✅ LIBERADO PARA DESMONTAR' + (s.escopo_txt ? ': ' + s.escopo_txt : '');
        const entry = { data: agora.slice(0, 10), data_hora: agoraBR(), vend: 'SISTEMA', txt };
        await supa.rpc('orc_add_followup', { p_id: a.orcamento_id, p_entry: entry });
      } catch (_e) { /* assinatura já registrada; follow-up é reforço */ }

      return json({ ok: true });
    }

    return json({ error: 'Método não suportado.' }, 405);
  } catch (_e) {
    return json({ error: 'Erro interno. Tente novamente.' }, 500);
  }
});
