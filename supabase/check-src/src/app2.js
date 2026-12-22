/* ===== Rampa: nova entrada e ficha do carro ===== */
const seg = (act, k, atual, ops) => `<div class="seg" role="group">${ops.map(([v, t]) => `<button type="button" data-act="${act}" data-k="${k}" data-v="${v}" aria-pressed="${String(atual) === String(v)}">${esc(t)}</button>`).join('')}</div>`;

function slotNovo(n, f) {
  const m = n.fotos && n.fotos[f.id], env = n.env && n.env[f.id], frente = f.id === 'frontal';
  if (m) return `<div class="slot done">${midia(m)}<span class="cap">${esc(f.nome)}${frente ? ' · principal' : ''}</span><button class="x" data-act="novoDelFoto" data-s="${f.id}" aria-label="Remover foto">${IC.x}</button></div>`;
  return `<label class="slot${f.obrig ? ' req' : ''}${frente ? ' first' : ''}${env ? ' busy' : ''}">${IC.cam}<span>${env ? 'Enviando…' : esc(f.nome)}</span>${frente ? '<span class="chip dark">Lê a placa</span>' : f.obrig ? '<span class="chip ru">Obrigatória</span>' : ''}<input type="file" accept="image/*" capture="environment" data-ch="novoFoto" data-s="${f.id}" aria-label="Fotografar ${esc(f.nome)}"${env ? ' disabled' : ''}></label>`;
}
function viewNovo() {
  const n = S.novo, cfg = S.cfg, tipo = cfg.tipos.find(t => t.id === n.tipo) || cfg.tipos[0];
  const campo = (k, rot, extra = '') => `<label class="f">${rot}<input class="in" id="n-${k}" data-in="novo" data-k="${k}" value="${esc(n[k] || '')}" ${extra}></label>`;
  const tecs = cfg.equipe.filter(u => u.ativo && u.papel === 'tecnico');
  const fotos = n.fotos || {}, feitas = cfg.fotos.filter(f => fotos[f.id]).length, faltam = cfg.fotos.filter(f => f.obrig && !fotos[f.id]).length;
  const le = !!(Store.sample || Store.leituraPlaca), temFrente = !!fotos.frontal;
  const okV = placaOk((n.placa || '').toUpperCase().replace(/[^A-Z0-9]/g, '')) && (n.modelo || '').trim(), okC = (n.nome || '').trim(), okR = (n.relato || '').trim() && (!cfg.regras.previsao || n.previsao);
  const passo = (i, t, ok) => `<a class="stp${ok ? ' ok' : ''}" href="#np-${i}" data-act="rola" data-v="np-${i}"><i>${ok ? '✓' : i}</i>${t}</a>`;
  return `<div class="stack novo" style="max-width:820px;margin:0 auto">
    <div class="row"><button class="ico" data-act="ir" data-v="patio" aria-label="Voltar">${IC.back}</button><h1 class="grow">Nova entrada</h1><button class="btn sm" data-act="limpaNovo">Limpar</button></div>
    <nav class="stps" aria-label="Etapas">${passo(1, 'Fotos', feitas && !faltam)}${passo(2, 'Veículo', okV)}${passo(3, 'Cliente', okC)}${passo(4, 'Serviço', okR)}</nav>
    ${S.novoErr.length ? `<div class="blk"><b>Confira antes de salvar:</b><ul style="margin:6px 0 0;padding-left:18px">${S.novoErr.map(e => `<li>${esc(e)}</li>`).join('')}</ul></div>` : ''}
    <div class="panel stack" id="np-1">
      <div class="row" style="justify-content:space-between"><h3>1. Fotos do veículo</h3><span class="chip ${faltam ? '' : 'ok'}">${feitas} de ${cfg.fotos.length}${faltam ? ' · faltam ' + faltam + ' obrigatórias' : ''}</span></div>
      ${temFrente ? '' : `<label class="btn ink big cta${n.env && n.env.frontal ? ' busy' : ''}" style="position:relative;overflow:hidden">${IC.cam} ${n.env && n.env.frontal ? 'Enviando a foto…' : 'Fotografar a frente do veículo'}<input type="file" accept="image/*" capture="environment" data-ch="novoFoto" data-s="frontal" style="position:absolute;inset:0;opacity:0" aria-label="Fotografar a frente do veículo"${n.env && n.env.frontal ? ' disabled' : ''}></label>
      <p class="small muted" style="margin:0">Comece pela frente, com a placa aparecendo. ${le ? 'O sistema lê a placa nesta foto, preenche os dados do veículo e usa ela como foto principal.' : 'Ela vira a foto principal do veículo.'}</p>`}
      <p class="small" id="n-lida" style="margin:0;font-weight:600">${esc(n.lendo ? 'Lendo a placa na foto…' : n.lida || '')}</p>
      <div class="slots">${cfg.fotos.map(f => slotNovo(n, f)).join('')}</div>
    </div>
    <div class="panel stack" id="np-2">
      <h3>2. Veículo</h3>
      <div class="grid2">
        <label class="f">Placa<input class="in" id="n-placa" data-in="novo" data-k="placa" data-ch="placa" value="${esc(n.placa || '')}" maxlength="8" autocapitalize="characters" placeholder="ABC1D23" style="font:700 22px var(--display);letter-spacing:.08em;text-transform:uppercase"></label>
        ${campo('modelo', 'Marca e modelo', 'placeholder="Ex.: Kia Sportage EX"')}
        ${campo('ano', 'Ano', 'inputmode="numeric" maxlength="4"')}
        ${campo('cor', 'Cor')}
        ${campo('km', 'Quilometragem', 'inputmode="numeric"')}
      </div>
      <p class="small muted" id="n-hist" style="margin:0">${esc(n.hist || '')}</p>
      <div class="row"><span class="small muted" style="min-width:90px">Combustível</span>${seg('novoSet', 'comb', n.comb, COMBS)}</div>
      <div class="row"><span class="small muted" style="min-width:90px">Câmbio</span>${seg('novoSet', 'cambio', n.cambio, CAMBIOS)}</div>
      <div class="row"><span class="small muted" style="min-width:90px">Tanque</span>${seg('novoSet', 'nivel', n.nivel, [[0, 'Reserva'], [1, '1/4'], [2, '1/2'], [3, '3/4'], [4, 'Cheio']])}</div>
    </div>
    <div class="panel stack" id="np-3">
      <h3>3. Cliente</h3>
      <div class="grid2">${campo('nome', 'Nome')}${campo('tel', 'WhatsApp com DDD', 'inputmode="tel"')}</div>
      <label class="sw"><input type="checkbox" data-ch="novoChk" data-k="aguarda" ${n.aguarda ? 'checked' : ''}><div><b>Cliente aguarda na loja</b><span>O carro sobe para o topo da fila e fica marcado no pátio.</span></div></label>
    </div>
    <div class="panel stack" id="np-4">
      <h3>4. Reclamação e combinado</h3>
      <div><span class="small muted">Tipo de atendimento</span>${seg('novoSet', 'tipo', n.tipo, cfg.tipos.map(t => [t.id, t.nome]))}</div>
      ${tipo.origem ? campo('origem', 'O.S. ou atendimento de origem', 'placeholder="Número da O.S. anterior"') : ''}
      <label class="f"><span class="row" style="justify-content:space-between">Relato do cliente, nas palavras dele ${micBtn('n-relato')}</span><textarea class="in" id="n-relato" data-in="novo" data-k="relato" placeholder="O que o cliente sente, quando acontece e desde quando">${esc(n.relato || '')}</textarea></label>
      ${campo('pertences', 'Pertences e objetos de valor no veículo', 'placeholder="Ex.: cadeirinha, óculos no console"')}
      <div class="grid2">
        <label class="f">Previsão de entrega${cfg.regras.previsao ? ' (obrigatória)' : ''}<input class="in" id="n-previsao" type="datetime-local" data-in="novo" data-k="previsao" value="${esc(n.previsao || '')}"></label>
        <label class="f">Técnico<select class="in" id="n-tecnico" data-in="novo" data-k="tecnico"><option value="">Definir depois</option>${tecs.map(u => `<option value="${u.id}"${n.tecnico === u.id ? ' selected' : ''}>${esc(u.nome)}</option>`).join('')}</select></label>
      </div>
    </div>
    <div class="novo-fim"><button class="btn pri big" data-act="criar">Registrar entrada</button></div>
  </div>`;
}
const placaOk = p => /^[A-Z]{3}\d[A-Z0-9]\d{2}$/.test(p);
function criaCarro() {
  const n = S.novo, cfg = S.cfg, e = [], tipo = cfg.tipos.find(t => t.id === n.tipo) || cfg.tipos[0];
  const placa = (n.placa || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!placaOk(placa)) e.push('Placa inválida. Use o padrão ABC1D23 ou ABC1234.');
  if (!(n.modelo || '').trim()) e.push('Informe marca e modelo.');
  if (!(n.nome || '').trim()) e.push('Informe o nome do cliente.');
  if (!(n.relato || '').trim()) e.push('Escreva o relato do cliente.');
  if (tipo.origem && !(n.origem || '').trim()) e.push('Retrabalho exige a O.S. de origem.');
  if (cfg.regras.previsao && !n.previsao) e.push('Combine e informe a previsão de entrega.');
  if (n.previsao && +new Date(n.previsao) < Date.now()) e.push('A previsão de entrega já passou. Combine uma data futura.');
  if (!S.me) e.push('Escolha quem está usando o sistema.');
  S.novoErr = e; if (e.length) { render(); const m = $('main'); if (m) m.scrollTop = 0; return; }
  const agora = new Date(), pre = String(agora.getFullYear()).slice(2) + p2(agora.getMonth() + 1);
  const seq = [...S.cars.values()].filter(c => (c.num || '').startsWith(pre + '-')).length + 1;
  const car = {
    id: n.id || (Store.novoId ? Store.novoId() : uid('c')), num: pre + '-' + String(seq).padStart(3, '0'), tipo: tipo.id, origem: (n.origem || '').trim(), placa,
    veiculo: { modelo: n.modelo.trim(), ano: n.ano || '', cor: n.cor || '', comb: n.comb, cambio: n.cambio, km: parseInt(String(n.km || '').replace(/\D/g, ''), 10) || null },
    cliente: { nome: n.nome.trim(), tel: String(n.tel || '').replace(/\D/g, '') }, relato: n.relato.trim(), pertences: (n.pertences || '').trim(), obs: '',
    comb: Number(n.nivel), aguarda: !!n.aguarda, previsao: n.previsao ? new Date(n.previsao).toISOString() : null,
    status: cfg.status[0].id, criado: agora.toISOString(), desde: agora.toISOString(), criadoPor: S.me, consultor: S.me, tecnicos: n.tecnico ? [n.tecnico] : [],
    fotos: {}, extras: [], avarias: [], cl: {}, pecas: [], chat: [], ops: {}, hist: [{ s: cfg.status[0].id, de: agora.toISOString(), por: S.me }], log: [],
  };
  car.fotos = Object.assign({}, n.fotos || {});
  if (n.chassi) car.veiculo.chassi = n.chassi;
  salva(car, 'Entrada registrada');
  S.novo = null; guardaNovo(); S.view = 'car'; S.carId = car.id; S.tab = fotosFaltando(car, cfg).length ? 'fotos' : 'resumo'; S.clTpl = null; toast('Entrada ' + car.num + ' registrada'); render();
}

/* ---------- ficha do carro ---------- */
function viewCar(car) {
  const cfg = S.cfg, st = stDe(cfg, car.status), ach = achados(car, cfg);
  const abas = [['resumo', 'Resumo', ''], ['fotos', 'Fotos', Object.keys(car.fotos || {}).length + (car.extras || []).length], ['checklist', 'Checklist', ''], ['chat', 'Chat', (car.chat || []).length], ['orc', 'Orçamento', car.orc ? linhasOrc(car, cfg).length : ''], ['cliente', 'Cliente', ''], ['hist', 'Histórico', '']];
  const corpo = { resumo: tabResumo, fotos: tabFotos, checklist: tabChecklist, chat: tabChat, orc: tabOrc, cliente: tabCliente, hist: tabHist }[S.tab] || tabResumo;
  return `<main><div class="carh">
    <div class="carh-in">
      <button class="ico" data-act="ir" data-v="patio" aria-label="Voltar ao pátio">${IC.back}</button>
      <span class="plate lg"><b>${esc(car.placa)}</b></span>
      <div class="tt"><b>${esc(car.veiculo.modelo)} ${esc(car.veiculo.ano || '')}</b><span class="small muted">${esc(car.num)} · ${esc(car.cliente.nome)}</span></div>
      <button class="stbtn" style="--st:${esc(st.cor)}" data-act="st" data-id="${car.id}">${esc(st.nome)} ▾</button>
    </div>
    <div class="tabs" role="tablist">${abas.map(([k, t, n]) => `<button role="tab" data-act="tab" data-t="${k}" aria-selected="${S.tab === k}">${t}${n ? `<span class="n num">${n}</span>` : ''}</button>`).join('')}</div>
  </div><div class="wrap stack">${corpo(car)}</div></main>`;
}

function tabResumo(car) {
  const cfg = S.cfg, st = stDe(cfg, car.status), prox = proximoPasso(car, cfg), tipo = cfg.tipos.find(t => t.id === car.tipo) || {};
  const v = car.veiculo, late = atrasado(car, cfg, S.agora), id = idade(car, cfg, S.agora);
  const avisos = [];
  if (late) avisos.push(`Entrega atrasada: estava combinada para ${fmtD(car.previsao)}.`);
  if (id.nivel === 2) avisos.push(`Parado em ${st.nome} há ${durTxt(id.h)} úteis. O limite deste status é ${st.sla} h.`);
  if (tipo.origem) avisos.push(`Retrabalho da ${car.origem || 'O.S. não informada'}. Trate com prioridade.`);
  if (car.motivo && (st.motivo)) avisos.push(`Motivo: ${car.motivo}`);
  const hist = (car.hist || []).map(h => { const s = stDe(cfg, h.s); return `<div class="line"><i class="dot" style="background:${esc(s.cor)}"></i><b class="grow">${esc(s.nome)}</b><span class="small muted">${fmtD(h.de)} · ${esc(nomeDe(h.por).split(' ')[0])}</span><span class="chip num">${durTxt(horasUteis(h.de, h.ate || S.agora, cfg.regras))}</span></div>`; }).join('');
  const ant = passagens(car, [...S.cars.values()]), ult = ant[0];
  const pend = ult ? linhasOrc(ult, cfg).filter(l => l.a && l.o.st !== 'aprovada').map(l => l.nome) : [];
  const tel = car.cliente.tel;
  return `${prox ? `<button class="next" data-act="tab" data-t="${prox.tab}" style="border:0;text-align:left;width:100%"><div class="grow"><b>Próximo passo</b>${esc(prox.t)}</div><span>→</span></button>` : ''}
    ${avisos.map(a => `<div class="blk">${esc(a)}</div>`).join('')}
    <div class="panel cliente"><div class="grow"><span class="rot">Cliente${car.aguarda ? ' · aguardando na loja' : ''}</span><b class="nomao">${esc(car.cliente.nome)}</b><span class="small muted num">${esc(tel || 'Sem telefone cadastrado')}</span></div>
      ${tel ? `<a class="btn" href="https://wa.me/55${esc(tel)}" target="_blank" rel="noopener">WhatsApp</a>` : ''}</div>
    <div class="duo">
      <button class="panel fato" data-act="prev"><span class="rot">Previsão de entrega</span><b class="${late ? 'ruim' : ''}">${car.previsao ? fmtD(car.previsao) : 'Não combinada'}</b><span class="small muted">Tocar para alterar</span></button>
      <button class="panel fato" data-act="tecs"><span class="rot">Técnicos</span><b>${esc((car.tecnicos || []).map(t => nomeDe(t).split(' ')[0]).join(' + ') || 'Não definido')}</b><span class="small muted">Tocar para definir</span></button>
    </div>
    <div class="facts">
      <div><span>Atendimento</span><b>${esc(tipo.nome || '')}</b></div>
      <div><span>Entrada</span><b class="num">${fmtD(car.criado)}</b></div>
      <div><span>Quilometragem</span><b class="num">${v.km ? v.km.toLocaleString('pt-BR') + ' km' : 'Não informada'}</b></div>
      <div><span>Motor e câmbio</span><b>${esc((COMBS.find(c => c[0] === v.comb) || [, ''])[1])} · ${esc((CAMBIOS.find(c => c[0] === v.cambio) || [, ''])[1])}</b></div>
      <div><span>Tanque na entrada</span><b><span class="fuel" aria-label="${car.comb} de 4">${[1, 2, 3, 4].map(i => `<i class="${car.comb >= i ? 'on' : ''}"></i>`).join('')}</span></b></div>
      <div><span>Consultor</span><b>${esc(nomeDe(car.consultor))}</b></div>
    </div>
    ${ult ? `<button class="panel stack" data-act="tab" data-t="hist" style="text-align:left;width:100%"><h3>Histórico do veículo: ${ant.length} ${ant.length === 1 ? 'passagem anterior' : 'passagens anteriores'}</h3><span>Última em ${fmtD(ult.criado)}: ${esc(ult.relato)}</span>${pend.length ? `<span class="small" style="color:var(--warn);font-weight:600">Ficou sem aprovar na última visita: ${esc(pend.slice(0, 4).join('; '))}${pend.length > 4 ? '…' : ''}</span>` : ''}</button>` : ''}
    <div class="panel stack"><h3>Relato do cliente</h3><p style="margin:0">${esc(car.relato)}</p>${car.pertences ? `<p class="small muted" style="margin:0">Pertences: ${esc(car.pertences)}</p>` : ''}</div>
    <div class="panel stack"><div class="row" style="justify-content:space-between"><h3>Diagnóstico e observações da oficina</h3>${micBtn('obsOf')}</div>
      <textarea class="in" id="obsOf" data-in="carObs" data-ch="carObs" placeholder="Conclusão técnica, causa provável, o que foi feito">${esc(car.obs || '')}</textarea></div>
    <div class="panel"><h3 style="margin-bottom:6px">Linha do tempo em horas úteis</h3>${hist}</div>
    ${ehGestor() ? '<div><button class="btn bad sm" data-act="excluir">Excluir atendimento</button></div>' : ''}`;
}

function slotFoto(car, f) {
  const m = car.fotos && car.fotos[f.id];
  if (m) return `<div class="slot done">${midia(m)}<span class="cap">${esc(f.nome)} · ${fmtD(m.em)}</span><button class="x" data-act="delFoto" data-s="${f.id}" aria-label="Remover foto">${IC.x}</button></div>`;
  return `<label class="slot${f.obrig ? ' req' : ''}">${IC.cam}<span>${esc(f.nome)}</span>${f.obrig ? '<span class="chip ru">Obrigatória</span>' : ''}<input type="file" accept="image/*" capture="environment" data-ch="foto" data-alvo="slot" data-s="${f.id}" aria-label="Fotografar ${esc(f.nome)}"></label>`;
}
const SECS = [['servico', 'Serviço'], ['avaria', 'Avaria'], ['peca', 'Peça substituída'], ['saida', 'Saída']];
function tabFotos(car) {
  const cfg = S.cfg, falta = fotosFaltando(car, cfg).length;
  const pins = (car.avarias || []).map((a, i) => `<g><circle cx="${a.x}" cy="${a.y}" r="9" fill="var(--bad)" stroke="#fff" stroke-width="2"/><text x="${a.x}" y="${a.y + 4}" text-anchor="middle" font-size="11" font-weight="700" fill="#fff">${i + 1}</text></g>`).join('');
  const sec = S.d.sec || 'servico';
  return `<div class="row" style="justify-content:space-between"><h2>Fotos de entrada</h2><span class="chip ${falta ? 'ru' : 'ok'}">${falta ? 'Faltam ' + falta + ' obrigatórias' : 'Obrigatórias completas'}</span></div>
    <div class="slots">${cfg.fotos.map(f => slotFoto(car, f)).join('')}</div>
    <h2>Avarias na chegada</h2>
    <div class="dmg">
      <svg viewBox="0 0 200 400" data-act="pin" role="img" aria-label="Desenho do veículo visto de cima. Toque para marcar uma avaria.">
        <rect x="42" y="18" width="116" height="364" rx="44" fill="var(--surface)" stroke="var(--muted)" stroke-width="2.5"/>
        <path d="M58 118q42-22 84 0l-8 46q-34-10-68 0z" fill="var(--sunken)" stroke="var(--muted)" stroke-width="2"/>
        <path d="M66 300q34 12 68 0l6 34q-40 14-80 0z" fill="var(--sunken)" stroke="var(--muted)" stroke-width="2"/>
        <rect x="64" y="172" width="72" height="120" rx="8" fill="none" stroke="var(--line)" stroke-width="2"/>
        <g fill="var(--ink)"><rect x="30" y="70" width="14" height="42" rx="5"/><rect x="156" y="70" width="14" height="42" rx="5"/><rect x="30" y="292" width="14" height="42" rx="5"/><rect x="156" y="292" width="14" height="42" rx="5"/></g>
        <text x="100" y="12" text-anchor="middle" font-size="10" font-weight="700" fill="var(--muted)">FRENTE</text>${pins}
      </svg>
      <div class="panel">${(car.avarias || []).length ? car.avarias.map((a, i) => `<div class="line"><span class="chip ru num">${i + 1}</span><b>${esc(a.tipo)}</b><span class="grow small muted">${esc(a.nota || '')}</span><button class="ico" data-act="delAv" data-i="${i}" aria-label="Remover">${IC.x}</button></div>`).join('') : '<p class="muted" style="margin:0">Toque no desenho onde houver risco, amassado ou trinca. Isso protege a oficina de reclamação na entrega.</p>'}</div>
    </div>
    <h2>Evidências do serviço</h2>
    <div class="row">${seg('dSet', 'sec', sec, SECS)}
      <label class="btn pri" style="position:relative;overflow:hidden">${IC.cam} Foto ou vídeo<input type="file" accept="image/*,video/*" data-ch="foto" data-alvo="extra" style="position:absolute;inset:0;opacity:0" aria-label="Adicionar foto ou vídeo"></label></div>
    ${SECS.map(([k, t]) => { const xs = (car.extras || []).map((m, i) => [m, i]).filter(([m]) => m.sec === k); return xs.length ? `<h3>${t}</h3><div class="slots">${xs.map(([m, i]) => `<div class="slot done">${midia(m)}<span class="cap">${fmtD(m.em)} · ${esc(nomeDe(m.por).split(' ')[0])}</span><button class="x" data-act="delExtra" data-i="${i}" aria-label="Remover">${IC.x}</button></div>`).join('')}</div>` : ''; }).join('')}
    ${(car.extras || []).length ? '' : '<p class="muted">Nenhuma evidência ainda. Fotografe a peça com defeito antes de trocar e a peça nova depois de instalar.</p>'}`;
}

/* ---------- checklist ---------- */
function tabChecklist(car) {
  const cfg = S.cfg, tpl = cfg.checklists.find(t => t.id === S.clTpl && t.ativo);
  if (!tpl) {
    return `<h2>Checklists deste veículo</h2>` + cfg.checklists.filter(t => t.ativo).map(t => {
      const p = progresso(car, t, cfg), pc = p.total ? Math.round(p.feitos / p.total * 100) : 0;
      return `<button class="panel clcard" data-act="abreCl" data-t="${t.id}"><div class="ring num" style="--p:${pc}"><span>${pc}%</span></div>
        <div class="grow"><b style="font-size:17px">${esc(t.nome)}</b><div class="small muted">${esc(t.desc || '')}</div>
        <div class="meta" style="margin-top:6px"><span class="chip">${p.feitos} de ${p.total} itens</span><span class="chip">${p.modo === 'expresso' ? 'Expresso' : 'Completo'}</span>${p.ru ? `<span class="chip ru">${p.ru} ruim</span>` : ''}${p.at ? `<span class="chip at">${p.at} atenção</span>` : ''}${p.fim ? '<span class="chip ok">Concluído</span>' : ''}<span class="chip">${t.visivel ? 'Cliente vê' : 'Uso interno'}</span></div></div><span>→</span></button>`;
    }).join('');
  }
  const p = progresso(car, tpl, cfg), R = (car.cl && car.cl[tpl.id]) || { r: {} }, r = R.r || {}, fim = !!R.fim;
  const temX = tpl.grupos.some(g => g.itens.some(i => i.x)), temNaoX = tpl.grupos.some(g => g.itens.some(i => !i.x));
  const ocultos = tpl.grupos.reduce((n, g) => n + g.itens.filter(i => !aplica(i, car)).length, 0);
  const grupos = tpl.grupos.map(g => {
    const itens = g.itens.filter(i => aplica(i, car) && (p.modo !== 'expresso' || i.x)); if (!itens.length) return '';
    const ok = itens.filter(i => classItem(i, r[i.id])).length;
    return `<section class="grp"><h3>${esc(g.nome)} <span class="chip num">${ok}/${itens.length}</span>${g.desc ? `<span class="small muted" style="text-transform:none;letter-spacing:0;font-family:var(--body);font-weight:400">${esc(g.desc)}</span>` : ''}</h3>${itens.map(i => itemCl(tpl, i, r[i.id], fim)).join('')}</section>`;
  }).join('');
  const rest = p.total - p.feitos;
  return `<div class="row"><button class="ico" data-act="abreCl" data-t="" aria-label="Voltar aos checklists">${IC.back}</button><h2 class="grow">${esc(tpl.nome)}</h2><span class="chip num">${p.feitos}/${p.total}</span></div>
    ${temX && temNaoX && !fim ? `<div class="row">${seg('modoCl', tpl.id, p.modo, [['completo', 'Completo'], ['expresso', 'Expresso']])}<span class="small muted">Expresso mostra só os itens de segurança e venda rápida.</span></div>` : ''}
    ${ocultos ? `<p class="small muted" style="margin:0">${ocultos} itens não se aplicam a este veículo e foram ocultados.</p>` : ''}
    ${fim ? `<div class="panel row"><span class="chip ok">Concluído</span><span class="grow small muted">${fmtD(R.fim)} por ${esc(nomeDe(R.por))}${R.lote ? ' · ' + R.lote + ' itens marcados em lote' : ''}</span>${podeLiberar() ? '<button class="btn sm" data-act="reabreCl">Reabrir</button>' : ''}</div>` : ''}
    ${grupos}
    ${fim ? '' : `<div class="foot">${cfg.regras.lote && rest ? `<button class="btn" data-act="loteOk">Marcar os ${rest} restantes como bom</button>` : ''}<button class="btn pri" data-act="concluiCl">Concluir checklist</button></div>`}`;
}
function itemCl(tpl, i, resp, fim) {
  const c = classItem(i, resp), nObs = resp ? ((resp.o ? 1 : 0) + ((resp.f || []).length)) : 0, dis = fim ? ' disabled' : '';
  let corpo;
  if (i.m) {
    const pos = i.m.pos || ['_'];
    corpo = `<div class="meds">${pos.map(p => `<label>${p === '_' ? esc(i.m.un) : esc(p) + ' (' + esc(i.m.un) + ')'}<input class="in num" inputmode="decimal" id="m-${i.id}-${p}" data-in="med" data-ch="med" data-i="${i.id}" data-p="${p}" value="${esc(resp && resp.m && resp.m[p] !== undefined ? resp.m[p] : '')}"${dis}></label>`).join('')}
      ${c && c !== 'na' ? `<span class="chip ${c}" style="font-size:14px;padding:6px 12px">${VAL[c]}</span>` : ''}
      <button class="btn sm" data-act="resp" data-i="${i.id}" data-v="na" aria-pressed="${c === 'na'}"${dis}>N/A</button></div>
      <div class="small muted">Referência: ${esc(limiteTxt(i.m))}</div>`;
  } else {
    corpo = `<div class="ans">${['ok', 'at', 'ru', 'na'].map(v => `<button class="${v}" data-act="resp" data-i="${i.id}" data-v="${v}" aria-pressed="${c === v}"${dis}>${VAL[v]}</button>`).join('')}</div>`;
  }
  return `<div class="item v-${c || ''}" id="it-${i.id}"><div class="item-h"><b>${esc(i.n)}</b>${i.k ? '<span class="chip dark">Crítico</span>' : ''}<span class="chip ${i.s === 'seg' ? 'ru' : ''}">${SEVS[i.s]}</span>
    <button class="ico" data-act="obs" data-i="${i.id}" aria-label="Observação e fotos" style="${nObs ? 'color:var(--accent)' : ''}">${IC.note}${nObs ? `<span class="small num" style="font-weight:700">${nObs}</span>` : ''}</button></div>
    ${corpo}${resp && resp.o ? `<div class="small">${esc(resp.o)}</div>` : ''}${resp && (resp.f || []).length ? `<div class="thumbs">${resp.f.map(m => `<div class="slot done">${midia(m)}</div>`).join('')}</div>` : ''}</div>`;
}
function respDe(car, tplId, itemId, criar) {
  car.cl = car.cl || {}; const R = car.cl[tplId] = car.cl[tplId] || { modo: modoDe(car, S.cfg.checklists.find(t => t.id === tplId), S.cfg), r: {} };
  R.r = R.r || {}; if (!R.r[itemId] && criar) R.r[itemId] = { f: [] };
  return R.r[itemId];
}
function achaItem(tplId, itemId) { const t = S.cfg.checklists.find(x => x.id === tplId); for (const g of t.grupos) for (const i of g.itens) if (i.id === itemId) return i; return null; }
function folhaObs(sh) {
  const car = cur(), i = achaItem(sh.tpl, sh.i), resp = respDe(car, sh.tpl, sh.i, false) || {}, c = classItem(i, resp);
  return `<h2>${esc(i.n)}<button class="ico" data-act="fecha" aria-label="Fechar">${IC.x}</button></h2>
    <div class="row">${c ? `<span class="chip ${c}">${VAL[c]}</span>` : ''}<span class="chip">${SEVS[i.s]}</span>${i.m ? `<span class="small muted">${esc(limiteTxt(i.m))}</span>` : ''}</div>
    <label class="f"><span class="row" style="justify-content:space-between">O que você encontrou ${micBtn('obsTxt')}</span><textarea class="in" id="obsTxt" data-in="d" data-k="obs" placeholder="Descreva o defeito como explicaria ao cliente">${esc(S.d.obs || '')}</textarea></label>
    <div class="thumbs">${(resp.f || []).map((m, k) => `<div class="slot done">${midia(m)}<button class="x" data-act="delObsFoto" data-k="${k}" aria-label="Remover">${IC.x}</button></div>`).join('')}
      <label class="slot" style="width:76px;aspect-ratio:1">${IC.cam}<input type="file" accept="image/*,video/*" capture="environment" data-ch="foto" data-alvo="obs" aria-label="Adicionar foto ou vídeo do item"></label></div>
    ${c === 'ru' && S.cfg.regras.fotoRuim && !(resp.f || []).length ? '<p class="small" style="color:var(--bad);margin:0">Item ruim precisa de foto. É ela que convence o cliente.</p>' : ''}
    <button class="btn pri big" data-act="salvaObs">Salvar</button>`;
}

/* ---------- chat interno ---------- */
function tabChat(car) {
  const ms = car.chat || [];
  return `<div class="row"><span class="chip dark">Chat interno</span><span class="small muted">O cliente não vê estas mensagens.</span></div>
    <div class="chat">${ms.length ? ms.map(m => `<div class="msg${m.por === S.me ? ' me' : ''}${m.pc ? ' pc' : ''}"><small>${esc(nomeDe(m.por))} · ${fmtD(m.em)}${m.pc ? ' · <b>Pedido de peças</b>' : ''}</small>${esc(m.txt || '')}${m.a ? '<br>' + midia(m) : ''}</div>`).join('') : '<p class="muted">Sem mensagens. O técnico pede as peças por aqui, falando ou escrevendo, e o consultor responde.</p>'}</div>
    <div class="row" style="position:sticky;bottom:64px"><button class="btn sm" data-act="msgPc" aria-pressed="${!!S.d.msgPc}" style="${S.d.msgPc ? 'background:var(--warn);border-color:var(--warn);color:#fff' : 'background:var(--surface)'}">${S.d.msgPc ? 'Pedido de peças ligado' : '+ Pedir peças'}</button>${S.d.msgPc ? `<span class="small muted">${Store.dict ? 'Toque no microfone e fale as peças com a quantidade. Cada fala entra como uma linha da lista.' : 'Escreva uma peça por linha, com a quantidade.'}</span>` : ''}</div>
    ${Store.dict ? '' : '<p class="small muted" style="margin:0">Para falar em vez de digitar, toque no microfone do teclado do celular.</p>'}
    <div class="composer">
      <label class="ico" style="position:relative;overflow:hidden" title="Anexar foto ou vídeo">${IC.cam}<input type="file" accept="image/*,video/*" data-ch="foto" data-alvo="chat" style="position:absolute;inset:0;opacity:0" aria-label="Anexar foto ou vídeo"></label>
      ${micBtn('msgTxt')}
      <textarea class="in grow" id="msgTxt" data-in="d" data-k="msg" placeholder="${S.d.msgPc ? '2 × Bieleta dianteira' : 'Mensagem para a equipe'}" aria-label="Mensagem"${S.d.msgPc ? ' style="min-height:112px;height:112px"' : ''}>${esc(S.d.msg || '')}</textarea>
      <button class="btn pri" data-act="enviaMsg" aria-label="Enviar">${IC.send}</button></div>`;
}

/* ---------- orçamento a partir dos achados ---------- */
const OP_ST = { sugerida: ['', 'Sugerida'], enviada: ['at', 'Enviada ao cliente'], aprovada: ['ok', 'Aprovada'], recusada: ['ru', 'Recusada'] };
function tabOrc(car) {
  const cfg = S.cfg, ach = achados(car, cfg), ops = car.ops || {}, pcs = (car.chat || []).filter(m => m.pc);
  const caixaPc = pcs.length ? `<div class="panel stack"><h3>Peças pedidas no chat</h3>${pcs.map(m => `<div><span class="small muted">${esc(nomeDe(m.por).split(' ')[0])}, ${fmtD(m.em)}</span><br>${esc(m.txt)}</div>`).join('')}</div>` : '';
  const pode = podeOrcar(), dis = pode ? '' : ' disabled';
  if (!car.orc) {
    const ru = ach.filter(a => a.v === 'ru').length;
    if (!pode) return `<h2>Orçamento</h2><div class="panel">O orçamento é gerado pelo consultor. O checklist registrou <b>${ach.length} achados</b> até agora.</div>${caixaPc}`;
    return `<h2>Orçamento</h2><div class="panel stack">${ach.length
      ? `<p style="margin:0">O checklist <b>${esc(car.num)}</b> registrou <b>${ach.length} achados</b>: ${ru} ruim e ${ach.length - ru} em atenção.</p><button class="btn pri big" data-act="geraOrc">Gerar orçamento a partir do checklist</button>`
      : `<p class="muted" style="margin:0">O checklist ainda não tem achados. Você pode gerar o orçamento e digitar os itens.</p><button class="btn big" data-act="geraOrc">Gerar orçamento em branco</button>`}</div>${caixaPc}`;
  }
  const ls = linhasOrc(car, cfg), fora = ach.filter(a => ops[a.key] && ops[a.key].fora);
  const total = ls.reduce((s, l) => s + (Number(l.o.valor) || 0), 0), aprov = ls.reduce((s, l) => s + (l.o.st === 'aprovada' ? Number(l.o.valor) || 0 : 0), 0);
  return `<div class="row"><h2 class="grow">Orçamento ${esc(car.orc.num)}</h2><span class="chip dark">Checklist ${esc(car.num)}</span></div>
    <p class="small muted" style="margin:0">Gerado em ${fmtD(car.orc.em)} por ${esc(nomeDe(car.orc.por))}. Ajuste os textos, coloque os valores e envie. Na versão integrada, este orçamento abre direto no hub com o mesmo número.</p>
    ${caixaPc}
    <div class="panel">${ls.length ? ls.map(l => { const o = l.o, s = OP_ST[o.st || 'sugerida'], a = l.a; return `<div class="orcl">
      <input class="in" id="on-${esc(l.key)}" data-in="opNome" data-ch="opVal" data-k="${esc(l.key)}" value="${esc(l.nome)}" placeholder="Descrição do item" aria-label="Descrição do item" style="font-weight:600"${dis}>
      <div class="meta">${a ? `<span class="chip ${a.v}">${VAL[a.v]}</span><span class="chip">${SEVS[a.item.s]}</span>` : '<span class="chip">Digitado pelo consultor</span>'}<span class="chip ${s[0]}">${s[1]}</span></div>
      ${a ? `<div class="small muted">${esc([a.item.n !== l.nome ? a.item.n : '', medTxt(a.item, a.resp), a.resp.o].filter(Boolean).join(' · '))}</div>${(a.resp.f || []).length ? `<div class="thumbs">${a.resp.f.map(m => `<div class="slot done">${midia(m)}</div>`).join('')}</div>` : ''}` : ''}
      <div class="row"><label class="f grow">Valor (R$)<input class="in money num" inputmode="decimal" id="op-${esc(l.key)}" data-in="opVal" data-ch="opVal" data-k="${esc(l.key)}" value="${o.valor ? String(o.valor).replace('.', ',') : ''}"${dis}></label>${pode ? `<button class="btn sm" data-act="opFora" data-k="${esc(l.key)}" style="align-self:flex-end;min-height:42px">Retirar</button>` : ''}</div></div>`; }).join('') : '<p class="muted" style="margin:0">Nenhum item ainda.</p>'}
      ${pode ? '<div style="padding-top:12px"><button class="btn" data-act="addItemOrc">+ Item</button></div>' : ''}
      <div class="total"><span>Total</span><b class="num">${brl(total)}</b></div>
      ${aprov ? `<div class="total"><span>Aprovado pelo cliente</span><b class="num" style="color:var(--ok)">${brl(aprov)}</b></div>` : ''}</div>
    ${!pode ? '<p class="small muted" style="margin:0">Só consultor, chefe de oficina e gestor alteram o orçamento.</p>' : ''}
    ${pode && fora.length ? `<div class="panel stack"><h3>Achados fora do orçamento</h3>${fora.map(a => `<div class="row"><span class="grow">${esc(a.item.n)}</span><button class="btn sm" data-act="opFora" data-k="${esc(a.key)}">Incluir</button></div>`).join('')}</div>` : ''}
    ${pode ? `<div class="row"><button class="btn pri grow" style="min-height:50px" data-act="enviaOrc">${car.cliEnv ? 'Reenviar ao cliente' : 'Enviar ao cliente'}</button><button class="btn" style="min-height:50px" data-act="copiaOrc">Copiar itens para o hub</button></div>` : ''}`;
}

/* ---------- cliente ---------- */
function msgCliente(car) {
  const m = S.cfg.marca;
  const v = { cliente: car.cliente.nome.split(' ')[0], oficina: m.oficina, veiculo: car.veiculo.modelo, placa: car.placa, consultor: nomeDe(car.consultor).split(' ')[0], link: '[link do acompanhamento]' };
  return (m.msg || '').replace(/\{(\w+)\}/g, (x, k) => (k in v ? v[k] : x));
}
function tabCliente(car) {
  const tel = car.cliente.tel, txt = msgCliente(car);
  return `<h2>O que o cliente recebe</h2>
    <div class="facts"><div><span>Enviado</span><b>${car.cliEnv ? fmtD(car.cliEnv) : 'Ainda não'}</b></div><div><span>Resposta</span><b>${car.cliResp ? fmtD(car.cliResp) + ' · ' + esc(car.cliNome || '') : 'Sem resposta'}</b></div></div>
    <button class="btn pri big" data-act="verCliente">Abrir a visão do cliente</button>
    <div class="panel stack"><h3>Mensagem pronta</h3><textarea class="in" id="msgCli" readonly style="min-height:190px">${esc(txt)}</textarea>
      <div class="row"><button class="btn" data-act="copia" data-de="msgCli">Copiar mensagem</button>${tel ? `<a class="btn" href="https://wa.me/55${esc(tel)}?text=${encodeURIComponent(txt)}" target="_blank" rel="noopener">Abrir WhatsApp</a><span class="small muted num">${esc(tel)}</span>` : '<span class="small muted">Cliente sem telefone cadastrado.</span>'}</div>
      <p class="small muted" style="margin:0">Nesta fase de teste a visão do cliente abre aqui dentro, para você avaliar. O link público, que o cliente abre sem login, entra na próxima etapa.</p></div>`;
}
function tabHist(car) {
  const l = (car.log || []).slice().reverse(), ant = passagens(car, [...S.cars.values()]), cfg = S.cfg;
  return `<h2>Histórico do veículo</h2>${ant.length ? ant.map(c => { const ls = linhasOrc(c, cfg), ap = ls.filter(x => x.o.st === 'aprovada'), np = ls.filter(x => x.a && x.o.st !== 'aprovada');
    return `<button class="panel stack" data-act="abrir" data-id="${c.id}" style="text-align:left;width:100%"><div class="row"><b class="grow">${fmtD(c.criado)} · ${esc(c.num)}</b><span class="chip">${esc(stDe(cfg, c.status).nome)}</span></div><span>${esc(c.relato)}</span>
      <div class="meta">${c.veiculo.km ? `<span class="chip num">${c.veiculo.km.toLocaleString('pt-BR')} km</span>` : ''}${ap.length ? `<span class="chip ok">${ap.length} ${ap.length === 1 ? 'aprovado' : 'aprovados'}</span>` : ''}${np.length ? `<span class="chip at">${np.length} sem aprovar</span>` : ''}</div>
      ${np.length ? `<span class="small muted">Sem aprovar: ${esc(np.map(x => x.nome).slice(0, 5).join('; '))}</span>` : ''}</button>`; }).join('') : '<div class="panel muted">Primeira passagem deste veículo. As próximas visitas aparecem aqui, com o que foi feito e o que ficou sem aprovar.</div>'}
    <h2>Quem fez o quê neste atendimento</h2><div class="panel"><div class="log">${l.map(x => `<time>${fmtD(x.em)}</time><div><b>${esc(nomeDe(x.por))}</b> · ${esc(x.t)}</div>`).join('')}</div></div>`;
}
