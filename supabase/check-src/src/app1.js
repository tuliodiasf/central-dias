/* ===== Rampa: estado, armazenamento, casca e pátio ===== */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const p2 = n => String(n).padStart(2, '0');
const fmtD = iso => { if (!iso) return ''; const d = new Date(iso); return `${p2(d.getDate())}/${p2(d.getMonth() + 1)} ${p2(d.getHours())}:${p2(d.getMinutes())}`; };
const brl = n => 'R$ ' + (Number(n) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const paraInput = iso => { const d = new Date(iso); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}T${p2(d.getHours())}:${p2(d.getMinutes())}`; };

const IC = {
  back: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
  mic: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/></svg>',
  cam: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  send: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M3 20l18-8L3 4v6l11 2-11 2z"/></svg>',
  x: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  up: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 15l6-6 6 6"/></svg>',
  down: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>',
  note: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 5h16v11H9l-5 4z"/></svg>',
  ramp: '<svg viewBox="0 0 24 24" fill="none" stroke="var(--accent-ink)" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  patio: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3" y="4" width="7" height="16" rx="1.5"/><rect x="14" y="4" width="7" height="10" rx="1.5"/></svg>',
  ind: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M5 20V11M12 20V4M19 20v-6"/></svg>',
  cfg: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/></svg>',
  plus: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
};

const S = {
  cfg: cfgPadrao(), cars: new Map(), loaded: false, cfgOk: false, lento: false,
  me: null, view: 'patio', carId: null, tab: 'resumo', clTpl: null, cfgTab: 'marca', cfgCl: null, cfgOpen: null,
  f: { q: '', tec: '', quick: '', fim: false, st: '' }, sheet: null, novo: null, novoErr: [], d: {}, micFor: null, dirty: false, agora: new Date(),
};
const cur = () => S.cars.get(S.carId);
const eu = () => S.cfg.equipe.find(u => u.id === S.me) || null;
const nomeDe = id => (S.cfg.equipe.find(u => u.id === id) || {}).nome || 'Sem responsável';
const ehGestor = () => { const u = eu(); return !!u && (u.papel === 'gestor'); };
const podeOrcar = () => { const u = eu(); return !!u && u.papel !== 'tecnico'; };
const podeLiberar = () => { const u = eu(); return !!u && (u.papel === 'gestor' || u.papel === 'chefe'); };

function toast(msg) {
  document.querySelectorAll('.toast').forEach(x => x.remove());
  const d = document.createElement('div'); d.className = 'toast'; d.textContent = msg; d.setAttribute('role', 'status');
  document.body.append(d); setTimeout(() => d.remove(), 3200);
}
function log(car, t) { (car.log = car.log || []).push({ em: new Date().toISOString(), por: S.me, t }); if (car.log.length > 400) car.log.splice(0, car.log.length - 400); }
function salva(car, msg) { if (msg) log(car, msg); Store.saveCar(car); }

/* ---------- armazenamento: banco compartilhado quando há conta, local quando não há ---------- */
const Store = {
  modo: 'boot', db: null, assets: null, dict: null, sample: null, fila: new Map(), ocupado: new Set(), tCfg: null, cfgBusy: false, cfgDirty: false,
  init() {
    const c = window.claude;
    if (!c || !c.use) return this.local();
    const t = setTimeout(() => { if (!S.loaded) { S.lento = true; render(); } }, 10000);
    c.use('db').then(db => {
      if (!db) { clearTimeout(t); return this.local(); }
      this.db = db; this.modo = 'db';
      db.doc('config/main').onSnapshot(s => {
        if (s.exists) { if (!this.cfgDirty && !this.cfgBusy) S.cfg = normalizaCfg(clone(s.data())); S.cfgOk = true; }
        else if (!s.metadata.fromCache) S.cfgOk = true;
        aplicaMarca(); this.juntaEx(); soft();
      }, e => erroDb(e));
      db.collection('carros').onSnapshot(q => {
        if (q.metadata.fromCache && q.empty && !S.loaded) return;
        clearTimeout(t);
        const m = new Map();
        this.viuDoc = new Set(); q.docs.forEach(d => { const car = clone(d.data()); car.id = d.id; m.set(d.id, car); this.viuDoc.add(d.id); });
        for (const [id, op] of this.fila) { if (op === 'del') m.delete(id); else if (S.cars.has(id)) m.set(id, S.cars.get(id)); }
        S.cars = m; S.vivo = !q.metadata.fromCache || S.vivo; S.loaded = true; S.lento = false; this.juntaEx(); soft();
      }, e => { clearTimeout(t); erroDb(e); });
    }).catch(() => { clearTimeout(t); this.local(); });
    c.use('assets').then(a => { this.assets = a; }).catch(() => {});
    c.use('sample').then(async sp => { if (!sp) return; try { const l = await sp.limits(); if (l && l.images) { this.sample = sp; soft(); } } catch (e) {} }).catch(() => {});
    c.use('dictation').then(d => { if (d) { this.dict = d; ligaDitado(d); soft(); } }).catch(() => {});
  },
  local() {
    this.modo = 'local';
    let d = null; try { d = JSON.parse(localStorage.getItem('rampa.local') || 'null'); } catch (e) {}
    if (d && d.cfg && Array.isArray(d.cars)) { S.cfg = normalizaCfg(d.cfg); S.cars = new Map(d.cars.map(c => [c.id, c])); }
    else S.cars = new Map(exemplos(S.cfg, new Date()).map(c => [c.id, c]));
    S.loaded = true; S.cfgOk = true; aplicaMarca(); render();
  },
  /* pátio ainda sem carros reais: mostra exemplos em memória, que só são gravados se alguém mexer neles */
  juntaEx() {
    if (this.modo !== 'db' || !S.cfgOk || !S.vivo) return;
    if (S.cfg.semEx) { for (const [id, c] of S.cars) if (c.exemplo && !this.viuDoc.has(id) && !this.fila.has(id)) S.cars.delete(id); return; }
    if (!S.exMem) S.exMem = exemplos(S.cfg, new Date());
    for (const e of S.exMem) if (!S.cars.has(e.id)) S.cars.set(e.id, e);
  },
  viuDoc: new Set(),
  gravaLocal() { try { localStorage.setItem('rampa.local', JSON.stringify({ cfg: S.cfg, cars: [...S.cars.values()] })); } catch (e) {} },
  saveCar(car) {
    S.cars.set(car.id, car);
    if (this.modo !== 'db') return this.gravaLocal();
    this.fila.set(car.id, 'set'); this.roda(car.id);
  },
  delCar(id) {
    S.cars.delete(id);
    if (this.modo !== 'db') return this.gravaLocal();
    this.fila.set(id, 'del'); this.roda(id);
  },
  async roda(id) {
    if (this.ocupado.has(id)) return; this.ocupado.add(id);
    try {
      while (this.fila.has(id)) {
        const op = this.fila.get(id); const ref = this.db.doc('carros/' + id);
        if (op === 'del') { await ref.delete(); this.fila.delete(id); }
        else { const c = S.cars.get(id); this.fila.delete(id); if (c) await ref.set(clone(c)); }
      }
    } catch (e) { this.fila.delete(id); erroDb(e); } finally { this.ocupado.delete(id); }
  },
  saveCfg() {
    if (this.modo === 'db' && !S.cfgOk) return toast('Aguarde a configuração carregar antes de alterar.');
    this.cfgDirty = true; clearTimeout(this.tCfg);
    this.tCfg = setTimeout(() => this.flushCfg(), 700);
  },
  async flushCfg() {
    if (this.modo !== 'db') { this.cfgDirty = false; return this.gravaLocal(); }
    if (this.cfgBusy) return; this.cfgBusy = true;
    try { while (this.cfgDirty) { this.cfgDirty = false; await this.db.doc('config/main').set(clone(S.cfg)); } }
    catch (e) { erroDb(e); } finally { this.cfgBusy = false; }
  },
};
function erroDb(e) {
  const c = e && e.code;
  toast(c === 'quota_exceeded' ? 'O espaço de dados está cheio. Avise o gestor.' : c === 'invalid_argument' ? 'Sua conta não tem permissão para gravar aqui.' : c === 'revoked' ? 'A conexão com os dados foi encerrada. Recarregue a página.' : 'Não foi possível gravar agora. Tente de novo.');
}
function aplicaMarca() {
  const cor = /^#[0-9a-f]{6}$/i.test(S.cfg.marca.cor) ? S.cfg.marca.cor : '#1f4fd8';
  const [r, g, b] = [1, 3, 5].map(i => parseInt(cor.slice(i, i + 2), 16));
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  const st = document.documentElement.style;
  st.setProperty('--accent', cor); st.setProperty('--accent-ink', lum > 0.62 ? '#11161d' : '#ffffff');
}

/* ---------- mídia ---------- */
function comprime(file, max, q) {
  return new Promise(res => {
    if (!file.type.startsWith('image/')) return res(file);
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const cv = document.createElement('canvas'); cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); URL.revokeObjectURL(url);
      cv.toBlob(b => res(b || file), 'image/jpeg', q);
    };
    img.onerror = () => { URL.revokeObjectURL(url); res(file); };
    img.src = url;
  });
}
const lerData = blob => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(blob); });
async function sobe(file) {
  if (Store.sobe) return Store.sobe(file);
  const vid = file.type.startsWith('video/');
  if (Store.assets) {
    const blob = vid ? file : await comprime(file, 1600, 0.74);
    const r = await Store.assets.upload(blob);
    return { a: r.id, t: vid ? 'v' : 'i', em: new Date().toISOString(), por: S.me };
  }
  if (Store.modo === 'db') throw new Error('Esta conta não tem permissão para enviar fotos. Peça acesso de editor ao gestor.');
  if (vid) throw new Error('No modo local só fotos são aceitas. Vídeo funciona com a conta conectada.');
  return { a: await lerData(await comprime(file, 900, 0.6)), t: 'i', em: new Date().toISOString(), por: S.me };
}
const srcDe = m => (String(m.a).startsWith('data:') ? m.a : Store.url ? Store.url(m.a) : '/_blob/' + m.a);
const midia = (m, cls = '') => m.t === 'v'
  ? `<video class="${cls}" src="${esc(srcDe(m))}" controls playsinline preload="metadata"></video>`
  : `<img class="${cls}" src="${esc(srcDe(m))}" alt="" loading="lazy" data-act="zoom" data-src="${esc(srcDe(m))}">`;

/* ---------- ditado por voz ---------- */
function ligaDitado(D) {
  D.onFinal(({ text }) => {
    const ta = document.getElementById(S.micFor); if (!ta || !text) return;
    ta.value = (ta.value.trim() ? ta.value.trim() + ' ' : '') + text.trim();
    ta.dispatchEvent(new Event('input', { bubbles: true }));
  });
  D.onState(({ state }) => {
    if (state !== 'idle') return;
    const id = S.micFor; S.micFor = null;
    document.querySelectorAll('.mic[aria-pressed="true"]').forEach(b => b.setAttribute('aria-pressed', 'false'));
    const ta = id && document.getElementById(id); if (ta) ta.dispatchEvent(new Event('change', { bubbles: true }));
  });
}
const micBtn = alvo => Store.dict ? `<button type="button" class="ico mic" data-act="mic" data-for="${alvo}" aria-pressed="false" aria-label="Ditar por voz" title="Ditar por voz">${IC.mic}</button>` : '';

/* ---------- desenho ---------- */
function render() {
  S.agora = new Date(); S.dirty = false;
  const main = $('main'), board = $('.board'), sh = $('.sheet');
  const pos = main ? main.scrollTop : 0, bx = board ? board.scrollLeft : 0, sy = sh ? sh.scrollTop : 0, chave = $('#app').dataset.k;
  const k = S.view + '|' + (S.carId || '') + '|' + S.tab + '|' + (S.clTpl || '') + '|' + S.cfgTab + '|' + (S.cfgCl || '');
  $('#app').innerHTML = casca(); $('#app').dataset.k = k;
  const m2 = $('main'); if (m2 && chave === k) m2.scrollTop = pos;
  const b2 = $('.board'); if (b2) b2.scrollLeft = bx;
  const s2 = $('.sheet'); if (s2) s2.scrollTop = sy;
  if (S.view === 'car' && S.tab === 'chat' && chave !== k && m2) m2.scrollTop = m2.scrollHeight;
}
/* atualização vinda de outro aparelho: não redesenha enquanto alguém digita */
function soft() {
  const a = document.activeElement;
  if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && $('#app').contains(a)) { S.dirty = true; return; }
  render();
}

function casca() {
  if (!S.loaded) return topo() + `<main><div class="wrap stack"><div class="skel"></div><div class="skel"></div><p class="muted">${S.lento ? 'Ainda não consegui ler os dados. Continuo tentando; confira a conexão.' : 'Carregando o pátio…'}</p></div></main>`;
  if (S.view === 'cliente' && cur()) return viewCliente(cur());
  if ((S.view === 'car') && !cur()) S.view = 'patio';
  const corpo = S.view === 'car' ? viewCar(cur()) : `<main><div class="wrap">${S.view === 'novo' ? viewNovo() : S.view === 'ind' ? viewInd() : S.view === 'cfg' ? viewCfg() : viewPatio()}</div></main>`;
  return topo() + faixa() + corpo + navBaixo() + folha();
}
function topo() {
  const m = S.cfg.marca, u = eu(), nav = [['patio', 'Pátio'], ['ind', 'Indicadores'], ['cfg', 'Configurações']];
  const sel = v => (S.view === v || (v === 'patio' && (S.view === 'car' || S.view === 'novo'))) ? ' aria-current="page"' : '';
  return `<header class="top">
    <div class="brand"><div class="mark">${IC.ramp}</div><div><b>${esc(m.produto)}</b><span>${esc(m.oficina)}</span></div></div>
    <nav class="nav" aria-label="Seções">${nav.map(([v, t]) => `<button data-act="ir" data-v="${v}"${sel(v)}>${t}</button>`).join('')}</nav>
    <div class="sp"></div>
    <button class="who" data-act="quem" title="Trocar de pessoa"><span class="who-n">${u ? esc(u.nome) + ' · ' + PAPEIS[u.papel] : 'Quem está usando?'}</span><span class="who-i">${u ? esc(u.nome.split(' ').map(x => x[0]).slice(0, 2).join('').toUpperCase()) : '?'}</span></button>
    ${S.loaded && S.view !== 'novo' ? '<button class="btn pri nomob" data-act="novo">+ Nova entrada</button>' : ''}
  </header>`;
}
function faixa() {
  if (Store.modo === 'supa') { const n = Store.fila.size; return n ? `<div class="banner"><b>${n} ${n === 1 ? 'lançamento aguardando' : 'lançamentos aguardando'} envio.</b> Fica guardado na tela e sobe sozinho quando a internet voltar. Não feche o aplicativo.</div>` : ''; }
  if (Store.modo === 'local') return '<div class="banner"><b>Modo local.</b> Os dados ficam só neste aparelho e os carros são exemplos.</div>';
  return '';
}
function navBaixo() {
  const sel = v => (S.view === v || (v === 'patio' && S.view === 'car')) ? ' aria-current="page"' : '';
  const car = S.carId && S.cars.get(S.carId), nomes = { resumo: 'Resumo', fotos: 'Fotos', checklist: 'Checklist', pecas: 'Peças', chat: 'Chat', orc: 'Orçamento', cliente: 'Cliente', hist: 'Histórico' };
  let volta = '';
  if (S.view !== 'car' && S.view !== 'novo') {
    if (car && !car.del) volta += `<button class="volta" data-act="abrirCur"><span class="plate"><b>${esc(car.placa)}</b></span><span class="grow">Continuar em ${nomes[S.tab] || 'Resumo'}</span><span>→</span></button>`;
    if (S.novo && (S.novo.placa || S.novo.modelo || S.novo.nome || S.novo.relato)) volta += `<button class="volta" data-act="novo"><span class="chip dark">Entrada em andamento</span><span class="grow">${esc(S.novo.placa || S.novo.modelo || S.novo.nome || '')}</span><span>→</span></button>`;
  }
  return volta + `<nav class="bnav" aria-label="Seções">
    <button data-act="ir" data-v="patio"${sel('patio')}>${IC.patio}<span>Pátio</span></button>
    <button data-act="novo" class="mais"${S.view === 'novo' ? ' aria-current="page"' : ''} aria-label="Nova entrada"><i>${IC.plus}</i><span>Entrada</span></button>
    <button data-act="ir" data-v="ind"${sel('ind')}>${IC.ind}<span>Indicadores</span></button>
    <button data-act="ir" data-v="cfg"${sel('cfg')}>${IC.cfg}<span>Ajustes</span></button></nav>`;
}

/* ---------- pátio ---------- */
function filtra(cars) {
  const q = S.f.q.trim().toLowerCase(), cfg = S.cfg;
  return cars.filter(c => {
    if (q && !`${c.placa} ${c.veiculo.modelo} ${c.cliente.nome} ${c.num} ${c.relato}`.toLowerCase().includes(q)) return false;
    if (S.f.tec && !(c.tecnicos || []).includes(S.f.tec) && c.consultor !== S.f.tec) return false;
    const k = S.f.quick; if (!k) return true;
    if (k === 'atraso') return atrasado(c, cfg, S.agora);
    if (k === 'parado') return idade(c, cfg, S.agora).nivel === 2;
    if (k === 'espera') return stDe(cfg, c.status).fase === 'espera';
    if (k === 'pronto') return stDe(cfg, c.status).fase === 'pronto';
    if (k === 'loja') return c.aguarda;
    return true;
  });
}
function viewPatio() {
  const cfg = S.cfg, todos = [...S.cars.values()].filter(c => !c.del);
  const ativos = todos.filter(c => stDe(cfg, c.status).fase !== 'fim');
  const n = f => ativos.filter(f).length;
  const tiles = [
    ['', 'No pátio', ativos.length, ''],
    ['atraso', 'Atrasados', n(c => atrasado(c, cfg, S.agora)), 'ru'],
    ['parado', 'Parados demais', n(c => idade(c, cfg, S.agora).nivel === 2), 'at'],
    ['espera', 'Em espera', n(c => stDe(cfg, c.status).fase === 'espera'), ''],
    ['pronto', 'Prontos', n(c => stDe(cfg, c.status).fase === 'pronto'), 'ok'],
    ['loja', 'Cliente na loja', n(c => c.aguarda), ''],
  ];
  const lista = filtra(todos);
  const pessoas = cfg.equipe.filter(u => u.ativo && u.papel !== 'gestor');
  const limiteFim = +S.agora - (cfg.regras.fimVisivelH || 24) * H;
  const mob = window.matchMedia && matchMedia('(max-width:760px)').matches, fst = mob ? S.f.st : '';
  const chipsSt = `<div class="stchips"><button data-act="fst" data-s="" aria-pressed="${!S.f.st}">Todos <b class="num">${lista.filter(c => stDe(cfg, c.status).fase !== 'fim').length}</b></button>${cfg.status.filter(st => st.fase !== 'fim').map(st => `<button data-act="fst" data-s="${st.id}" aria-pressed="${S.f.st === st.id}"><i class="dot" style="background:${esc(st.cor)}"></i>${esc(st.nome)} <b class="num">${lista.filter(c => c.status === st.id).length}</b></button>`).join('')}</div>`;
  const cols = cfg.status.map(st => {
    if (fst && st.id !== fst) return '';
    let cs = lista.filter(c => c.status === st.id);
    if (st.fase === 'fim') { if (!S.f.fim) cs = cs.filter(c => +new Date(c.desde) > limiteFim); if (!cs.length && !S.f.fim) return ''; }
    cs.sort((a, b) => (b.aguarda - a.aguarda) || (+new Date(a.desde) - +new Date(b.desde)));
    return `<section class="col${cs.length ? '' : ' vazia'}" data-col="${st.id}" aria-label="${esc(st.nome)}">
      <div class="col-h"><i class="dot" style="background:${esc(st.cor)}"></i><h3>${esc(st.nome)}</h3><span class="n num">${cs.length}</span></div>
      ${cs.map(c => cartao(c, st)).join('')}</section>`;
  }).join('');
  return `<div class="sumbar">${tiles.map(([k, t, v, cls]) => `<button class="sum ${v ? cls : ''}" data-act="quick" data-k="${k}" aria-pressed="${S.f.quick === k}"><b class="num">${v}</b><span>${t}</span></button>`).join('')}</div>
    <div class="tools">
      <input class="in" id="busca" type="search" placeholder="Buscar placa, cliente, modelo ou número" value="${esc(S.f.q)}" data-in="busca" aria-label="Buscar">
      <select class="in" style="flex:0 1 200px" data-ch="ftec" aria-label="Filtrar por pessoa"><option value="">Toda a equipe</option>${pessoas.map(u => `<option value="${u.id}"${S.f.tec === u.id ? ' selected' : ''}>${esc(u.nome)}</option>`).join('')}</select>
      <button class="btn" data-act="ffim" aria-pressed="${S.f.fim}">${S.f.fim ? 'Ocultar encerrados' : 'Ver encerrados'}</button>
    </div>
    ${chipsSt}${lista.length ? `<div class="board">${cols}</div>` : `<div class="panel empty"><b>Nenhum carro ${todos.length ? 'com esse filtro' : 'no pátio'}.</b><br>${todos.length ? 'Limpe a busca ou o filtro.' : 'Toque em Nova entrada para receber o primeiro veículo.'}</div>`}`;
}
function cartao(c, st) {
  const cfg = S.cfg, id = idade(c, cfg, S.agora), late = atrasado(c, cfg, S.agora), chips = [];
  const tipo = cfg.tipos.find(t => t.id === c.tipo);
  if (c.aguarda) chips.push('<span class="chip dark">Cliente na loja</span>');
  if (tipo && tipo.origem) chips.push('<span class="chip ru">Retrabalho</span>');
  if (c.exemplo) chips.push('<span class="chip">Exemplo</span>');
  chips.push(`<span class="chip">${esc((c.tecnicos || []).map(t => nomeDe(t).split(' ')[0]).join(' + ') || 'Sem técnico')}</span>`);
  if (c.previsao && st.fase !== 'fim') chips.push(`<span class="chip ${late ? 'ru' : ''}">${late ? 'Atrasado ' : 'Entrega '}${fmtD(c.previsao)}</span>`);
  const ach = achados(c, cfg), ru = ach.filter(a => a.v === 'ru').length;
  if (ru) chips.push(`<span class="chip ru">${ru} ruim</span>`); else if (ach.length) chips.push(`<span class="chip at">${ach.length} atenção</span>`);
  if ((c.chat || []).length) chips.push(`<span class="chip">${c.chat.length} msg</span>`);
  const insp = cfg.checklists.find(t => t.ativo && t.momento !== 'saida'), p = insp ? progresso(c, insp, cfg) : null;
  return `<button class="card" style="--st:${esc(st.cor)}" data-act="abrir" data-id="${c.id}" draggable="true">
    ${fotoPrincipal(c) ? `<img class="card-ft" src="${srcDe(fotoPrincipal(c))}" alt="" loading="lazy">` : ''}
    <div class="card-top"><span class="plate"><b>${esc(c.placa)}</b></span><span class="grow"></span><span class="age n${id.nivel} num" title="Tempo útil neste status">${durTxt(id.h)}</span></div>
    <div class="mod">${esc(c.veiculo.modelo)} <span class="muted" style="font-weight:400">${esc(c.cliente.nome.split(" (")[0])}</span></div>
    <div class="relato">${esc(c.relato)}</div>
    ${p && st.fase !== 'fim' ? `<div class="bar" title="Inspeção: ${p.feitos} de ${p.total}"><i style="width:${p.total ? Math.round(p.feitos / p.total * 100) : 0}%"></i></div>` : ''}
    <div class="meta">${chips.join('')}</div></button>`;
}

/* ---------- mudança de status ---------- */
function aplicaStatus(car, stId, motivo, forcado) {
  const agora = new Date().toISOString(), st = stDe(S.cfg, stId), de = stDe(S.cfg, car.status);
  car.hist = car.hist || []; const ult = car.hist[car.hist.length - 1]; if (ult && !ult.ate) ult.ate = agora;
  car.hist.push({ s: stId, de: agora, por: S.me, motivo: motivo || '' });
  car.status = stId; car.desde = agora; car.motivo = motivo || '';
  salva(car, `Status: ${de.nome} → ${st.nome}${motivo ? ' (' + motivo + ')' : ''}${forcado ? ' [liberado com pendência]' : ''}`);
}
function tentaStatus(car, stId) {
  if (car.status === stId) { S.sheet = null; return render(); }
  const st = stDe(S.cfg, stId), blq = bloqueios(car, S.cfg, stId);
  if (blq.length || st.motivo) { S.d.motivo = ''; S.sheet = { t: 'mover', id: car.id, st: stId, blq }; return render(); }
  aplicaStatus(car, stId); S.sheet = null; toast('Movido para ' + st.nome); render();
}

/* ---------- folhas (diálogos) ---------- */
function folha() {
  const sh = S.sheet; if (!sh) return '';
  let h = '';
  const fechar = '<button class="ico" data-act="fecha" aria-label="Fechar">' + IC.x + '</button>';
  if (sh.t === 'conta') {
    const u = eu();
    h = `<h2>Sua conta${fechar}</h2><div class="panel"><b>${esc(u ? u.nome : '')}</b><br><span class="muted small">${esc(u ? PAPEIS[u.papel] : '')} · ${esc(sh.email || '')}</span></div><p class="muted small">Cada ação fica registrada com o seu nome.</p><button class="btn big" data-act="sair">Sair desta conta</button>`;
  } else if (sh.t === 'quem') {
    h = `<h2>Quem está usando?${S.me ? fechar : ''}</h2><p class="muted small">Cada ação fica registrada com o seu nome.</p>` +
      Object.keys(PAPEIS).map(p => { const us = S.cfg.equipe.filter(u => u.ativo && u.papel === p); return us.length ? `<h3>${PAPEIS[p]}</h3>` + us.map(u => `<button class="opt" data-act="souEu" data-id="${u.id}" aria-current="${S.me === u.id}">${esc(u.nome)}</button>`).join('') : ''; }).join('');
  } else if (sh.t === 'status') {
    const car = S.cars.get(sh.id);
    h = `<h2>Mover ${esc(car.placa)}${fechar}</h2>` + S.cfg.status.map(st => `<button class="opt" data-act="vaiSt" data-st="${st.id}" aria-current="${car.status === st.id}"><i class="dot" style="background:${esc(st.cor)}"></i><span class="grow">${esc(st.nome)}</span><span class="chip">${FASES[st.fase]}</span></button>`).join('');
  } else if (sh.t === 'mover') {
    const st = stDe(S.cfg, sh.st), blq = sh.blq || [];
    h = `<h2>${esc(st.nome)}${fechar}</h2>` +
      (blq.length ? `<div class="blk"><b>Antes de mover, resolva:</b><ul style="margin:6px 0 0;padding-left:18px">${blq.map(b => `<li>${esc(b)}</li>`).join('')}</ul></div>` : '') +
      ((st.motivo || blq.length) ? `<label class="f">${blq.length ? 'Motivo para liberar mesmo assim' : 'Motivo'}<textarea class="in" id="mot" data-in="d" data-k="motivo" placeholder="Escreva o motivo">${esc(S.d.motivo || '')}</textarea></label>` : '') +
      (blq.length
        ? (podeLiberar() ? '<button class="btn bad big" data-act="confMover" data-f="1">Liberar com pendência</button>' : '<p class="muted small">Só gestor ou chefe de oficina libera com pendência.</p>')
        : '<button class="btn pri big" data-act="confMover">Confirmar</button>');
  } else if (sh.t === 'previsao') {
    h = `<h2>Previsão de entrega${fechar}</h2><label class="f">Data e hora combinadas com o cliente<input class="in" type="datetime-local" id="prev" data-in="d" data-k="prev" value="${esc(S.d.prev || '')}"></label><button class="btn pri big" data-act="salvaPrev">Salvar previsão</button>`;
  } else if (sh.t === 'tecs') {
    const car = S.cars.get(sh.id);
    h = `<h2>Técnicos responsáveis${fechar}</h2><p class="muted small">Marque um ou dois. Em dupla, os dois respondem pelo checklist.</p>` +
      S.cfg.equipe.filter(u => u.ativo && u.papel === 'tecnico').map(u => `<button class="opt" data-act="togTec" data-id="${u.id}" aria-current="${(car.tecnicos || []).includes(u.id)}">${esc(u.nome)}</button>`).join('') +
      '<button class="btn pri big" data-act="fecha">Pronto</button>';
  } else if (sh.t === 'obs') {
    h = folhaObs(sh);
  } else if (sh.t === 'avaria') {
    h = `<h2>Marcar avaria${fechar}</h2><div class="row">${AVARIAS.map(a => `<button class="btn sm" data-act="avTipo" data-v="${a}" aria-pressed="${S.d.avTipo === a}" style="${S.d.avTipo === a ? 'background:var(--ink);color:var(--bg)' : ''}">${a}</button>`).join('')}</div>
      <label class="f">Detalhe<input class="in" id="avn" data-in="d" data-k="avNota" value="${esc(S.d.avNota || '')}" placeholder="Ex.: porta traseira direita, 10 cm"></label>
      <button class="btn pri big" data-act="salvaAv">Marcar no desenho</button>`;
  } else if (sh.t === 'pend') {
    h = `<h2>Falta pouco${fechar}</h2><p class="muted small">Para concluir, resolva estes itens:</p>` +
      sh.lista.slice(0, 12).map(p => `<button class="opt" data-act="vaiItem" data-i="${p.i.id}"><span class="grow">${esc(p.i.n)}</span><span class="chip ru">${p.t}</span></button>`).join('') +
      (sh.lista.length > 12 ? `<p class="muted small">E mais ${sh.lista.length - 12}.</p>` : '');
  } else if (sh.t === 'texto') {
    h = `<h2>Copie o texto${fechar}</h2><textarea class="in" style="min-height:220px" readonly>${esc(sh.txt)}</textarea>`;
  } else if (sh.t === 'zoom') {
    h = `<h2>Foto${fechar}</h2><img src="${esc(sh.src)}" alt="" style="border-radius:10px">`;
  } else if (sh.t === 'excluir') {
    h = `<h2>Excluir atendimento${fechar}</h2><p>O registro sai do pátio e fica guardado no histórico de exclusões.</p><label class="f">Motivo<textarea class="in" id="mot" data-in="d" data-k="motivo">${esc(S.d.motivo || '')}</textarea></label><button class="btn bad big" data-act="confExcluir">Excluir</button>`;
  }
  return `<div class="veil" data-act="veu"><div class="sheet" role="dialog" aria-modal="true">${h}</div></div>`;
}
