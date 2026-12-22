/* ===== Rampa: modelo de dados, padrões e regras puras (sem DOM) ===== */
const uid = (p = '') => p + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
const clone = o => JSON.parse(JSON.stringify(o));
const H = 3600e3;

const COMBS = [['flex', 'Flex'], ['gasolina', 'Gasolina'], ['diesel', 'Diesel'], ['hibrido', 'Híbrido'], ['eletrico', 'Elétrico']];
const CAMBIOS = [['manual', 'Manual'], ['automatico', 'Automático']];
const SEVS = { seg: 'Segurança', prev: 'Preventivo', conf: 'Conforto' };
const PAPEIS = { gestor: 'Gestor', chefe: 'Chefe de oficina', consultor: 'Consultor', tecnico: 'Técnico' };
const FASES = { fila: 'Fila', exec: 'Em trabalho', espera: 'Em espera', pronto: 'Pronto', fim: 'Encerrado' };
const PECA_ST = ['Solicitada', 'Cotada', 'Comprada', 'Chegou', 'Aplicada'];
const AVARIAS = ['Risco', 'Amassado', 'Trinca', 'Quebrado', 'Falta peça', 'Mancha'];
const VAL = { ok: 'Bom', at: 'Atenção', ru: 'Ruim', na: 'N/A' };

/* item de checklist: n nome, s severidade, x expresso, k crítico, c condição, m medida */
let _seq = null;
const it = (n, o = {}) => ({ id: _seq !== null ? 'i' + String(++_seq).padStart(3, '0') : uid('i'), n, s: o.s || 'prev', x: !!o.x, k: !!o.k, c: o.c || null, m: o.m || null });
const NAO_EV = { nc: ['eletrico'] };
const OTTO = { c: ['flex', 'gasolina', 'hibrido'] };

function checklistsPadrao() {
  _seq = 0;
  const lista = [
    {
      id: 'insp', nome: 'Inspeção técnica', desc: 'Inspeção completa do veículo', visivel: true, ativo: true, momento: 'inspecao',
      grupos: [
        { id: 'g1', nome: 'Internos', desc: 'Itens com base na ABNT NBR 14624', itens: [
          it('Painel de instrumentos e luzes de advertência', { s: 'seg', x: 1 }),
          it('Lavador do para-brisa'),
          it('Palheta do para-brisa dianteira', { s: 'seg', x: 1 }),
          it('Palheta do vidro traseiro'),
          it('Buzina', { s: 'seg' }),
          it('Freio de estacionamento', { s: 'seg', x: 1 }),
          it('Acionamento da embreagem', { c: { cb: ['manual'] } }),
          it('Acionamento dos vidros', { s: 'conf' }),
          it('Iluminação interna', { s: 'conf' }),
          it('Ar-condicionado e ventilação', { s: 'conf' }),
          it('Etiqueta de troca de óleo', { c: NAO_EV }),
          it('Códigos de falha na central (scanner)', { s: 'seg', x: 1 }),
        ] },
        { id: 'g2', nome: 'Externos', desc: '', itens: [
          it('Triângulo, macaco e chave de roda', { s: 'seg' }),
          it('Estepe: fixação e calibragem', { s: 'seg' }),
          it('Luz indicadora de direção (seta)', { s: 'seg' }),
          it('Luz de freio', { s: 'seg', x: 1 }),
          it('Luz de posição (lanterna)', { s: 'seg' }),
          it('Luz de ré', { s: 'seg' }),
          it('Luz da placa traseira'),
          it('Faróis principais', { s: 'seg', x: 1 }),
        ] },
        { id: 'g3', nome: 'Compartimento do motor', desc: '', itens: [
          it('Fluido de freio: nível e umidade', { s: 'seg', x: 1, m: { un: '%', dir: 'max', a: 2, b: 3 } }),
          it('Fluido da direção hidráulica', { c: NAO_EV }),
          it('Líquido de arrefecimento: nível e vazamento', { x: 1 }),
          it('Reservatório de partida a frio', { c: { c: ['flex'] } }),
          it('Correias e tensores', { c: NAO_EV }),
          it('Vazamentos', { x: 1 }),
          it('Bateria 12 V: tensão em repouso', { x: 1, m: { un: 'V', dir: 'min', a: 12.4, b: 12.0 } }),
          it('Alternador: tensão de carga', { c: NAO_EV, m: { un: 'V', dir: 'faixa', a: 13.5, b: 14.8 } }),
          it('Motor de partida', { c: NAO_EV }),
          it('Cabos de ignição', { c: OTTO }),
          it('Velas de ignição', { c: OTTO }),
          it('Sistema de injeção', { c: NAO_EV }),
          it('Óleo do motor: nível e prazo de troca', { x: 1, c: NAO_EV }),
          it('Filtro de óleo', { c: NAO_EV }),
          it('Filtro de ar do motor', { c: NAO_EV }),
          it('Filtro de combustível', { c: NAO_EV }),
          it('Filtro do ar-condicionado', { s: 'conf' }),
          it('Coxins do motor e do câmbio'),
        ] },
        { id: 'g4', nome: 'Inferiores', desc: 'Veículo no elevador', itens: [
          it('Fixação das rodas', { s: 'seg' }),
          it('Pneus: profundidade do sulco', { s: 'seg', x: 1, m: { un: 'mm', dir: 'min', a: 3, b: 1.6, pos: ['DE', 'DD', 'TE', 'TD'] } }),
          it('Coifas do semieixo'),
          it('Componentes de direção', { s: 'seg' }),
          it('Freio dianteiro: espessura das pastilhas', { s: 'seg', x: 1, m: { un: 'mm', dir: 'min', a: 5, b: 3, pos: ['E', 'D'] } }),
          it('Cubo e rolamento dianteiro'),
          it('Amortecedores dianteiros', { s: 'seg' }),
          it('Bandejas, braços, pivôs e buchas dianteiros', { s: 'seg' }),
          it('Amortecedores traseiros', { s: 'seg' }),
          it('Bandejas, braços e buchas traseiros'),
          it('Freio traseiro', { s: 'seg', x: 1 }),
          it('Cubo e rolamento traseiro'),
          it('Escapamento', { c: NAO_EV }),
          it('Óleo do câmbio: nível e contaminação', { c: NAO_EV }),
        ] },
      ],
    },
    {
      id: 'saida', nome: 'Checkout', desc: 'Conferência para entrega do veículo', visivel: false, ativo: true, momento: 'saida',
      grupos: [{ id: 'g5', nome: 'Conferência para entrega', desc: '', itens: [
        it('Todas as reclamações da O.S. foram conferidas?', { s: 'seg', k: 1, x: 1 }),
        it('Teste de rodagem realizado?', { s: 'seg', k: 1, x: 1 }),
        it('Aperto das rodas conferido?', { s: 'seg', k: 1, x: 1 }),
        it('Painel sem luz de avaria?', { s: 'seg', k: 1, x: 1 }),
        it('Indicador de revisão zerado no painel?', { x: 1 }),
        it('Etiqueta de óleo no lugar?', { x: 1 }),
        it('Cabide preenchido e no retrovisor?', { s: 'conf', x: 1 }),
        it('Protetor de placa removido?', { s: 'conf', x: 1 }),
        it('Fotos das peças substituídas?', { x: 1 }),
      ] }],
    },
  ];
  _seq = null;
  return lista;
}

const MSG_PADRAO = 'Olá, {cliente}! Aqui é {consultor}, da {oficina}.\n\nSeu {veiculo}, placa {placa}, já passou pela nossa inspeção. Preparei um acompanhamento com as fotos e tudo o que encontramos:\n{link}\n\nPor ali você vê o que precisa de atenção e já aprova o que quiser fazer. Qualquer dúvida, é só me chamar por aqui.';
function cfgPadrao() {
  return {
    v: 1,
    marca: { produto: 'Check Dias', oficina: 'Oficina Modelo', tel: '', cor: '#1f4fd8', msg: MSG_PADRAO },
    equipe: [
      { id: 'u1', nome: 'Gestor', papel: 'gestor', ativo: true },
      { id: 'u2', nome: 'Chefe de oficina', papel: 'chefe', ativo: true },
      { id: 'u3', nome: 'Consultor 1', papel: 'consultor', ativo: true },
      { id: 'u4', nome: 'Consultor 2', papel: 'consultor', ativo: true },
      { id: 'u5', nome: 'Técnico 1', papel: 'tecnico', ativo: true },
      { id: 'u6', nome: 'Técnico 2', papel: 'tecnico', ativo: true },
      { id: 'u7', nome: 'Técnico 3', papel: 'tecnico', ativo: true },
      { id: 'u8', nome: 'Técnico 4', papel: 'tecnico', ativo: true },
    ],
    tipos: [
      { id: 'manut', nome: 'Manutenção', origem: false, expresso: false },
      { id: 'rev', nome: 'Revisão', origem: false, expresso: false },
      { id: 'diag', nome: 'Diagnóstico', origem: false, expresso: false },
      { id: 'rapido', nome: 'Serviço rápido', origem: false, expresso: true },
      { id: 'retrab', nome: 'Retrabalho', origem: true, expresso: true },
    ],
    status: [
      { id: 'criada', nome: 'Criada', cor: '#6b7684', fase: 'fila', sla: 1, cli: 'Recebemos seu veículo' },
      { id: 'fila', nome: 'Aguardando início', cor: '#d97a0b', fase: 'fila', sla: 4, cli: 'Na fila para o técnico' },
      { id: 'diag', nome: 'Em diagnóstico', cor: '#2563c9', fase: 'exec', sla: 3, cli: 'Em inspeção e diagnóstico' },
      { id: 'aprov', nome: 'Aguardando aprovação', cor: '#8b4fd1', fase: 'espera', sla: 4, cli: 'Aguardando sua aprovação' },
      { id: 'pecas', nome: 'Aguardando peças', cor: '#b8860b', fase: 'espera', sla: 16, cli: 'Aguardando a chegada das peças' },
      { id: 'exec', nome: 'Em execução', cor: '#0e8f8f', fase: 'exec', sla: 8, cli: 'Serviço em execução' },
      { id: 'pausa', nome: 'Pausada', cor: '#a0453c', fase: 'espera', sla: 8, cli: 'Serviço pausado', motivo: true },
      { id: 'pronto', nome: 'Pronto para entrega', cor: '#16864d', fase: 'pronto', sla: 4, cli: 'Pronto para retirada' },
      { id: 'entregue', nome: 'Entregue', cor: '#3d4652', fase: 'fim', sla: 0, cli: 'Veículo entregue' },
      { id: 'cancel', nome: 'Cancelada', cor: '#3d4652', fase: 'fim', sla: 0, cli: 'Atendimento cancelado', motivo: true },
    ],
    fotos: [
      { id: 'frontal', nome: 'Frente', obrig: true },
      { id: 'traseira', nome: 'Traseira', obrig: true },
      { id: 'direita', nome: 'Lateral direita', obrig: true },
      { id: 'esquerda', nome: 'Lateral esquerda', obrig: true },
      { id: 'painel', nome: 'Painel ligado (km e luzes)', obrig: true },
      { id: 'motor', nome: 'Compartimento do motor', obrig: false },
      { id: 'chassi', nome: 'Número do chassi', obrig: false },
      { id: 'estepe', nome: 'Estepe e chave de roda', obrig: false },
    ],
    checklists: checklistsPadrao(),
    regras: { previsao: true, fotoRuim: true, obsRuim: true, travaCheckout: true, travaFotos: true, lote: true,
      paradoH: 24, ini: '08:00', fim: '18:00', sabado: false, fimVisivelH: 24 },
  };
}

/* garante campos novos em configurações antigas */
function normalizaCfg(c) {
  const d = cfgPadrao();
  c = c && typeof c === 'object' ? c : {};
  for (const k of ['marca', 'regras']) c[k] = Object.assign({}, d[k], c[k] || {});
  for (const k of ['equipe', 'tipos', 'status', 'fotos', 'checklists']) if (!Array.isArray(c[k]) || !c[k].length) c[k] = d[k];
  c.checklists.forEach(t => { t.grupos = t.grupos || []; t.grupos.forEach(g => { g.itens = g.itens || []; }); });
  return c;
}

/* ---------- regras puras ---------- */
function aplica(item, car) {
  const c = item.c; if (!c) return true;
  const v = car.veiculo || {};
  if (c.nc && c.nc.includes(v.comb)) return false;
  if (c.c && !c.c.includes(v.comb)) return false;
  if (c.cb && !c.cb.includes(v.cambio)) return false;
  return true;
}
function itensDe(tpl, car, modo) {
  const out = [];
  for (const g of tpl.grupos) for (const i of g.itens) if (aplica(i, car) && (modo !== 'expresso' || i.x)) out.push(i);
  return out;
}
function classMed(m, val) {
  const n = parseFloat(String(val).replace(',', '.'));
  if (!isFinite(n)) return null;
  if (m.dir === 'min') return n >= m.a ? 'ok' : n >= m.b ? 'at' : 'ru';
  if (m.dir === 'max') return n <= m.a ? 'ok' : n <= m.b ? 'at' : 'ru';
  return n >= m.a && n <= m.b ? 'ok' : 'ru';
}
const PIOR = { ok: 0, at: 1, ru: 2 };
function classItem(item, resp) {
  if (!resp) return null;
  if (resp.v === 'na') return 'na';
  if (item.m && resp.m) {
    const pos = item.m.pos || ['_'];
    let pior = null, n = 0;
    for (const p of pos) { const c = classMed(item.m, resp.m[p]); if (c) { n++; if (pior === null || PIOR[c] > PIOR[pior]) pior = c; } }
    if (n === pos.length) return pior;
    return resp.v || null;
  }
  return resp.v || null;
}
function limiteTxt(m) {
  if (!m) return '';
  if (m.dir === 'min') return `bom a partir de ${m.a} ${m.un}, ruim abaixo de ${m.b} ${m.un}`;
  if (m.dir === 'max') return `bom até ${m.a} ${m.un}, ruim acima de ${m.b} ${m.un}`;
  return `bom entre ${m.a} e ${m.b} ${m.un}`;
}
function modoDe(car, tpl, cfg) {
  const r = car.cl && car.cl[tpl.id];
  if (r && r.modo) return r.modo;
  const tipo = cfg.tipos.find(t => t.id === car.tipo);
  return tipo && tipo.expresso && tpl.momento !== 'saida' ? 'expresso' : 'completo';
}
function progresso(car, tpl, cfg) {
  const modo = modoDe(car, tpl, cfg);
  const itens = itensDe(tpl, car, modo);
  const r = (car.cl && car.cl[tpl.id] && car.cl[tpl.id].r) || {};
  let feitos = 0, at = 0, ru = 0;
  for (const i of itens) { const c = classItem(i, r[i.id]); if (c) feitos++; if (c === 'at') at++; if (c === 'ru') ru++; }
  return { total: itens.length, feitos, at, ru, modo, fim: !!(car.cl && car.cl[tpl.id] && car.cl[tpl.id].fim) };
}
/* o que falta para concluir um checklist */
function pendencias(car, tpl, cfg) {
  const modo = modoDe(car, tpl, cfg), r = (car.cl && car.cl[tpl.id] && car.cl[tpl.id].r) || {}, out = [];
  for (const i of itensDe(tpl, car, modo)) {
    const resp = r[i.id], c = classItem(i, resp);
    if (!c) { out.push({ i, t: 'sem resposta' }); continue; }
    if (c === 'ru') {
      if (cfg.regras.fotoRuim && !(resp.f && resp.f.length)) out.push({ i, t: 'falta foto do item ruim' });
      else if (cfg.regras.obsRuim && !(resp.o || '').trim()) out.push({ i, t: 'falta observação do item ruim' });
    }
  }
  return out;
}
function achados(car, cfg) {
  const out = [];
  for (const tpl of cfg.checklists) {
    if (!tpl.ativo || tpl.momento === 'saida') continue;
    const r = (car.cl && car.cl[tpl.id] && car.cl[tpl.id].r) || {};
    for (const g of tpl.grupos) for (const i of g.itens) {
      const resp = r[i.id], c = classItem(i, resp);
      if (c === 'at' || c === 'ru') out.push({ key: tpl.id + ':' + i.id, tpl, grupo: g.nome, item: i, v: c, resp });
    }
  }
  const ord = { seg: 0, prev: 1, conf: 2 };
  return out.sort((a, b) => (PIOR[b.v] - PIOR[a.v]) || (ord[a.item.s] - ord[b.item.s]));
}
function medTxt(item, resp) {
  if (!item.m || !resp || !resp.m) return '';
  const pos = item.m.pos || ['_'];
  return pos.filter(p => resp.m[p] !== undefined && resp.m[p] !== '').map(p => (p === '_' ? '' : p + ' ') + resp.m[p] + ' ' + item.m.un).join(' · ');
}

/* horas úteis entre dois instantes, respeitando o expediente */
function horasUteis(a, b, rg) {
  a = +new Date(a); b = +new Date(b); if (!(b > a)) return 0;
  const [ih, im] = (rg.ini || '08:00').split(':').map(Number), [fh, fm] = (rg.fim || '18:00').split(':').map(Number);
  let tot = 0; const d = new Date(a); d.setHours(0, 0, 0, 0);
  for (let n = 0; n < 400 && +d < b; n++, d.setDate(d.getDate() + 1)) {
    const wd = d.getDay(); if (wd === 0 || (wd === 6 && !rg.sabado)) continue;
    const s = new Date(d); s.setHours(ih, im, 0, 0); const e = new Date(d); e.setHours(fh, fm, 0, 0);
    const x = Math.max(a, +s), y = Math.min(b, +e); if (y > x) tot += y - x;
  }
  return tot / H;
}
function durTxt(h) {
  if (h < 1) return Math.max(1, Math.round(h * 60)) + ' min';
  if (h < 10) return (Math.round(h * 10) / 10).toString().replace('.', ',') + ' h';
  return Math.round(h) + ' h';
}
const stDe = (cfg, id) => cfg.status.find(s => s.id === id) || cfg.status[0];
function idade(car, cfg, agora) {
  const st = stDe(cfg, car.status), h = horasUteis(car.desde || car.criado, agora, cfg.regras);
  const nivel = st.fase === 'fim' || !st.sla ? 0 : h > st.sla * 2 ? 2 : h > st.sla ? 1 : 0;
  return { h, nivel, st };
}
function atrasado(car, cfg, agora) {
  return !!car.previsao && stDe(cfg, car.status).fase !== 'fim' && +new Date(car.previsao) < +agora;
}
/* a foto principal é sempre a da frente; carros antigos podem ter a posição "principal" */
const fotoPrincipal = car => { const f = (car && car.fotos) || {}; return f.frontal || f.principal || null; };
const fotosFaltando = (car, cfg) => cfg.fotos.filter(f => f.obrig && !(car.fotos && car.fotos[f.id]));
const pecasPend = car => (car.pecas || []).filter(p => p.st < 3);

/* o que impede a mudança de status */
function bloqueios(car, cfg, destino) {
  const st = stDe(cfg, destino), out = [];
  const atual = stDe(cfg, car.status);
  if (cfg.regras.travaFotos && atual.fase === 'fila' && st.fase !== 'fila' && st.id !== 'cancel' && st.fase !== 'fim') {
    const f = fotosFaltando(car, cfg); if (f.length) out.push(`Faltam ${f.length} fotos obrigatórias de entrada`);
  }
  if (cfg.regras.travaCheckout && (st.fase === 'pronto' || st.id === 'entregue')) {
    for (const tpl of cfg.checklists) {
      if (!tpl.ativo || tpl.momento !== 'saida') continue;
      const r = (car.cl && car.cl[tpl.id] && car.cl[tpl.id].r) || {};
      const crit = itensDe(tpl, car, 'completo').filter(i => i.k && classItem(i, r[i.id]) !== 'ok');
      if (crit.length) out.push(`${tpl.nome}: ${crit.length} itens críticos sem conferência (${crit.map(i => i.n.replace('?', '')).slice(0, 2).join('; ')}${crit.length > 2 ? '…' : ''})`);
    }
  }
  return out;
}

/* linhas do orçamento: achados do checklist que não foram retirados, mais itens digitados pelo consultor */
function linhasOrc(car, cfg) {
  const ops = car.ops || {};
  const out = achados(car, cfg).filter(a => !(ops[a.key] && ops[a.key].fora)).map(a => ({ key: a.key, nome: (ops[a.key] && ops[a.key].nome) || a.item.n, a, o: ops[a.key] || {} }));
  for (const [k, o] of Object.entries(ops)) if (o && o.manual) out.push({ key: k, nome: o.nome || '', a: null, o });
  return out;
}
/* outras passagens do mesmo veículo pela oficina, da mais recente para a mais antiga */
function passagens(car, cars) {
  return cars.filter(c => c.id !== car.id && !c.del && c.placa === car.placa).sort((a, b) => +new Date(b.criado) - +new Date(a.criado));
}
/* próximo passo sugerido para o carro */
function proximoPasso(car, cfg) {
  const st = stDe(cfg, car.status);
  if (st.fase === 'fim') return null;
  const f = fotosFaltando(car, cfg);
  if (f.length) return { t: `Tirar ${f.length} fotos obrigatórias de entrada`, tab: 'fotos' };
  if (!(car.tecnicos || []).length) return { t: 'Definir o técnico responsável', tab: 'resumo' };
  const insp = cfg.checklists.filter(t => t.ativo && t.momento !== 'saida');
  for (const t of insp) { const p = progresso(car, t, cfg); if (!p.fim) return { t: `${t.nome}: ${p.feitos} de ${p.total} itens`, tab: 'checklist' }; }
  const ach = achados(car, cfg);
  if (ach.length && !car.orc) return { t: `Gerar o orçamento: ${ach.length} achados no checklist`, tab: 'orc' };
  if (car.orc && !car.cliEnv) { const ls = linhasOrc(car, cfg), sem = ls.filter(l => !(Number(l.o.valor) > 0)); if (ls.length) return { t: sem.length ? `Colocar valor em ${sem.length} itens do orçamento` : 'Enviar o orçamento ao cliente', tab: 'orc' }; }
  if (car.orc && car.cliEnv && !car.cliResp) return { t: 'Cobrar a resposta do cliente', tab: 'cliente' };
  if (st.fase !== 'pronto') {
    for (const t of cfg.checklists.filter(t => t.ativo && t.momento === 'saida')) { const p = progresso(car, t, cfg); if (!p.fim) return { t: `${t.nome}: ${p.feitos} de ${p.total} itens`, tab: 'checklist' }; }
    return { t: 'Mover para pronto para entrega', tab: 'resumo' };
  }
  return { t: 'Avisar o cliente e entregar o veículo', tab: 'cliente' };
}

/* ---------- carros de exemplo ---------- */
function exemplos(cfg, agora) {
  const t = h => new Date(+agora - h * H).toISOString();
  const tec = cfg.equipe.filter(u => u.papel === 'tecnico'), con = cfg.equipe.filter(u => u.papel === 'consultor');
  const T = n => tec[n % tec.length].id, C = n => con[n % con.length].id;
  const insp = cfg.checklists.find(c => c.id === 'insp'), saida = cfg.checklists.find(c => c.id === 'saida');
  const todos = tpl => tpl.grupos.flatMap(g => g.itens);
  const acha = nome => todos(insp).find(i => i.n.startsWith(nome));
  const base = (n, o) => Object.assign({
    id: 'ex' + n, num: '2612-' + String(n).padStart(3, '0'), exemplo: true, tipo: 'manut', criado: t(o.h || 5), desde: t(o.hs || 1),
    criadoPor: C(n), consultor: C(n), tecnicos: [], fotos: {}, extras: [], avarias: [], cl: {}, pecas: [], chat: [], ops: {}, log: [], hist: [],
    comb: 2, aguarda: false, pertences: '', obs: '',
  }, o);
  const preenche = (car, tpl, modo, ruins = {}, ate = 1) => {
    const r = {}, itens = itensDe(tpl, car, modo), lim = Math.floor(itens.length * ate);
    itens.filter((i, k) => k < lim || ruins[i.id]).forEach(i => {
      const x = ruins[i.id];
      if (i.m) { const pos = i.m.pos || ['_'], m = {}; pos.forEach((p, k) => { m[p] = x && x.m ? x.m[k] : (i.m.dir === 'max' ? 1 : i.m.dir === 'faixa' ? 14.1 : i.m.a + 1.5); }); r[i.id] = { m, o: x ? x.o : '', f: [], por: car.tecnicos[0], em: t(1) }; }
      else r[i.id] = { v: x ? x.v : 'ok', o: x ? x.o : '', f: [], por: car.tecnicos[0], em: t(1) };
    });
    car.cl[tpl.id] = { modo, r, fim: ate === 1 ? t(0.5) : null, por: car.tecnicos[0] || null };
  };
  const cars = [];
  let c = base(1, { placa: 'RMP1A23', veiculo: { modelo: 'VW Tiguan Allspace', ano: '2020', cor: 'Cinza', comb: 'gasolina', cambio: 'automatico', km: 68200 }, cliente: { nome: 'Carlos Mendes (exemplo)', tel: '34900000001' }, relato: 'Verificar óleo do câmbio. Tranco na troca da 2ª para a 3ª marcha.', status: 'diag', hs: 2.5, h: 6, tecnicos: [T(0)], previsao: t(-20), tipo: 'diag' });
  preenche(c, insp, 'completo', {
    [acha('Pneus').id]: { m: [4.1, 3.8, 2.2, 1.4], o: 'Traseiro direito abaixo do TWI. Traseiro esquerdo no limite.' },
    [acha('Óleo do câmbio').id]: { v: 'ru', o: 'Fluido escuro e com cheiro de queimado.' },
  }, 0.6);
  c.chat = [{ id: uid('m'), pc: true, por: T(0), em: t(1.2), txt: 'Fluido do câmbio bem degradado. Vou precisar de 7 L de ATF e do filtro. Pode cotar?' }, { id: uid('m'), por: C(1), em: t(1), txt: 'Cotando agora. Mando o orçamento para o cliente assim que fechar o checklist.' }];
  c.pecas = [{ id: uid('p'), nome: 'Fluido ATF (litro)', qtd: 7, st: 1, por: T(0), em: t(1.2), nota: '' }, { id: uid('p'), nome: 'Filtro do câmbio', qtd: 1, st: 0, por: T(0), em: t(1.2), nota: '' }];
  cars.push(c);

  c = base(2, { placa: 'RMP2B34', veiculo: { modelo: 'BYD Dolphin GS', ano: '2024', cor: 'Azul', comb: 'eletrico', cambio: 'automatico', km: 21400 }, cliente: { nome: 'Fernanda Lima (exemplo)', tel: '34900000002' }, relato: 'Alinhamento e balanceamento. Volante puxando para a direita.', status: 'exec', hs: 1.2, h: 3, tecnicos: [T(1)], previsao: t(-3), tipo: 'rapido', aguarda: true });
  preenche(c, insp, 'expresso', { [acha('Palheta do para-brisa dianteira').id]: { v: 'at', o: 'Borracha ressecada, deixa faixas.' } });
  cars.push(c);

  c = base(3, { placa: 'RMP3C45', veiculo: { modelo: 'Fiat Strada Freedom', ano: '2022', cor: 'Branco', comb: 'flex', cambio: 'manual', km: 54800 }, cliente: { nome: 'Transportes JR (exemplo)', tel: '34900000003' }, relato: 'Luz de óleo piscando em marcha lenta.', status: 'aprov', hs: 9, h: 30, tecnicos: [T(2)], previsao: t(6) });
  preenche(c, insp, 'completo', {
    [acha('Óleo do motor').id]: { v: 'ru', o: 'Nível abaixo do mínimo e óleo vencido há 4 mil km.' },
    [acha('Freio dianteiro').id]: { m: [2.5, 2.8], o: 'Pastilhas no fim. Disco com rebarba.' },
    [acha('Filtro de ar do motor').id]: { v: 'at', o: 'Saturado.' },
    [acha('Bateria').id]: { m: [12.1], o: 'Tensão baixa em repouso. Recomendo teste de carga.' },
  });
  achados(c, cfg).forEach((a, k) => { c.ops[a.key] = { valor: [489, 620, 95, 0][k] || 0, st: 'enviada' }; });
  c.cliEnv = t(8); c.orc = { num: c.num, em: t(8.5), por: c.consultor };
  cars.push(c);

  c = base(4, { placa: 'RMP4D56', veiculo: { modelo: 'Toyota Corolla XEi', ano: '2019', cor: 'Prata', comb: 'flex', cambio: 'automatico', km: 96300 }, cliente: { nome: 'Leonardo Reis (exemplo)', tel: '34900000004' }, relato: 'Barulho na suspensão dianteira em piso irregular.', status: 'pecas', hs: 14, h: 40, tecnicos: [T(3)], previsao: t(-10) });
  preenche(c, insp, 'completo', { [acha('Amortecedores dianteiros').id]: { v: 'ru', o: 'Vazamento no amortecedor dianteiro esquerdo.' }, [acha('Bandejas, braços, pivôs').id]: { v: 'at', o: 'Bucha da bandeja com folga inicial.' } });
  achados(c, cfg).forEach((a, k) => { c.ops[a.key] = { valor: [1380, 420][k] || 0, st: k === 0 ? 'aprovada' : 'recusada' }; });
  c.cliEnv = t(30); c.cliResp = t(26); c.cliNome = 'Leonardo Reis'; c.orc = { num: c.num, em: t(31), por: c.consultor };
  c.pecas = [{ id: uid('p'), nome: 'Par de amortecedores dianteiros', qtd: 1, st: 2, por: T(3), em: t(26), nota: 'Previsão do fornecedor: amanhã cedo' }, { id: uid('p'), nome: 'Kit batente e coifa', qtd: 2, st: 3, por: T(3), em: t(26), nota: '' }];
  cars.push(c);

  c = base(5, { placa: 'RMP5E67', veiculo: { modelo: 'Chevrolet Onix Plus', ano: '2023', cor: 'Preto', comb: 'flex', cambio: 'manual', km: 31900 }, cliente: { nome: 'Artur Campos (exemplo)', tel: '34900000005' }, relato: 'Revisão dos 30 mil km.', status: 'fila', hs: 5, h: 5.5, tecnicos: [], previsao: t(-7), tipo: 'rev' });
  cars.push(c);

  c = base(6, { placa: 'RMP6F78', veiculo: { modelo: 'Jeep Renegade Longitude', ano: '2021', cor: 'Vermelho', comb: 'diesel', cambio: 'automatico', km: 77500 }, cliente: { nome: 'Mônica Prado (exemplo)', tel: '34900000006' }, relato: 'Troca de óleo e filtros. Cliente pediu checklist geral.', status: 'pronto', hs: 1.5, h: 9, tecnicos: [T(4 % tec.length)], previsao: t(-1) });
  preenche(c, insp, 'completo', { [acha('Filtro do ar-condicionado').id]: { v: 'at', o: 'Trocar na próxima visita.' } });
  preenche(c, saida, 'completo');
  cars.push(c);

  c = base(7, { placa: 'RMP7G89', veiculo: { modelo: 'VW T-Cross TSI', ano: '2022', cor: 'Branco', comb: 'flex', cambio: 'automatico', km: 44100 }, cliente: { nome: 'Paula Dias Nunes (exemplo)', tel: '34900000007' }, relato: 'Barulho no freio. Trocou pastilha e fez retífica no mês passado.', status: 'criada', hs: 0.3, h: 0.3, tecnicos: [], previsao: t(-5), tipo: 'retrab', origem: 'O.S. 915102' });
  cars.push(c);

  c = base(8, { placa: 'RMP8H90', veiculo: { modelo: 'Peugeot Hoggar', ano: '2012', cor: 'Prata', comb: 'flex', cambio: 'manual', km: 188000 }, cliente: { nome: 'Diogo Alves (exemplo)', tel: '34900000008' }, relato: 'Motor fundido. Aguardando decisão do cliente sobre retífica.', status: 'pausa', hs: 120, h: 300, tecnicos: [T(0)], previsao: t(200), motivo: 'Cliente pediu prazo para decidir sobre a retífica' });
  cars.push(c);

  c = base(9, { placa: 'RMP9J01', veiculo: { modelo: 'Ford Focus SE', ano: '2016', cor: 'Vermelho', comb: 'flex', cambio: 'automatico', km: 121700 }, cliente: { nome: 'Alcenir Moura (exemplo)', tel: '34900000009' }, relato: 'Troca de pastilhas dianteiras e traseiras.', status: 'exec', hs: 6, h: 11, tecnicos: [T(1), T(2)], previsao: t(1) });
  preenche(c, insp, 'expresso');
  cars.push(c);

  c = base(10, { placa: 'RMP3C45', veiculo: { modelo: 'Fiat Strada Freedom', ano: '2022', cor: 'Branco', comb: 'flex', cambio: 'manual', km: 46100 }, cliente: { nome: 'Transportes JR (exemplo)', tel: '34900000003' }, relato: 'Revisão dos 45 mil km.', status: 'entregue', hs: 2100, h: 2110, tecnicos: [T(2)], previsao: t(2101), tipo: 'rev' });
  preenche(c, insp, 'completo', { [acha('Correias e tensores').id]: { v: 'at', o: 'Correia do alternador com trincas.' }, [acha('Filtro do ar-condicionado').id]: { v: 'ru', o: 'Filtro saturado, com mau cheiro.' } });
  achados(c, cfg).forEach((a, k) => { c.ops[a.key] = { valor: [120, 340][k] || 0, st: k === 0 ? 'aprovada' : 'recusada' }; });
  c.orc = { num: c.num, em: t(2108), por: c.consultor }; c.cliEnv = t(2108); c.cliResp = t(2107); c.cliNome = 'Transportes JR';
  cars.push(c);

  cars.forEach(k => { k.hist = [{ s: 'criada', de: k.criado, por: k.criadoPor }]; k.log = [{ em: k.criado, por: k.criadoPor, t: 'Entrada registrada (carro de exemplo)' }]; });
  return cars;
}

if (typeof module !== 'undefined') module.exports = { linhasOrc, passagens, cfgPadrao, normalizaCfg, exemplos, achados, progresso, horasUteis, classMed, bloqueios, proximoPasso };
