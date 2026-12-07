// Autorização digital de orçamento (página pública autorizar.html).
// GET  ?t=token → dados do orçamento para a página
// POST { token, nome, cpf, telefone, email, endereco, assinatura } → registra a autorização
// Regra: ÚLTIMA ASSINATURA PREVALECE (orçamento fechado → valor_aprovado = valor assinado; aprovado_em não muda).
import { createClient } from 'npm:@supabase/supabase-js@2';

const supa = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
);

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS'
};

function json(o: unknown, s = 200) {
  return new Response(JSON.stringify(o), { status: s, headers: { ...cors, 'content-type': 'application/json' } });
}

function agoraBR() {
  return new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function brl(v: number) {
  return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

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
function mascDoc(d: string) {
  if (d.length === 14) return d.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.***/****-$5');
  return d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.***.***-$4');
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const url = new URL(req.url);

    // GET ?t=token — dados do orçamento para a página pública
    if (req.method === 'GET') {
      const t = (url.searchParams.get('t') || '').trim();
      if (!t || t.length < 20) return json({ error: 'Link inválido.' }, 400);
      const { data: a, error } = await supa.from('aceites_orcamento')
        .select('status, expira_em, snapshot, aceito_nome, aceito_em')
        .eq('token', t).maybeSingle();
      if (error || !a) return json({ error: 'Link inválido ou não encontrado.' }, 404);
      let status = a.status;
      if (status === 'pendente' && a.expira_em && new Date(a.expira_em) < new Date()) status = 'expirado';
      return json({ status, expira_em: a.expira_em, snapshot: a.snapshot, aceito_nome: a.aceito_nome, aceito_em: a.aceito_em });
    }

    // POST — registra a autorização
    if (req.method === 'POST') {
      const body = await req.json().catch(() => ({}));
      const t = String(body.token || '').trim();
      const nome = String(body.nome || '').trim().replace(/\s+/g, ' ');
      const cpf = String(body.cpf || '').replace(/\D/g, '');
      const telefone = String(body.telefone || '').replace(/\D/g, '');
      const email = String(body.email || '').trim().toLowerCase();
      const endereco = String(body.endereco || '').trim().replace(/\s+/g, ' ');
      const assinatura = String(body.assinatura || '');
      if (!t || t.length < 20) return json({ error: 'Link inválido.' }, 400);
      if (!nomeValido(nome)) return json({ error: 'Digite o nome completo (nome e sobrenome), sem abreviar.' }, 400);
      if (cpf.length === 11 ? !cpfValido(cpf) : cpf.length === 14 ? !cnpjValido(cpf) : true) return json({ error: 'CPF ou CNPJ inválido. Confira os números.' }, 400);
      if (telefone.length < 10) return json({ error: 'Digite o WhatsApp com DDD. Se o campo não aparecer, atualize a página.' }, 400);
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: 'E-mail inválido.' }, 400);
      if (endereco.length < 10) return json({ error: 'Digite o endereço completo. Se o campo não aparecer, atualize a página.' }, 400);
      if (!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(assinatura) || assinatura.length < 1500 || assinatura.length > 400000) return json({ error: 'Desenhe sua assinatura no quadro. Se o quadro não aparecer, atualize a página.' }, 400);

      const { data: a } = await supa.from('aceites_orcamento').select('*').eq('token', t).maybeSingle();
      if (!a) return json({ error: 'Link inválido ou não encontrado.' }, 404);
      if (a.status === 'autorizado') return json({ ok: true, ja_autorizado: true, aceito_em: a.aceito_em });
      if (a.status !== 'pendente') return json({ error: 'Este link foi cancelado pela oficina. Peça um novo link.' }, 410);
      if (a.expira_em && new Date(a.expira_em) < new Date()) return json({ error: 'Este link expirou. Peça um novo link à oficina.' }, 410);

      const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim();
      const ua = (req.headers.get('user-agent') || '').slice(0, 300);
      const agora = new Date().toISOString();

      const { data: upd, error: e2 } = await supa.from('aceites_orcamento')
        .update({ status: 'autorizado', aceito_em: agora, aceito_nome: nome, aceito_cpf: cpf, aceito_ip: ip, aceito_user_agent: ua,
                  aceito_contato: { telefone, email, endereco }, aceito_assinatura_img: assinatura })
        .eq('id', a.id).eq('status', 'pendente').select('id');
      if (e2 || !upd || !upd.length) return json({ error: 'Não foi possível registrar. Tente de novo.' }, 500);

      // selo de autorização + follow-up DETALHADO (histórico de assinaturas) +
      // ÚLTIMA ASSINATURA PREVALECE: se o orçamento já está FECHADO, o valor aprovado
      // vira o valor do snapshot assinado agora (re-autorização de serviço adicional).
      // aprovado_em NÃO muda (mês do fechamento preservado).
      try {
        const valSnap = Number(((a.snapshot || {}) as any).val);
        const temVal = isFinite(valSnap) && valSnap > 0;

        // estado ANTES desta assinatura (para registrar o que ela substitui)
        const { data: o } = await supa.from('orcamentos').select('status, valor_aprovado').eq('id', a.orcamento_id).maybeSingle();
        const valAnterior = (o && o.valor_aprovado != null) ? Number(o.valor_aprovado) : null;
        const ehReautorizacao = !!(o && o.status === 'fechado' && temVal && valAnterior != null && valAnterior !== valSnap);

        let txt = '✅ CLIENTE AUTORIZOU o orçamento pelo link digital'
          + (temVal ? ' · Valor autorizado: ' + brl(valSnap) : '')
          + ' · em ' + agoraBR()
          + ' · Assinado por ' + nome + ' · ' + (cpf.length === 14 ? 'CNPJ ' : 'CPF ') + mascDoc(cpf)
          + ' · assinatura desenhada registrada';
        if (ehReautorizacao) txt += ' · ⚠ Esta assinatura SUBSTITUI a autorização anterior de ' + brl(valAnterior!) + ' (serviço adicional)';

        const entry = { data: agora.slice(0, 10), data_hora: agoraBR(), vend: 'SISTEMA', txt };
        const rpc = await supa.rpc('orc_add_followup', { p_id: a.orcamento_id, p_entry: entry });
        if (rpc.error) {
          // fallback: método antigo (ler e regravar) — melhor do que perder o registro
          const { data: oFus } = await supa.from('orcamentos').select('fus').eq('id', a.orcamento_id).maybeSingle();
          if (oFus) {
            const fus = Array.isArray(oFus.fus) ? oFus.fus : [];
            fus.push(entry);
            await supa.from('orcamentos').update({ fus }).eq('id', a.orcamento_id);
          }
        }
        const patch: Record<string, unknown> = { aut_cliente_em: agora, aut_cliente_nome: nome };
        if (o && o.status === 'fechado' && temVal) patch.valor_aprovado = valSnap;
        await supa.from('orcamentos').update(patch).eq('id', a.orcamento_id);
      } catch (_e) { /* aceite já registrado; selo é reforço */ }

      return json({ ok: true });
    }

    return json({ error: 'Método não suportado.' }, 405);
  } catch (_e) {
    return json({ error: 'Erro interno. Tente novamente.' }, 500);
  }
});
