/* ===== Rampa: visão do cliente, indicadores, configurações, ações e partida ===== */
function viewCliente(car) {
  const cfg = S.cfg, m = cfg.marca, st = stDe(cfg, car.status), ops = car.ops || {};
  const trilha = cfg.status.filter(s => s.fase !== 'fim' && !s.motivo), idx = Math.max(0, trilha.findIndex(s => s.id === car.status));
  const ach = (car.orc ? linhasOrc(car, cfg) : achados(car, cfg).map(a => ({ key: a.key, nome: a.item.n, a, o: ops[a.key] || {} }))).filter(l => (l.a ? l.a.tpl.visivel : (l.nome || '').trim()) && !(l.o && l.o.fora)).map(l => Object.assign({ v: l.a ? l.a.v : 'sv', item: l.a ? l.a.item : { n: l.nome, s: 'prev', m: null }, resp: l.a ? l.a.resp : {}, nome: l.nome }, { key: l.key }));
  let ok = 0;
  for (const tpl of cfg.checklists.filter(t => t.ativo && t.visivel)) { const r = (car.cl[tpl.id] || {}).r || {}; for (const g of tpl.grupos) for (const i of g.itens) if (classItem(i, r[i.id]) === 'ok') ok++; }
  const ru = ach.filter(a => a.v === 'ru').length, at = ach.filter(a => a.v === 'at').length;
  const esc2 = S.d.cli || {}, respondido = !!car.cliResp;
  const sel = ach.filter(a => (respondido ? ops[a.key] && ops[a.key].st === 'aprovada' : esc2[a.key] === 'sim'));
  const total = sel.reduce((s, a) => s + (Number((ops[a.key] || {}).valor) || 0), 0);
  const fotos = cfg.fotos.map(f => car.fotos[f.id]).filter(Boolean);
  const lista = cfg.checklists.filter(t => t.ativo && t.visivel).map(tpl => { const r = (car.cl[tpl.id] || {}).r || {}; return tpl.grupos.map(g => { const its = g.itens.filter(i => classItem(i, r[i.id]) && classItem(i, r[i.id]) !== 'na'); return its.length ? `<details class="eitem"><summary><b>${esc(g.nome)}</b><span class="chip num">${its.length} itens</span></summary><div class="body">${its.map(i => { const c = classItem(i, r[i.id]); return `<div class="row"><span class="chip ${c}">${VAL[c]}</span><span class="grow">${esc(i.n)}</span><span class="small muted num">${esc(medTxt(i, r[i.id]))}</span></div>`; }).join('')}</div></details>` : ''; }).join(''); }).join('');
  return `<main><div class="banner row"><button class="btn sm" data-act="saiCliente">${IC.back} Voltar ao sistema</button><span>Prévia do que o cliente vê no celular.</span></div>
  <div class="cli">
    <div class="cli-h"><div class="small" style="font-weight:700;letter-spacing:.08em;text-transform:uppercase;opacity:.85">${esc(m.oficina)}</div>
      <h1>Olá, ${esc(car.cliente.nome.split(' ')[0])}</h1><p style="margin:6px 0 0">Acompanhe aqui o seu ${esc(car.veiculo.modelo)}.</p></div>
    <div class="panel stack"><div class="row"><span class="plate"><b>${esc(car.placa)}</b></span><b class="grow">${esc(st.cli || st.nome)}</b></div>
      <div class="trilha">${trilha.map((s, i) => `<i class="${i <= idx ? 'on' : ''}"></i>`).join('')}</div>
      <div class="small muted">Entrada em ${fmtD(car.criado)}${car.previsao ? ' · previsão de entrega ' + fmtD(car.previsao) : ''}</div></div>
    <h2>Saúde do veículo</h2>
    <div class="saude"><div style="background:var(--ok)"><b class="num">${ok}</b><span>Em ordem</span></div><div style="background:var(--warn)"><b class="num">${at}</b><span>Atenção</span></div><div style="background:var(--bad)"><b class="num">${ru}</b><span>Precisa agir</span></div></div>
    ${ach.length ? `<h2>O que encontramos</h2>` + ach.map(a => { const o = ops[a.key] || {}, v = Number(o.valor) || 0, e = respondido ? (o.st === 'aprovada' ? 'sim' : 'nao') : esc2[a.key];
      return `<div class="find ${a.v}"><div class="row"><b class="grow" style="font-size:16px">${esc(a.nome)}</b><span class="chip ${a.v === 'sv' ? '' : a.v}">${a.v === 'ru' ? 'Precisa agir' : a.v === 'at' ? 'Atenção' : 'Serviço'}</span></div>
        <div class="row">${a.v === 'sv' ? '' : `<span class="chip">${SEVS[a.item.s]}</span>`}<span class="small muted num">${esc(medTxt(a.item, a.resp))}</span></div>
        ${a.resp.o ? `<p style="margin:0">${esc(a.resp.o)}</p>` : ''}
        ${(a.resp.f || []).length ? `<div class="slots">${a.resp.f.map(x => `<div class="slot done">${midia(x)}</div>`).join('')}</div>` : ''}
        ${v ? `<div class="row"><span class="pr num grow">${brl(v)}</span>${respondido ? `<span class="chip ${e === 'sim' ? 'ok' : ''}">${e === 'sim' ? 'Aprovado' : 'Não aprovado'}</span>` : `<button class="btn sm" data-act="cliEsc" data-k="${esc(a.key)}" data-v="nao" aria-pressed="${e === 'nao'}" style="${e === 'nao' ? 'background:var(--ink);color:var(--bg)' : ''}">Agora não</button><button class="btn sm" data-act="cliEsc" data-k="${esc(a.key)}" data-v="sim" aria-pressed="${e === 'sim'}" style="${e === 'sim' ? 'background:var(--ok);border-color:var(--ok);color:#fff' : ''}">Aprovar</button>`}</div>` : '<div class="small muted">Valor em preparação pelo consultor.</div>'}</div>`; }).join('') : '<div class="panel">Nenhum ponto de atenção registrado até agora.</div>'}
    ${ach.some(a => Number((ops[a.key] || {}).valor)) ? `<div class="panel stack"><div class="total" style="padding:0"><span>${respondido ? 'Total aprovado' : 'Total selecionado'}</span><b class="num">${brl(total)}</b></div>
      ${respondido ? `<div class="small muted">Aprovado por ${esc(car.cliNome || '')} em ${fmtD(car.cliResp)}.</div>` : `<label class="f">Seu nome completo<input class="in" id="cliNome" data-in="d" data-k="cliNome" value="${esc(S.d.cliNome || '')}"></label><button class="btn pri big" data-act="cliConf">Confirmar minha escolha</button><div class="small muted">Ao confirmar, você autoriza a execução dos itens aprovados.</div>`}</div>` : ''}
    ${fotos.length ? `<h2>Seu veículo na chegada</h2><div class="slots">${fotos.map(x => `<div class="slot done">${midia(x)}</div>`).join('')}</div>` : ''}
    ${lista ? `<h2>Inspeção completa</h2>${lista}` : ''}
    <div class="panel small muted">${esc(m.oficina)}${m.tel ? ' · ' + esc(m.tel) : ''}<br>Seus dados são usados só para este atendimento.</div>
  </div></main>`;
}

/* ---------- indicadores ---------- */
function viewInd() {
  const cfg = S.cfg, todos = [...S.cars.values()].filter(c => !c.del), ativos = todos.filter(c => stDe(cfg, c.status).fase !== 'fim');
  const insp = cfg.checklists.find(t => t.ativo && t.momento !== 'saida');
  const fora = ativos.filter(c => stDe(cfg, c.status).fase !== 'fila'), comInsp = insp ? fora.filter(c => progresso(c, insp, cfg).fim) : [];
  let sug = 0, apr = 0, env = 0, nAch = 0;
  todos.forEach(c => { nAch += achados(c, cfg).length; linhasOrc(c, cfg).forEach(l => { const o = l.o, v = Number(o.valor) || 0; sug += v; if (o.st === 'aprovada') apr += v; if (o.st === 'aprovada' || o.st === 'recusada') env += v; }); });
  const med = ativos.length ? ativos.reduce((s, c) => s + horasUteis(c.criado, S.agora, cfg.regras), 0) / ativos.length : 0;
  const tile = (v, t, cls = '') => `<div class="tile"><b class="num" style="${cls}">${v}</b><span>${t}</span></div>`;
  const porSt = cfg.status.filter(s => s.fase !== 'fim').map(s => { const cs = ativos.filter(c => c.status === s.id); return { s, n: cs.length, h: cs.length ? cs.reduce((x, c) => x + idade(c, cfg, S.agora).h, 0) / cs.length : 0 }; });
  const maxH = Math.max(1, ...porSt.map(x => x.h));
  const tecs = cfg.equipe.filter(u => u.ativo && u.papel === 'tecnico').map(u => {
    const cs = todos.filter(c => (c.tecnicos || []).includes(u.id)); let itens = 0, lote = 0, fim = 0, ach = 0, ru = 0;
    cs.forEach(c => { if (insp) { const R = (c.cl || {})[insp.id]; if (R) { itens += Object.keys(R.r || {}).length; lote += R.lote || 0; if (R.fim) fim++; } } achados(c, cfg).forEach(a => { ach++; if (a.v === 'ru') ru++; }); });
    return { u, n: cs.length, fim, ach, ru, lote: itens ? Math.round(lote / itens * 100) : 0 };
  });
  return `<div class="stack"><h1>Indicadores do pátio</h1>
    <div class="tiles">${tile(ativos.length, 'Carros no pátio')}${tile(ativos.filter(c => atrasado(c, cfg, S.agora)).length, 'Entregas atrasadas', 'color:var(--bad)')}${tile(durTxt(med), 'Permanência média (úteis)')}${tile((fora.length ? Math.round(comInsp.length / fora.length * 100) : 0) + '%', 'Inspeção concluída')}${tile(nAch, 'Achados registrados')}${tile(brl(sug), 'Sugerido em orçamento')}${tile(brl(apr), 'Aprovado pelo cliente', 'color:var(--ok)')}${tile((env ? Math.round(apr / env * 100) : 0) + '%', 'Aprovação do que foi respondido')}</div>
    <div class="panel"><h3 style="margin-bottom:8px">Onde o pátio trava</h3>${porSt.map(x => `<div class="line"><span style="flex:0 0 190px;font-weight:600">${esc(x.s.nome)}</span><span class="chip num">${x.n} carros</span><div class="hbar grow"><i style="--st:${esc(x.s.cor)};width:${Math.round(x.h / maxH * 100)}%"></i><span class="small num ${x.s.sla && x.h > x.s.sla ? '' : 'muted'}" style="${x.s.sla && x.h > x.s.sla ? 'color:var(--bad);font-weight:700' : ''}">${x.n ? durTxt(x.h) + ' em média' : ''}</span></div><span class="small muted num">limite ${x.s.sla} h</span></div>`).join('')}</div>
    <div class="panel"><h3 style="margin-bottom:8px">Por técnico</h3><div class="tblwrap"><table><thead><tr><th>Técnico</th><th class="r">Carros</th><th class="r">Inspeções concluídas</th><th class="r">Achados</th><th class="r">Ruins</th><th class="r">Itens em lote</th></tr></thead><tbody>
      ${tecs.map(t => `<tr><td>${esc(t.u.nome)}</td><td class="r num">${t.n}</td><td class="r num">${t.fim}</td><td class="r num">${t.ach}</td><td class="r num">${t.ru}</td><td class="r num" style="${t.lote > 60 ? 'color:var(--warn);font-weight:700' : ''}">${t.lote}%</td></tr>`).join('')}</tbody></table></div>
      <p class="small muted">Itens em lote mostra quanto do checklist foi marcado de uma vez como bom. Percentual alto com poucos achados pede uma conferência no carro.</p></div></div>`;
}

/* ---------- configurações ---------- */
const CFG_TABS = [['marca', 'Marca'], ['equipe', 'Equipe'], ['status', 'Status e prazos'], ['tipos', 'Tipos de atendimento'], ['fotos', 'Fotos guiadas'], ['checklists', 'Checklists'], ['regras', 'Regras'], ['integra', 'Integrações'], ['dados', 'Dados']];
const cf = (path, val, extra = '') => `<input class="in" id="cf-${path.replace(/\./g, '-')}" data-cf="${path}" value="${esc(val ?? '')}" ${extra}>`;
const cfSel = (path, val, ops) => `<select class="in" id="cf-${path.replace(/\./g, '-')}" data-cf="${path}" data-re="1">${ops.map(([v, t]) => `<option value="${v}"${String(val) === String(v) ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
const cfChk = (path, val, rot) => `<label><input type="checkbox" data-cf="${path}" data-ty="bool" ${val ? 'checked' : ''}> ${rot}</label>`;
const mv = (lista, i) => `<button class="ico" data-act="cfMove" data-l="${lista}" data-i="${i}" data-d="-1" aria-label="Subir">${IC.up}</button><button class="ico" data-act="cfMove" data-l="${lista}" data-i="${i}" data-d="1" aria-label="Descer">${IC.down}</button><button class="ico" data-act="cfDel" data-l="${lista}" data-i="${i}" aria-label="Remover">${IC.x}</button>`;
function viewCfg() {
  if (!ehGestor()) return '<div class="panel empty"><b>Só o gestor altera as configurações.</b><br>Troque de pessoa no canto superior para entrar como gestor.</div>';
  const c = S.cfg, t = S.cfgTab; let h = '';
  if (t === 'marca') h = `<h2>Marca</h2><p class="muted small">O sistema assume o nome e a cor de cada oficina. É isso que permite entregar a mesma ferramenta para outras oficinas.</p>
    <div class="panel stack"><div class="grid2"><label class="f">Nome do sistema${cf('marca.produto', c.marca.produto, 'data-re="1"')}</label><label class="f">Nome da oficina${cf('marca.oficina', c.marca.oficina, 'data-re="1"')}</label><label class="f">Telefone${cf('marca.tel', c.marca.tel)}</label>
      <label class="f">Cor da marca<input type="color" id="cf-cor" data-cf="marca.cor" data-re="1" value="${esc(c.marca.cor)}" style="width:100%;height:42px;border:1px solid var(--line);border-radius:9px;background:var(--surface)"></label></div>
      <label class="f">Mensagem enviada ao cliente<textarea class="in" id="cf-msg" data-cf="marca.msg" style="min-height:170px">${esc(c.marca.msg)}</textarea></label><p class="small muted" style="margin:0">Use {cliente}, {consultor}, {oficina}, {veiculo}, {placa} e {link}.</p></div>`;
  else if (t === 'equipe') h = `<h2>Equipe</h2><p class="muted small">Sem limite de usuários. Quem sai da oficina fica inativo e o histórico é preservado.</p><div class="panel">${c.equipe.map((u, i) => `<div class="erow" style="grid-template-columns:1fr 170px auto">${cf(`equipe.${i}.nome`, u.nome, 'aria-label="Nome"')}${cfSel(`equipe.${i}.papel`, u.papel, Object.entries(PAPEIS))}<div class="checks">${cfChk(`equipe.${i}.ativo`, u.ativo, 'Ativo')}</div></div>`).join('')}<button class="btn" data-act="cfAdd" data-l="equipe" style="margin-top:10px">+ Pessoa</button></div>`;
  else if (t === 'status') h = `<h2>Status e prazos</h2><p class="muted small">O prazo é o tempo útil máximo em cada status. Passou do prazo, o relógio do carro fica amarelo. Passou do dobro, fica vermelho e entra em Parados demais.</p><div class="panel">${c.status.map((s, i) => `<div class="erow" style="grid-template-columns:44px minmax(120px,1.3fr) 130px 80px minmax(120px,1.3fr) auto"><input type="color" data-cf="status.${i}.cor" data-re="1" value="${esc(s.cor)}" aria-label="Cor">${cf(`status.${i}.nome`, s.nome, 'aria-label="Nome"')}${cfSel(`status.${i}.fase`, s.fase, Object.entries(FASES))}${cf(`status.${i}.sla`, s.sla, 'data-ty="num" inputmode="decimal" aria-label="Prazo em horas" title="Prazo em horas úteis"')}${cf(`status.${i}.cli`, s.cli, 'aria-label="Texto para o cliente" placeholder="Texto que o cliente vê"')}<div class="row" style="flex-wrap:nowrap"><div class="checks">${cfChk(`status.${i}.motivo`, s.motivo, 'Pede motivo')}</div>${mv('status', i)}</div></div>`).join('')}<button class="btn" data-act="cfAdd" data-l="status" style="margin-top:10px">+ Status</button></div><p class="small muted">Colunas: cor, nome, fase, prazo em horas úteis, texto que o cliente vê.</p>`;
  else if (t === 'tipos') h = `<h2>Tipos de atendimento</h2><div class="panel">${c.tipos.map((x, i) => `<div class="erow" style="grid-template-columns:1fr auto">${cf(`tipos.${i}.nome`, x.nome, 'aria-label="Nome"')}<div class="row" style="flex-wrap:nowrap"><div class="checks">${cfChk(`tipos.${i}.origem`, x.origem, 'Exige O.S. de origem')}${cfChk(`tipos.${i}.expresso`, x.expresso, 'Checklist expresso')}</div>${mv('tipos', i)}</div></div>`).join('')}<button class="btn" data-act="cfAdd" data-l="tipos" style="margin-top:10px">+ Tipo</button></div>`;
  else if (t === 'fotos') h = `<h2>Fotos guiadas da entrada</h2><p class="muted small">A ordem aqui é a ordem em que o consultor fotografa.</p><div class="panel">${c.fotos.map((x, i) => `<div class="erow" style="grid-template-columns:1fr auto">${cf(`fotos.${i}.nome`, x.nome, 'aria-label="Nome"')}<div class="row" style="flex-wrap:nowrap"><div class="checks">${cfChk(`fotos.${i}.obrig`, x.obrig, 'Obrigatória')}</div>${mv('fotos', i)}</div></div>`).join('')}<button class="btn" data-act="cfAdd" data-l="fotos" style="margin-top:10px">+ Foto</button></div>`;
  else if (t === 'checklists') h = cfgChecklists();
  else if (t === 'regras') { const r = c.regras, sw = (k, tt, d) => `<label class="sw"><input type="checkbox" data-cf="regras.${k}" data-ty="bool" ${r[k] ? 'checked' : ''}><div><b>${tt}</b><span>${d}</span></div></label>`;
    h = `<h2>Regras da oficina</h2><div class="panel">
      ${sw('previsao', 'Previsão de entrega obrigatória', 'Nenhum carro entra sem data combinada. A previsão nunca é preenchida sozinha.')}
      ${sw('travaFotos', 'Fotos obrigatórias antes de iniciar', 'O carro não sai da fila sem as fotos de entrada marcadas como obrigatórias.')}
      ${sw('fotoRuim', 'Foto obrigatória em item ruim', 'O checklist não conclui se um item ruim estiver sem foto.')}
      ${sw('obsRuim', 'Observação obrigatória em item ruim', 'O técnico descreve o defeito para o cliente entender.')}
      ${sw('travaCheckout', 'Checkout trava a entrega', 'Sem os itens críticos do checkout conferidos, o carro não vai para pronto. Gestor ou chefe libera com motivo.')}
      ${sw('lote', 'Permitir marcar restantes como bom', 'Agiliza o checklist. Toda marcação em lote fica registrada e aparece nos indicadores.')}
      ${sw('sabado', 'Sábado conta como dia útil', 'Vale para o relógio de cada status.')}
      <div class="grid2" style="padding-top:12px"><label class="f">Início do expediente<input class="in" type="time" data-cf="regras.ini" value="${esc(r.ini)}"></label><label class="f">Fim do expediente<input class="in" type="time" data-cf="regras.fim" value="${esc(r.fim)}"></label><label class="f">Encerrados ficam no pátio por (horas)${cf('regras.fimVisivelH', r.fimVisivelH, 'data-ty="num" inputmode="numeric"')}</label></div></div>
      <p class="small muted">O relógio de cada carro conta só o expediente. Carro que entra às 17h não aparece com 15 horas na manhã seguinte.</p>`; }
  else if (t === 'integra') h = `<h2>Integrações</h2><p class="muted small">Nada aqui está ligado ainda. É o desenho do que vem depois do teste de pátio.</p>
    ${[['Oficina Inteligente', 'Ler a O.S. pelo número e amarrar ao atendimento. A API deles é somente leitura.'], ['Hub de orçamento', 'Cada achado com foto vira linha do orçamento, com aprovação do cliente na mesma tela.'], ['CRM e WhatsApp oficial', 'Enviar o link de acompanhamento e os avisos de status pelo número da oficina.'], ['API aberta e webhooks', 'Para outros sistemas de gestão lerem atendimentos, checklists e fotos. É o que o mercado não oferece hoje.'], ['Assistente do consultor', 'Sugerir texto de venda e prioridade a partir dos achados, das medições e do histórico do veículo.']].map(([a, b]) => `<div class="panel row"><div class="grow"><b>${a}</b><div class="small muted">${b}</div></div><span class="chip">Planejado</span></div>`).join('')}`;
  else if (t === 'dados') { const ex = [...S.cars.values()].filter(x => x.exemplo).length;
    h = `<h2>Dados</h2><div class="panel stack"><h3>Carros de exemplo</h3><p class="small muted" style="margin:0">${ex ? ex + ' carros de exemplo no pátio. Apague quando for começar com carros reais.' : 'Nenhum carro de exemplo no pátio.'}</p><div class="row">${ex ? '<button class="btn bad" data-act="delEx">Apagar exemplos</button>' : '<button class="btn" data-act="addEx">Carregar exemplos</button>'}</div></div>
      <div class="panel stack"><h3>Cópia da configuração</h3><p class="small muted" style="margin:0">Copie para guardar ou para levar esta configuração a outra oficina. Para restaurar, cole o texto e importe.</p><textarea class="in" id="cfgTxt" data-in="d" data-k="cfgTxt" placeholder="Cole aqui uma configuração para importar">${esc(S.d.cfgTxt || '')}</textarea><div class="row"><button class="btn" data-act="cfgCopia">Copiar configuração atual</button><button class="btn" data-act="cfgImporta">Importar o texto colado</button></div></div>`; }
  return `<div class="cfg"><div class="cfgnav">${CFG_TABS.map(([k, n]) => `<button data-act="cfgTab" data-t="${k}" aria-current="${t === k}">${n}</button>`).join('')}</div><div class="stack">${h}</div></div>`;
}
function cfgChecklists() {
  const c = S.cfg, ti = c.checklists.findIndex(x => x.id === S.cfgCl), t = c.checklists[ti];
  if (!t) return `<h2>Checklists</h2><p class="muted small">Crie quantos quiser. Cada item pode ser avaliação ou medição, ter severidade, valer para o modo expresso e sumir quando não se aplica ao carro.</p>
    ${c.checklists.map((x, i) => { const n = x.grupos.reduce((s, g) => s + g.itens.length, 0); return `<div class="panel row"><div class="grow"><b style="font-size:17px">${esc(x.nome)}</b><div class="small muted">${esc(x.desc || '')}</div><div class="meta" style="margin-top:6px"><span class="chip num">${n} itens</span><span class="chip">${x.visivel ? 'Cliente vê' : 'Uso interno'}</span><span class="chip">${x.momento === 'saida' ? 'Entrega' : 'Inspeção'}</span><span class="chip ${x.ativo ? 'ok' : ''}">${x.ativo ? 'Ativo' : 'Inativo'}</span></div></div><button class="btn" data-act="cfgCl" data-id="${x.id}">Editar</button>${mv('checklists', i)}</div>`; }).join('')}
    <button class="btn" data-act="cfAdd" data-l="checklists">+ Checklist</button>`;
  const P = `checklists.${ti}`;
  return `<div class="row"><button class="ico" data-act="cfgCl" data-id="" aria-label="Voltar">${IC.back}</button><h2 class="grow">Editar checklist</h2></div>
    <div class="panel stack"><div class="grid2"><label class="f">Nome${cf(P + '.nome', t.nome)}</label><label class="f">Descrição${cf(P + '.desc', t.desc)}</label><label class="f">Quando é usado${cfSel(P + '.momento', t.momento, [['inspecao', 'Inspeção do veículo'], ['saida', 'Conferência de entrega']])}</label></div>
      <div class="checks">${cfChk(P + '.visivel', t.visivel, 'Cliente vê este checklist')}${cfChk(P + '.ativo', t.ativo, 'Ativo')}</div></div>
    ${t.grupos.map((g, gi) => { const G = `${P}.grupos.${gi}`; return `<div class="panel stack"><div class="erow" style="grid-template-columns:1fr 1.4fr auto;border:0;padding:0">${cf(G + '.nome', g.nome, 'aria-label="Nome do grupo" style="font-weight:700"')}${cf(G + '.desc', g.desc, 'aria-label="Descrição do grupo" placeholder="Descrição (opcional)"')}<div class="row" style="flex-wrap:nowrap">${mv(P + '.grupos', gi)}</div></div>
      <div>${g.itens.map((i, ii) => itemCfg(`${G}.itens`, i, ii)).join('')}</div><div><button class="btn sm" data-act="cfAdd" data-l="${G}.itens">+ Item</button></div></div>`; }).join('')}
    <button class="btn" data-act="cfAdd" data-l="${P}.grupos">+ Grupo</button>`;
}
function itemCfg(L, i, ii) {
  const I = `${L}.${ii}`, c = i.c || {};
  const fora = new Set([...(c.nc || []), ...(c.c ? COMBS.map(x => x[0]).filter(x => !c.c.includes(x)) : [])]);
  return `<details class="eitem" data-item="${i.id}" ${S.cfgOpen === i.id ? 'open' : ''}><summary><b>${esc(i.n)}</b>${i.m ? `<span class="chip">Medição ${esc(i.m.un)}</span>` : ''}${i.x ? '<span class="chip">Expresso</span>' : ''}${i.k ? '<span class="chip dark">Crítico</span>' : ''}${fora.size || c.cb ? '<span class="chip at">Condicional</span>' : ''}<span class="chip ${i.s === 'seg' ? 'ru' : ''}">${SEVS[i.s]}</span></summary>
    <div class="body"><div class="grid2"><label class="f">Texto do item${cf(I + '.n', i.n)}</label><label class="f">Severidade${cfSel(I + '.s', i.s, Object.entries(SEVS))}</label></div>
      <div class="checks">${cfChk(I + '.x', i.x, 'Entra no modo expresso')}${cfChk(I + '.k', i.k, 'Crítico: trava a entrega se não estiver bom')}<label><input type="checkbox" data-act="cfMed" data-p="${I}" ${i.m ? 'checked' : ''}> É uma medição</label></div>
      ${i.m ? `<div class="grid2"><label class="f">Unidade${cf(I + '.m.un', i.m.un)}</label><label class="f">Como avaliar${cfSel(I + '.m.dir', i.m.dir, [['min', 'Quanto maior, melhor'], ['max', 'Quanto menor, melhor'], ['faixa', 'Dentro de uma faixa']])}</label><label class="f">${i.m.dir === 'faixa' ? 'Mínimo da faixa' : 'Limite do bom'}${cf(I + '.m.a', i.m.a, 'data-ty="num" inputmode="decimal"')}</label><label class="f">${i.m.dir === 'faixa' ? 'Máximo da faixa' : 'Limite do ruim'}${cf(I + '.m.b', i.m.b, 'data-ty="num" inputmode="decimal"')}</label><label class="f">Pontos de medição${cf(I + '.m.pos', (i.m.pos || []).join(', '), 'data-ty="lista" placeholder="Ex.: DE, DD, TE, TD"')}</label></div>` : ''}
      <div><div class="small muted" style="font-weight:600;margin-bottom:4px">Não se aplica a veículos</div><div class="checks">${COMBS.map(([v, n]) => `<label><input type="checkbox" data-act="cfCond" data-p="${I}" data-v="${v}" ${fora.has(v) ? 'checked' : ''}> ${n}</label>`).join('')}</div></div>
      <label class="f" style="max-width:240px">Câmbio${`<select class="in" data-act-ch="cfCambio" data-p="${I}"><option value="">Qualquer</option>${CAMBIOS.map(([v, n]) => `<option value="${v}"${c.cb && c.cb[0] === v ? ' selected' : ''}>Só ${n.toLowerCase()}</option>`).join('')}</select>`}</label>
      <div class="row">${mv(L, ii)}</div></div></details>`;
}
const pega = path => { const ks = path.split('.'); let o = S.cfg; for (const k of ks) o = o[k]; return o; };
function poe(path, v) { const ks = path.split('.'); let o = S.cfg; for (let i = 0; i < ks.length - 1; i++) o = o[ks[i]]; o[ks[ks.length - 1]] = v; }
const NOVOS = {
  equipe: () => ({ id: Store.novoId ? Store.novoId() : uid('u'), nome: 'Nova pessoa', papel: 'tecnico', ativo: true }),
  status: () => ({ id: uid('s'), nome: 'Novo status', cor: '#6b7684', fase: 'exec', sla: 4, cli: '' }),
  tipos: () => ({ id: uid('t'), nome: 'Novo tipo', origem: false, expresso: false }),
  fotos: () => ({ id: uid('f'), nome: 'Nova foto', obrig: false }),
  checklists: () => ({ id: uid('k'), nome: 'Novo checklist', desc: '', visivel: false, ativo: true, momento: 'inspecao', grupos: [{ id: uid('g'), nome: 'Grupo 1', desc: '', itens: [] }] }),
};

/* ---------- ações ---------- */
const ACT = {
  ir(d) { S.view = d.v; S.sheet = null; if (d.v === 'patio') S.clTpl = null; render(); },
  quem() { S.sheet = { t: 'quem' }; render(); },
  souEu(d) { S.me = d.id; try { localStorage.setItem('rampa.me', d.id); } catch (e) {} S.sheet = null; render(); },
  fecha() { S.sheet = null; render(); },
  veu(d, el, e) { if (e.target === el && !(S.sheet.t === 'quem' && !S.me)) { S.sheet = null; render(); } },
  novo() { if (!S.novo) S.novo = { tipo: S.cfg.tipos[0].id, comb: 'flex', cambio: 'manual', nivel: 2, aguarda: false }; S.novoErr = []; S.view = 'novo'; S.sheet = null; render(); },
  limpaNovo() { S.novo = null; guardaNovo(); ACT.novo(); },
  abrirCur() { S.view = 'car'; render(); },
  fst(d) { S.f.st = d.s; render(); },
  copiaOrc() {
    const car = cur(), ls = linhasOrc(car, S.cfg).map(l => `${l.nome}${l.a && medTxt(l.a.item, l.a.resp) ? ' (' + medTxt(l.a.item, l.a.resp) + ')' : ''}${l.a && l.a.resp.o ? ': ' + l.a.resp.o : ''}${l.o.valor ? ' | ' + brl(l.o.valor) : ''}`);
    const txt = `Orçamento ${car.orc ? car.orc.num : car.num} · ${car.placa} · ${car.veiculo.modelo} · ${car.cliente.nome}\n` + ls.map((l, i) => `${i + 1}. ${l}`).join('\n');
    navigator.clipboard.writeText(txt).then(() => toast('Itens copiados. Cole no hub de orçamento.'), () => { S.sheet = { t: 'texto', txt }; render(); });
  },
  novoSet(d) { S.novo[d.k] = d.v; render(); },
  criar() { criaCarro(); },
  quick(d) { S.f.quick = S.f.quick === d.k ? '' : d.k; render(); },
  ffim() { S.f.fim = !S.f.fim; render(); },
  abrir(d) { S.carId = d.id; S.view = 'car'; S.tab = 'resumo'; S.clTpl = null; render(); },
  tab(d) { S.tab = d.t; if (d.t !== 'checklist') S.clTpl = null; render(); },
  st(d) { S.sheet = { t: 'status', id: d.id }; render(); },
  vaiSt(d) { const car = S.sheet && S.sheet.id ? S.cars.get(S.sheet.id) : cur(); if (car) tentaStatus(car, d.st); },
  confMover(d) {
    const sh = S.sheet, car = S.cars.get(sh.id), st = stDe(S.cfg, sh.st), mot = (S.d.motivo || '').trim();
    if ((st.motivo || d.f) && mot.length < 5) return toast('Escreva o motivo.');
    aplicaStatus(car, sh.st, mot, !!d.f); S.sheet = null; toast('Movido para ' + st.nome); render();
  },
  prev() { const car = cur(); S.d.prev = car.previsao ? paraInput(car.previsao) : ''; S.sheet = { t: 'previsao' }; render(); },
  salvaPrev() { const car = cur(); if (!S.d.prev) return toast('Informe data e hora.'); const antes = car.previsao; car.previsao = new Date(S.d.prev).toISOString(); salva(car, `Previsão de entrega: ${antes ? fmtD(antes) + ' → ' : ''}${fmtD(car.previsao)}`); S.sheet = null; render(); },
  tecs() { S.sheet = { t: 'tecs', id: S.carId }; render(); },
  togTec(d) { const car = cur(); car.tecnicos = car.tecnicos || []; const i = car.tecnicos.indexOf(d.id); if (i >= 0) car.tecnicos.splice(i, 1); else car.tecnicos.push(d.id); salva(car, 'Técnicos: ' + (car.tecnicos.map(nomeDe).join(' + ') || 'nenhum')); render(); },
  excluir() { S.d.motivo = ''; S.sheet = { t: 'excluir' }; render(); },
  confExcluir() { const car = cur(), m = (S.d.motivo || '').trim(); if (m.length < 5) return toast('Escreva o motivo.'); car.del = true; car.delMotivo = m; salva(car, 'Atendimento excluído: ' + m); S.sheet = null; S.view = 'patio'; toast('Atendimento excluído'); render(); },
  zoom(d) { S.sheet = { t: 'zoom', src: d.src }; render(); },
  dSet(d) { S.d[d.k] = d.v; render(); },
  delFoto(d) { const car = cur(); delete car.fotos[d.s]; salva(car, 'Foto de entrada removida: ' + ((S.cfg.fotos.find(f => f.id === d.s) || {}).nome || d.s)); render(); },
  delExtra(d) { const car = cur(); car.extras.splice(+d.i, 1); salva(car, 'Evidência removida'); render(); },
  pin(d, el, e) { const r = el.getBoundingClientRect(); S.d.avX = Math.round((e.clientX - r.left) / r.width * 200); S.d.avY = Math.round((e.clientY - r.top) / r.height * 400); S.d.avTipo = 'Risco'; S.d.avNota = ''; S.sheet = { t: 'avaria' }; render(); },
  avTipo(d) { S.d.avTipo = d.v; render(); },
  salvaAv() { const car = cur(); (car.avarias = car.avarias || []).push({ x: S.d.avX, y: S.d.avY, tipo: S.d.avTipo, nota: (S.d.avNota || '').trim() }); salva(car, `Avaria marcada: ${S.d.avTipo}${S.d.avNota ? ' (' + S.d.avNota + ')' : ''}`); S.sheet = null; render(); },
  delAv(d) { const car = cur(); car.avarias.splice(+d.i, 1); salva(car, 'Avaria removida do desenho'); render(); },
  abreCl(d) { S.clTpl = d.t || null; render(); const m = $('main'); if (m) m.scrollTop = 0; },
  modoCl(d) { const car = cur(); car.cl = car.cl || {}; (car.cl[d.k] = car.cl[d.k] || { r: {} }).modo = d.v; salva(car, 'Checklist em modo ' + d.v); render(); },
  resp(d) {
    const car = cur(), r = respDe(car, S.clTpl, d.i, true), i = achaItem(S.clTpl, d.i);
    if (i.m && d.v === 'na') { r.v = r.v === 'na' ? undefined : 'na'; if (r.v === 'na') r.m = {}; }
    else r.v = r.v === d.v ? undefined : d.v;
    r.por = S.me; r.em = new Date().toISOString(); Store.saveCar(car);
    if (r.v === 'at' || r.v === 'ru') { S.d.obs = r.o || ''; S.sheet = { t: 'obs', tpl: S.clTpl, i: d.i }; }
    render();
  },
  obs(d) { const r = respDe(cur(), S.clTpl, d.i, true); S.d.obs = r.o || ''; S.sheet = { t: 'obs', tpl: S.clTpl, i: d.i }; render(); },
  salvaObs() { const sh = S.sheet, car = cur(), r = respDe(car, sh.tpl, sh.i, true); r.o = (S.d.obs || '').trim(); Store.saveCar(car); S.sheet = null; render(); },
  delObsFoto(d) { const sh = S.sheet, car = cur(), r = respDe(car, sh.tpl, sh.i, true); r.f.splice(+d.k, 1); Store.saveCar(car); render(); },
  loteOk() {
    const car = cur(), tpl = S.cfg.checklists.find(t => t.id === S.clTpl); car.cl = car.cl || {}; const R = car.cl[tpl.id] = car.cl[tpl.id] || { r: {} }; let n = 0;
    for (const i of itensDe(tpl, car, modoDe(car, tpl, S.cfg))) { if (i.m) continue; const r = respDe(car, tpl.id, i.id, true); if (!classItem(i, r)) { r.v = 'ok'; r.lote = true; r.por = S.me; r.em = new Date().toISOString(); n++; } }
    R.lote = (R.lote || 0) + n; salva(car, `${tpl.nome}: ${n} itens marcados como bom em lote`);
    toast(n + ' itens marcados. Medições precisam do valor.'); render();
  },
  concluiCl() {
    const car = cur(), tpl = S.cfg.checklists.find(t => t.id === S.clTpl), pend = pendencias(car, tpl, S.cfg);
    if (pend.length) { S.sheet = { t: 'pend', lista: pend }; return render(); }
    car.cl = car.cl || {}; const R = car.cl[tpl.id] = car.cl[tpl.id] || { r: {} }; R.fim = new Date().toISOString(); R.por = S.me;
    const p = progresso(car, tpl, S.cfg); salva(car, `${tpl.nome} concluído: ${p.ru} ruim, ${p.at} atenção`);
    toast(tpl.momento !== 'saida' && (p.ru + p.at) ? `${p.ru + p.at} achados foram para a aba Orçamento` : tpl.nome + ' concluído'); S.clTpl = null; render();
  },
  reabreCl() { const car = cur(), R = car.cl[S.clTpl]; R.fim = null; salva(car, 'Checklist reaberto'); render(); },
  vaiItem(d) { S.sheet = null; render(); const el = document.getElementById('it-' + d.i); if (el) el.scrollIntoView({ block: 'center' }); },
  enviaMsg() { const car = cur(), t = (S.d.msg || '').trim(); if (!t) return; const pc = !!S.d.msgPc; (car.chat = car.chat || []).push(Object.assign({ id: uid('m'), por: S.me, em: new Date().toISOString(), txt: t }, pc ? { pc: true } : {})); if (car.chat.length > 300) car.chat.shift(); S.d.msg = ''; S.d.msgPc = false; if (pc) log(car, 'Pedido de peças no chat'); Store.saveCar(car); render(); const m = $('main'); if (m) m.scrollTop = m.scrollHeight; },
  msgPc() { S.d.msgPc = !S.d.msgPc; const ta = $('#msgTxt'); if (ta) S.d.msg = ta.value; render(); const t2 = $('#msgTxt'); if (t2) t2.focus(); },
  geraOrc() { if (!podeOrcar()) return toast('Só consultor, chefe de oficina e gestor alteram o orçamento.'); const car = cur(); car.orc = { num: car.num, em: new Date().toISOString(), por: S.me }; salva(car, `Orçamento ${car.num} gerado a partir do checklist`); render(); },
  addItemOrc() { if (!podeOrcar()) return toast('Só consultor, chefe de oficina e gestor alteram o orçamento.'); const car = cur(), k = 'x' + uid(); car.ops = car.ops || {}; car.ops[k] = { manual: true, nome: '', valor: 0 }; Store.saveCar(car); render(); const el = document.getElementById('on-' + k); if (el) el.focus(); },
  opFora(d) { if (!podeOrcar()) return; const car = cur(); car.ops = car.ops || {}; const o = car.ops[d.k] = car.ops[d.k] || {}; if (o.manual) delete car.ops[d.k]; else o.fora = !o.fora; Store.saveCar(car); render(); },
  enviaOrc() { if (!podeOrcar()) return toast('Só consultor, chefe de oficina e gestor alteram o orçamento.');
    const car = cur(), ls = linhasOrc(car, S.cfg); car.ops = car.ops || {}; let n = 0, tot = 0;
    ls.forEach(l => { const o = car.ops[l.key] = car.ops[l.key] || {}; if (Number(o.valor) > 0) { if (o.st !== 'aprovada') o.st = 'enviada'; n++; tot += Number(o.valor); } });
    if (!n) return toast('Coloque o valor em pelo menos um item.');
    car.cliEnv = new Date().toISOString(); car.cliResp = null; salva(car, `Orçamento ${car.orc ? car.orc.num : ''} enviado ao cliente: ${n} itens, ${brl(tot)}`);
    const fase = stDe(S.cfg, car.status).fase;
    if (S.cfg.status.some(s => s.id === 'aprov') && (fase === 'exec' || fase === 'fila') && !bloqueios(car, S.cfg, 'aprov').length) aplicaStatus(car, 'aprov');
    S.tab = 'cliente'; toast('Enviado. Agora mande a mensagem ao cliente.'); render();
  },
  verCliente() { S.d.cli = {}; S.d.cliNome = ''; S.view = 'cliente'; render(); const m = $('main'); if (m) m.scrollTop = 0; },
  saiCliente() { S.view = 'car'; S.tab = 'cliente'; render(); },
  cliEsc(d) { (S.d.cli = S.d.cli || {})[d.k] = d.v; render(); },
  cliConf() {
    const car = cur(), nome = (S.d.cliNome || '').trim(), esc2 = S.d.cli || {}; if (nome.split(' ').length < 2) return toast('Informe o nome completo.');
    let tot = 0, n = 0; Object.entries(car.ops || {}).forEach(([k, o]) => { if (o.fora || !(Number(o.valor) > 0)) return; o.st = esc2[k] === 'sim' ? 'aprovada' : 'recusada'; if (o.st === 'aprovada') { tot += Number(o.valor); n++; } });
    car.cliResp = new Date().toISOString(); car.cliNome = nome; salva(car, `Cliente ${nome} aprovou ${n} itens, ${brl(tot)} (registrado na prévia)`); toast('Resposta registrada'); render();
  },
  copia(d) { const el = document.getElementById(d.de); navigator.clipboard.writeText(el.value).then(() => toast('Copiado'), () => { el.select(); toast('Selecione e copie o texto.'); }); },
  mic(d, el) {
    const D = Store.dict; if (!D) return;
    if (S.micFor) { D.stop().catch(() => {}); return; }
    S.micFor = d.for; el.setAttribute('aria-pressed', 'true');
    D.start().catch(e => { S.micFor = null; el.setAttribute('aria-pressed', 'false'); if (e && e.code === 'not_granted') { Store.dict = null; toast('Microfone não liberado. Use o teclado.'); render(); } });
  },
  /* configurações */
  cfgTab(d) { S.cfgTab = d.t; S.cfgCl = null; render(); },
  cfgCl(d) { S.cfgCl = d.id || null; S.cfgOpen = null; render(); const m = $('main'); if (m) m.scrollTop = 0; },
  cfAdd(d) { const l = pega(d.l), base = d.l.split('.').pop(); const novo = base === 'itens' ? it('Novo item') : base === 'grupos' ? { id: uid('g'), nome: 'Novo grupo', desc: '', itens: [] } : NOVOS[base](); l.push(novo); if (base === 'itens') S.cfgOpen = novo.id; Store.saveCfg(); render(); },
  cfDel(d) {
    const l = pega(d.l), x = l[+d.i], base = d.l.split('.').pop();
    if (base === 'status' && [...S.cars.values()].some(c => c.status === x.id)) return toast('Há carros neste status. Mova os carros antes de remover.');
    if (base === 'equipe' || l.length <= 1) return toast('Mantenha pelo menos um registro.');
    if (base === 'checklists' && [...S.cars.values()].some(c => c.cl && c.cl[x.id])) return toast('Este checklist já foi usado. Deixe inativo em vez de remover.');
    l.splice(+d.i, 1); Store.saveCfg(); render();
  },
  cfMove(d) { const l = pega(d.l), i = +d.i, j = i + (+d.d); if (j < 0 || j >= l.length) return; [l[i], l[j]] = [l[j], l[i]]; Store.saveCfg(); render(); },
  cfMed(d, el) { const i = pega(d.p); i.m = el.checked ? { un: 'mm', dir: 'min', a: 3, b: 1.6 } : null; S.cfgOpen = i.id; Store.saveCfg(); render(); },
  cfCond(d, el) {
    const i = pega(d.p), c = i.c || {}, fora = new Set([...(c.nc || []), ...(c.c ? COMBS.map(x => x[0]).filter(x => !c.c.includes(x)) : [])]);
    if (el.checked) fora.add(d.v); else fora.delete(d.v);
    const nv = {}; if (fora.size) nv.nc = [...fora]; if (c.cb) nv.cb = c.cb; i.c = Object.keys(nv).length ? nv : null; S.cfgOpen = i.id; Store.saveCfg(); render();
  },
  addEx() { if (Store.modo === 'db') { S.cfg.semEx = false; S.exMem = null; Store.saveCfg(); Store.juntaEx(); } else exemplos(S.cfg, new Date()).forEach(c => Store.saveCar(c)); toast('Exemplos carregados'); render(); },
  delEx() { const db = Store.modo === 'db'; [...S.cars.values()].filter(c => c.exemplo).forEach(c => { if (!db || Store.viuDoc.has(c.id)) Store.delCar(c.id); else S.cars.delete(c.id); }); if (db) { S.cfg.semEx = true; Store.saveCfg(); } S.view = 'cfg'; toast('Exemplos apagados'); render(); },
  cfgCopia() { navigator.clipboard.writeText(JSON.stringify(S.cfg)).then(() => toast('Configuração copiada'), () => { S.d.cfgTxt = JSON.stringify(S.cfg); render(); toast('Copie o texto da caixa.'); }); },
  cfgImporta() { try { const c = JSON.parse(S.d.cfgTxt || ''); if (!c || !c.status || !c.checklists) throw 0; S.cfg = normalizaCfg(c); S.d.cfgTxt = ''; Store.saveCfg(); aplicaMarca(); toast('Configuração importada'); render(); } catch (e) { toast('O texto colado não é uma configuração válida.'); } },
};

/* campos: atualizam o estado sem redesenhar */
const IN = {
  busca(el) { S.f.q = el.value; clearTimeout(IN.t); IN.t = setTimeout(() => { render(); const b = $('#busca'); if (b) { b.focus(); b.setSelectionRange(b.value.length, b.value.length); } }, 250); },
  novo(el) { S.novo[el.dataset.k] = el.value; guardaNovo(); },
  d(el) { S.d[el.dataset.k] = el.value; },
  carObs(el) { cur().obs = el.value; },
  med(el) { const r = respDe(cur(), S.clTpl, el.dataset.i, true); r.m = r.m || {}; r.m[el.dataset.p] = el.value.replace(',', '.').trim(); if (r.v === 'na') r.v = undefined; r.por = S.me; r.em = new Date().toISOString(); },
  opNome(el) { const car = cur(); car.ops = car.ops || {}; (car.ops[el.dataset.k] = car.ops[el.dataset.k] || {}).nome = el.value; },
  opVal(el) { const car = cur(); car.ops = car.ops || {}; (car.ops[el.dataset.k] = car.ops[el.dataset.k] || {}).valor = parseFloat(el.value.replace(/\./g, '').replace(',', '.')) || 0; },
};
const CH = {
  ftec(el) { S.f.tec = el.value; render(); },
  novoChk(el) { S.novo[el.dataset.k] = el.checked; },
  /* não redesenha a tela: quem está digitando não pode perder o campo em que acabou de tocar */
  placa(el) {
    const p = String(el.value || '').toUpperCase().replace(/[^A-Z0-9]/g, ''), n = S.novo; n.placa = p;
    const ant = [...S.cars.values()].filter(c => c.placa === p && !c.del).sort((a, b) => +new Date(b.criado) - +new Date(a.criado));
    if (ant.length) { const a = ant[0]; n.modelo = n.modelo || a.veiculo.modelo; n.ano = n.ano || a.veiculo.ano; n.cor = n.cor || a.veiculo.cor; n.comb = a.veiculo.comb; n.cambio = a.veiculo.cambio; n.nome = n.nome || a.cliente.nome; n.tel = n.tel || a.cliente.tel; n.hist = `Este veículo já passou ${ant.length} vez(es) pela oficina. Última entrada em ${fmtD(a.criado)}: ${a.relato}`; }
    else n.hist = '';
    guardaNovo();
    if (S.view !== 'novo' || !$('#n-placa')) return;
    for (const k of ['placa', 'modelo', 'ano', 'cor', 'nome', 'tel']) { const i = $('#n-' + k); if (i && i !== document.activeElement && i.value !== String(n[k] || '')) i.value = n[k] || ''; }
    document.querySelectorAll('[data-act="novoSet"]').forEach(b => { if (b.dataset.k === 'comb' || b.dataset.k === 'cambio') b.setAttribute('aria-pressed', String(String(n[b.dataset.k]) === b.dataset.v)); });
    const h = $('#n-hist'); if (h) h.textContent = n.hist || '';
    const l = $('#n-lida'); if (l) l.textContent = n.lida || '';
  },
  carObs() { const car = cur(); salva(car, 'Observação da oficina atualizada'); },
  med() { const car = cur(); Store.saveCar(car); soft2(); },
  opVal(el) { Store.saveCar(cur()); if (el.dataset.in === 'opVal') soft2(); },
  async foto(el) {
    const file = el.files && el.files[0]; if (!file) return; const d = el.dataset, car = cur(); el.value = '';
    toast('Enviando…');
    try {
      const m = await sobe(file), c2 = S.cars.get(car.id) || car;
      if (d.alvo === 'slot') { c2.fotos = c2.fotos || {}; c2.fotos[d.s] = m; salva(c2, 'Foto de entrada: ' + ((S.cfg.fotos.find(f => f.id === d.s) || {}).nome || d.s)); }
      else if (d.alvo === 'extra') { m.sec = S.d.sec || 'servico'; (c2.extras = c2.extras || []).push(m); salva(c2, 'Evidência adicionada (' + (SECS.find(s => s[0] === m.sec) || [, ''])[1] + ')'); }
      else if (d.alvo === 'obs') { const sh = S.sheet; if (!sh) return; const r = respDe(c2, sh.tpl, sh.i, true); (r.f = r.f || []).push(m); const ta = $('#obsTxt'); if (ta) S.d.obs = ta.value; Store.saveCar(c2); }
      else if (d.alvo === 'chat') { (c2.chat = c2.chat || []).push({ id: uid('m'), por: S.me, em: m.em, txt: (S.d.msg || '').trim(), a: m.a, t: m.t }); S.d.msg = ''; Store.saveCar(c2); }
      render();
    } catch (e) { toast(e && e.message ? e.message : 'Não foi possível enviar o arquivo.'); }
  },
};
/* redesenha depois que o foco sair do campo, para não atrapalhar a digitação em sequência */
function soft2() { setTimeout(() => { const a = document.activeElement; if (a && /^(INPUT|TEXTAREA)$/.test(a.tagName) && (a.dataset.in === 'med' || a.dataset.in === 'opVal' || a.dataset.in === 'opNome')) { S.dirty = true; return; } render(); }, 60); }

document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el || el.disabled) return;
  if (el.tagName === 'INPUT' && el.type === 'checkbox') return; /* tratado em change */
  const f = ACT[el.dataset.act]; if (f) f(el.dataset, el, e);
});
document.addEventListener('input', e => {
  const el = e.target;
  if (el.dataset.in && IN[el.dataset.in]) IN[el.dataset.in](el);
  if (el.dataset.cf && el.type !== 'checkbox' && el.tagName !== 'SELECT') cfSet(el, false);
});
document.addEventListener('change', e => {
  const el = e.target;
  if (el.dataset.ch && CH[el.dataset.ch]) CH[el.dataset.ch](el);
  if (el.dataset.cf) cfSet(el, true);
  if (el.dataset.act && el.type === 'checkbox' && ACT[el.dataset.act]) ACT[el.dataset.act](el.dataset, el, e);
  if (el.dataset.actCh === 'cfCambio') { const i = pega(el.dataset.p), c = Object.assign({}, i.c || {}); if (el.value) c.cb = [el.value]; else delete c.cb; i.c = Object.keys(c).length ? c : null; S.cfgOpen = i.id; Store.saveCfg(); render(); }
});
function cfSet(el, fim) {
  const ty = el.dataset.ty; let v = el.type === 'checkbox' ? el.checked : el.value;
  if (ty === 'num') { v = parseFloat(String(v).replace(',', '.')); if (!isFinite(v)) { if (!fim) return; v = 0; } }
  if (ty === 'lista') { v = String(v).split(',').map(s => s.trim()).filter(Boolean); if (!v.length) v = undefined; }
  if (ty === 'lista' && v === undefined) { const o = pega(el.dataset.cf.split('.').slice(0, -1).join('.')); delete o.pos; } else poe(el.dataset.cf, v);
  Store.saveCfg();
  if (el.dataset.cf === 'marca.cor') aplicaMarca();
  if (fim && (el.dataset.re || el.type === 'checkbox')) setTimeout(() => { const x = document.activeElement, id = x && x.id; render(); const e = id && document.getElementById(id); if (e && e !== document.activeElement) e.focus(); }, 0);
}
document.addEventListener('focusout', () => { if (S.dirty) setTimeout(() => { const a = document.activeElement; if (!(a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && $('#app').contains(a))) render(); }, 80); });
document.addEventListener('toggle', e => { const el = e.target; if (el.dataset && el.dataset.item) { if (el.open) S.cfgOpen = el.dataset.item; else if (S.cfgOpen === el.dataset.item) S.cfgOpen = null; } }, true);
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && S.sheet && !(S.sheet.t === 'quem' && !S.me)) { S.sheet = null; render(); }
  if (e.key === 'Enter' && !e.shiftKey && e.target.id === 'msgTxt') { e.preventDefault(); ACT.enviaMsg(); }
});
/* arrastar cartões entre colunas no computador */
let arrasta = null;
document.addEventListener('dragstart', e => { const c = e.target.closest && e.target.closest('.card'); if (c) { arrasta = c.dataset.id; e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', arrasta); } catch (x) {} } });
document.addEventListener('dragover', e => { const col = e.target.closest && e.target.closest('.col'); if (col && arrasta) { e.preventDefault(); document.querySelectorAll('.col.over').forEach(x => x !== col && x.classList.remove('over')); col.classList.add('over'); } });
document.addEventListener('drop', e => { const col = e.target.closest && e.target.closest('.col'); document.querySelectorAll('.col.over').forEach(x => x.classList.remove('over')); if (col && arrasta) { e.preventDefault(); const car = S.cars.get(arrasta); arrasta = null; if (car) { S.carId = car.id; tentaStatus(car, col.dataset.col); } } });
document.addEventListener('dragend', () => { arrasta = null; document.querySelectorAll('.col.over').forEach(x => x.classList.remove('over')); });

function guardaNovo() { try { if (S.novo) localStorage.setItem('rampa.novo', JSON.stringify(Object.assign({}, S.novo, { fotoTras: undefined, env: undefined, lendo: undefined }))); else localStorage.removeItem('rampa.novo'); } catch (e) {} }

/* nova entrada: as fotos vêm primeiro. A da frente é a principal e é nela que a placa é lida. */
CH.novoFoto = async function (el) {
  const file = el.files && el.files[0], slot = el.dataset.s; el.value = ''; if (!file || !S.novo) return;
  const n = S.novo; if (!n.id) n.id = Store.novoId ? Store.novoId() : uid('c');
  n.fotos = n.fotos || {}; n.env = n.env || {}; n.env[slot] = true; render();
  const lePlaca = slot === 'frontal' && !placaOk((n.placa || '').toUpperCase().replace(/[^A-Z0-9]/g, '')) && (Store.sample || Store.leituraPlaca);
  const leitura = lePlaca ? lePlacaNaFoto(file) : null;
  try { const m = await sobe(file); if (S.novo === n) n.fotos[slot] = m; }
  catch (e) { toast(e && e.message ? e.message : 'Não foi possível enviar a foto.'); }
  if (S.novo !== n) return;
  delete n.env[slot]; guardaNovo(); if (S.view === 'novo') soft();
  if (leitura) await leitura;
};
async function lePlacaNaFoto(file) {
  const n = S.novo; if (!n) return;
  n.lendo = true; n.lida = ''; const l = $('#n-lida'); if (l) l.textContent = 'Lendo a placa na foto…';
  try {
    if (Store.leituraPlaca) n.lida = await Store.leituraPlaca(file, n);
    else {
      const blob = await comprime(file, 1400, 0.82);
      const r = await Store.sample.json('Leia a placa do veículo desta foto (padrão brasileiro, 7 caracteres: ABC1D23 ou ABC1234). Responda somente um JSON no formato {"placa":"","marca_modelo":"","cor":""}. Em "placa" coloque os 7 caracteres sem hífen, ou vazio se não der para ler com segurança. Em "marca_modelo" coloque marca e modelo só se der para reconhecer pelo visual ou pelos emblemas, senão deixe vazio. Em "cor" a cor predominante do veículo.', { images: [blob], cache: false });
      const p = String((r && r.placa) || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (p) { n.placa = p; if (r.marca_modelo && !n.modelo) n.modelo = String(r.marca_modelo).slice(0, 60); if (r.cor && !n.cor) n.cor = String(r.cor).slice(0, 30); n.lida = placaOk(p) ? 'Placa lida pela foto. Confira os dados antes de salvar.' : 'Li "' + p + '", mas não parece uma placa válida. Corrija no campo.'; }
      else n.lida = 'Não consegui ler a placa nesta foto. Digite a placa ou refaça a foto mais de perto.';
    }
  } catch (e) { n.lida = e && e.code === 'rate_limited' ? 'Muitas leituras seguidas. Aguarde um instante ou digite a placa.' : 'A leitura pela foto não está disponível agora. Digite a placa.'; if (e && e.code === 'not_granted') Store.sample = null; }
  n.lendo = false; if (S.novo !== n) return;
  guardaNovo(); if (S.view === 'novo') { CH.placa({ value: n.placa || '' }); soft(); const l2 = $('#n-lida'); if (l2) l2.textContent = n.lida || ''; }
}
ACT.novoDelFoto = function (d) { const n = S.novo; if (n && n.fotos) { delete n.fotos[d.s]; guardaNovo(); render(); } };
ACT.rola = function (d, el, e) { if (e) e.preventDefault(); const x = document.getElementById(d.v); if (x) x.scrollIntoView({ behavior: 'smooth', block: 'start' }); };

/* ---------- partida ---------- */
function partida(d) {
  d = d || {};
  for (const k of ['view', 'carId', 'tab', 'clTpl', 'cfgTab', 'cfgCl']) if (d[k] !== undefined && d[k] !== null) S[k] = d[k];
  if (S.view === 'cliente') S.view = S.carId ? 'car' : 'patio';
  try { S.me = localStorage.getItem('rampa.me'); S.novo = JSON.parse(localStorage.getItem('rampa.novo') || 'null'); if (S.novo) S.novo.lendo = false; } catch (e) {}
  if (S.view === 'novo' && !S.novo) S.view = 'patio';
  render(); Store.init();
  const espera = setInterval(() => { if (S.loaded) { clearInterval(espera); if (Store.modo !== 'supa' && !eu()) { S.me = null; S.sheet = { t: 'quem' }; render(); } } }, 200);
  setInterval(() => { if (S.loaded && !S.sheet && S.view === 'patio') soft(); }, 60000);
  const h = window.claude && window.claude.hot;
  if (h && h.snapshot) h.snapshot(() => ({ view: S.view, carId: S.carId, tab: S.tab, clTpl: S.clTpl, cfgTab: S.cfgTab, cfgCl: S.cfgCl }));
}
(function () { const h = window.claude && window.claude.hot; if (h && h.ready) h.ready(partida); else partida(h && h.data ? h.data : {}); })();
