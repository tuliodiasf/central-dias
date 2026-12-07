// CRM Dias: grava o gasto dos anúncios em public.crm_custos (substitui o Windsor.ai).
// Acesso: ?k=<robo_config.custos_key> (ou header x-custos-key).
//  - GET/POST ?k=..&meta=1[&dias=3]  → busca na API da Meta (secret META_ADS_TOKEN) e grava canal 'meta'.  (cron diário)
//  - POST {canal:'google', linhas:[{dia,campanha_id,campanha_nome,gasto,cliques,impressoes}]} → grava (script do Google Ads)
import { createClient } from "jsr:@supabase/supabase-js@2";

const META_CONTA = "act_178656324451168";
const META_VER = "v23.0";
const resp = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json" } });

function diaSP(offset: number) {
  const d = new Date(Date.now() - 3 * 3600_000 + offset * 86400_000); // America/Sao_Paulo (UTC-3)
  return d.toISOString().slice(0, 10);
}

Deno.serve(async (req) => {
  const adm = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const q = new URL(req.url).searchParams;
  const k = q.get("k") ?? req.headers.get("x-custos-key") ?? "";
  const { data: cfg } = await adm.from("robo_config").select("valor").eq("chave", "custos_key").single();
  if (!k || k !== String(cfg?.valor ?? "")) return resp({ erro: "forbidden" }, 403);

  let canal = "";
  let linhas: any[] = [];

  if (q.get("meta")) {
    canal = "meta";
    const token = Deno.env.get("META_ADS_TOKEN");
    if (!token) return resp({ erro: "falta o secret META_ADS_TOKEN" }, 500);
    const dias = Math.min(Math.max(Number(q.get("dias") ?? 3), 1), 90);
    const params = new URLSearchParams({
      level: "campaign",
      time_increment: "1",
      fields: "campaign_id,campaign_name,spend,clicks,impressions",
      time_range: JSON.stringify({ since: diaSP(-(dias - 1)), until: diaSP(0) }),
      limit: "500",
      access_token: token,
    });
    let url: string | null = `https://graph.facebook.com/${META_VER}/${META_CONTA}/insights?${params}`;
    while (url) {
      const r = await fetch(url, { signal: AbortSignal.timeout(60000) });
      const j = await r.json();
      if (!r.ok || j.error) return resp({ erro: "meta", detalhe: j.error ?? j }, 502);
      for (const x of j.data ?? []) {
        linhas.push({ dia: x.date_start, campanha_id: x.campaign_id, campanha_nome: x.campaign_name, gasto: Number(x.spend ?? 0), cliques: Number(x.clicks ?? 0), impressoes: Number(x.impressions ?? 0) });
      }
      url = j.paging?.next ?? null;
    }
  } else if (req.method === "POST") {
    const b = await req.json().catch(() => ({}));
    canal = String(b.canal ?? "");
    if (!["google", "meta"].includes(canal)) return resp({ erro: "canal inválido" }, 400);
    linhas = Array.isArray(b.linhas) ? b.linhas : [];
  } else {
    return resp({ erro: "use ?meta=1 ou POST com linhas" }, 400);
  }

  const rows = linhas
    .filter((l) => /^\d{4}-\d{2}-\d{2}$/.test(String(l.dia)) && l.campanha_id && Number(l.gasto) > 0)
    .map((l) => ({
      dia: l.dia, canal, campanha_id: String(l.campanha_id), campanha_nome: l.campanha_nome ?? null,
      gasto: Math.round(Number(l.gasto) * 100) / 100,
      cliques: Math.round(Number(l.cliques ?? 0)), impressoes: Math.round(Number(l.impressoes ?? 0)),
      atualizado_em: new Date().toISOString(),
    }));

  if (rows.length) {
    const { error } = await adm.from("crm_custos").upsert(rows, { onConflict: "dia,canal,campanha_id" });
    if (error) return resp({ erro: error.message }, 500);
  }
  const total = rows.reduce((s, r) => s + r.gasto, 0);
  await adm.from("crm_webhook_log").insert({ tipo: "custos", payload: { canal, linhas: rows.length, total }, resultado: `${canal} ${rows.length} linhas R$ ${total.toFixed(2)}` });
  return resp({ ok: true, canal, linhas: rows.length, total: Math.round(total * 100) / 100 });
});
