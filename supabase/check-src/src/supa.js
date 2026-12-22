/* ===== Check Dias na Central: dados no Supabase (tabelas chk_), login da Central, mídia, placa e voz =====
   Só entra em ação quando a página define window.CHK_SUPA (versão hospedada). No piloto do Claude nada disto roda. */
(function () {
  const C = window.CHK_SUPA; if (!C || !window.supabase) return;
  const supa = window.supabase.createClient(C.url, C.key);
  const BUCKET = 'check-midia';
  const PIX = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
  const urls = new Map(), pedir = new Set(); let tUrl = null;
  const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); }));
  const ehUuid = s => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(s || ''));
  const FIM = ['entregue', 'cancel'];

  /* ---------- junta o que dois aparelhos fizeram no mesmo carro, para ninguém perder lançamento ---------- */
  function uniao(a, b, chave) {
    const m = new Map(); [...(b || []), ...(a || [])].forEach(x => { if (x) m.set(chave(x), x); });
    return [...m.values()].sort((x, y) => String(x.em || '').localeCompare(String(y.em || '')));
  }
  function mescla(l, r) {
    const o = Object.assign({}, r, l);
    o.chat = uniao(l.chat, r.chat, x => x.id || (x.em + '|' + x.por));
    o.log = uniao(l.log, r.log, x => x.em + '|' + x.t).slice(-400);
    o.extras = uniao(l.extras, r.extras, x => x.a || x.id || x.em);
    o.avarias = uniao(l.avarias, r.avarias, x => x.id || JSON.stringify(x));
    o.hist = uniao(l.hist, r.hist, x => (x.de || '') + '|' + x.s).sort((x, y) => String(x.de || '').localeCompare(String(y.de || '')));
    o.fotos = Object.assign({}, r.fotos, l.fotos);
    o.ops = Object.assign({}, r.ops, l.ops);
    o.cl = {};
    new Set([...Object.keys(r.cl || {}), ...Object.keys(l.cl || {})]).forEach(k => {
      const a = (l.cl || {})[k] || {}, b = (r.cl || {})[k] || {}, resp = Object.assign({}, b.r);
      Object.entries(a.r || {}).forEach(([i, v]) => { const w = resp[i]; if (!w || String(v.em || '') >= String(w.em || '')) resp[i] = v; });
      o.cl[k] = Object.assign({}, b, a, { r: resp });
    });
    return o;
  }

  const paraLinha = car => ({
    id: car.id, oficina_id: Store.of, num: car.num, placa: car.placa, status: car.status, tipo: car.tipo || null,
    cliente: car.cliente || {}, veiculo: car.veiculo || {}, relato: car.relato || null, previsao: car.previsao || null,
    tecnicos: (car.tecnicos || []).filter(ehUuid), dados: car, orcamento_ref: car.orc ? car.orc.num : null, teste: car.teste !== false,
    encerrado_em: FIM.includes(car.status) ? (car.desde || new Date().toISOString()) : null,
    criado_por: ehUuid(car.criadoPor) ? car.criadoPor : null, atualizado_em: new Date().toISOString(),
  });
  const deLinha = r => { const car = clone(r.dados || {}); car.id = r.id; return car; };
  const msgErro = e => {
    const m = String((e && (e.message || e.error_description)) || e || '');
    if (/Failed to fetch|NetworkError|network/i.test(m)) return 'Sem conexão. O lançamento fica na tela; tente de novo quando a internet voltar.';
    if (/row-level security|permission denied|42501/i.test(m)) return 'Sua conta não tem permissão para isso.';
    return 'Não foi possível gravar agora. Tente de novo.';
  };

  Object.assign(Store, {
    modo: 'supa', supa, tela: 'carrega', of: null, user: null, vers: new Map(), eqBase: new Map(), placaIA: true, novoId: uuid, erroTela: '', falhas: new Map(),

    init() {
      this.modo = 'supa'; if (C.cor) { S.cfg.marca.cor = C.cor; aplicaMarca(); } render();
      supa.auth.onAuthStateChange(ev => { if (ev === 'SIGNED_OUT') { this.tela = 'login'; S.loaded = false; S.cars = new Map(); render(); } });
      document.addEventListener('visibilitychange', () => { if (!document.hidden && this.of && !this.tela) this.buscaCarros().then(soft).catch(() => {}); });
      window.addEventListener('online', () => { if (this.of && !this.tela) { for (const id of this.fila.keys()) this.roda(id); this.buscaCarros().then(soft).catch(() => {}); } });
      this.entra();
    },

    async entra() {
      try {
        this.tela = 'carrega'; render();
        const { data: { session } } = await supa.auth.getSession();
        if (!session) { this.tela = 'login'; return render(); }
        this.user = session.user;
        const { data: ms, error } = await supa.from('chk_membros').select('id,oficina_id').eq('user_id', session.user.id).eq('ativo', true).limit(1);
        if (error) throw error;
        if (!ms || !ms.length) { this.tela = 'semacesso'; return render(); }
        this.of = ms[0].oficina_id; S.me = ms[0].id;
        await Promise.all([this.buscaCfg(), this.buscaCarros()]);
        this.tela = null; S.loaded = true; S.cfgOk = true; aplicaMarca(); render();
        this.vivo();
      } catch (e) { this.tela = 'erro'; this.erroTela = /Failed to fetch|NetworkError/i.test(String(e && e.message)) ? 'Sem conexão com a internet.' : 'Não foi possível abrir o Check Dias agora.'; render(); }
    },

    async buscaCfg() {
      const [o, m] = await Promise.all([
        supa.from('chk_oficinas').select('nome,marca,config').eq('id', this.of).single(),
        supa.from('chk_membros').select('id,nome,papel,ativo,user_id').eq('oficina_id', this.of).order('nome'),
      ]);
      if (o.error) throw o.error; if (m.error) throw m.error;
      const base = (o.data.config && Object.keys(o.data.config).length) ? clone(o.data.config) : cfgPadrao();
      base.marca = Object.assign({}, cfgPadrao().marca, o.data.marca || {}, { oficina: o.data.nome });
      base.equipe = (m.data || []).map(u => ({ id: u.id, nome: u.nome, papel: u.papel, ativo: u.ativo, login: !!u.user_id }));
      base.semEx = true;
      S.cfg = normalizaCfg(base);
      this.eqBase = new Map(S.cfg.equipe.map(u => [u.id, JSON.stringify([u.nome, u.papel, u.ativo])]));
    },

    /* carros em aberto e os encerrados dos últimos 120 dias, em páginas, para não bater no corte de 1000 linhas */
    async buscaCarros() {
      const corte = new Date(Date.now() - 120 * 864e5).toISOString(), m = new Map();
      for (let de = 0; ; de += 500) {
        const { data, error } = await supa.from('chk_veiculos').select('id,dados,atualizado_em').eq('oficina_id', this.of)
          .or('encerrado_em.is.null,encerrado_em.gte.' + corte).order('criado_em', { ascending: false }).range(de, de + 499);
        if (error) throw error;
        (data || []).forEach(r => { m.set(r.id, deLinha(r)); this.vers.set(r.id, r.atualizado_em); });
        if (!data || data.length < 500) break;
      }
      for (const [id, op] of this.fila) { if (op === 'del') m.delete(id); else if (S.cars.has(id)) m.set(id, S.cars.get(id)); }
      S.cars = m;
    },

    vivo() {
      if (this.canal) return;
      this.canal = supa.channel('chk-' + this.of)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'chk_veiculos', filter: 'oficina_id=eq.' + this.of }, p => {
          if (p.eventType === 'DELETE') { const id = p.old && p.old.id; if (id && !this.fila.has(id)) { S.cars.delete(id); this.vers.delete(id); soft(); } return; }
          const r = p.new; if (!r || !r.id || this.fila.has(r.id) || this.ocupado.has(r.id)) return;
          if (this.vers.get(r.id) === r.atualizado_em) return;
          S.cars.set(r.id, deLinha(r)); this.vers.set(r.id, r.atualizado_em); soft();
        }).subscribe();
    },

    saveCar(car) { if (car.teste === undefined) car.teste = S.cfg.modoTeste !== false; S.cars.set(car.id, car); this.fila.set(car.id, 'set'); this.roda(car.id); },
    delCar(id) { S.cars.delete(id); this.fila.set(id, 'del'); this.roda(id); },

    async roda(id) {
      if (this.ocupado.has(id)) return; this.ocupado.add(id);
      try {
        while (this.fila.has(id)) {
          const op = this.fila.get(id);
          if (op === 'del') { const { error } = await supa.from('chk_veiculos').delete().eq('id', id); if (error) throw error; this.fila.delete(id); this.vers.delete(id); continue; }
          this.fila.delete(id);
          let c = S.cars.get(id); if (!c) continue;
          for (let t = 0; t < 5; t++) {
            const v = this.vers.get(id), linha = paraLinha(c);
            if (!v) {
              const { data, error } = await supa.from('chk_veiculos').insert(linha).select('atualizado_em').single();
              if (!error) { this.vers.set(id, data.atualizado_em); break; }
              if (error.code === '23505' && /num/.test(error.message || '')) { /* outro aparelho usou o mesmo número: pega o próximo */
                const [pre, seq] = String(c.num).split('-'); c.num = pre + '-' + String((parseInt(seq, 10) || 0) + 1).padStart(3, '0'); if (c.orc) c.orc.num = c.num; continue;
              }
              if (error.code === '23505') { /* o carro já tinha sido gravado e a resposta se perdeu: segue pela atualização */
                const ja = await supa.from('chk_veiculos').select('atualizado_em').eq('id', id).maybeSingle();
                if (ja.data) { this.vers.set(id, ja.data.atualizado_em); continue; }
              }
              throw error;
            }
            const { data, error } = await supa.from('chk_veiculos').update(linha).eq('id', id).eq('atualizado_em', v).select('atualizado_em');
            if (error) throw error;
            if (data && data.length) { this.vers.set(id, data[0].atualizado_em); break; }
            /* alguém gravou antes: junta os dois lados e tenta de novo */
            const rem = await supa.from('chk_veiculos').select('dados,atualizado_em').eq('id', id).maybeSingle();
            if (rem.error) throw rem.error;
            if (!rem.data) { this.vers.delete(id); continue; }
            c = mescla(S.cars.get(id) || c, deLinha({ id, dados: rem.data.dados })); c.id = id;
            S.cars.set(id, c); this.vers.set(id, rem.data.atualizado_em);
          }
          soft();
        }
        this.falhas.delete(id);
      } catch (e) {
        if (!this.fila.has(id) && S.cars.has(id)) this.fila.set(id, 'set');
        const n = (this.falhas.get(id) || 0) + 1; this.falhas.set(id, n);
        if (n === 1) toast(msgErro(e));
        const semPermissao = /row-level security|permission denied|42501/i.test(String(e && e.message));
        if (!semPermissao && n < 40) setTimeout(() => { if (this.fila.has(id)) this.roda(id); }, Math.min(60000, 4000 * n));
        soft();
      }
      finally { this.ocupado.delete(id); }
    },

    saveCfg() { this.cfgDirty = true; clearTimeout(this.tCfg); this.tCfg = setTimeout(() => this.flushCfg(), 700); },
    async flushCfg() {
      if (this.cfgBusy) return; this.cfgBusy = true;
      try {
        while (this.cfgDirty) {
          this.cfgDirty = false;
          const cfg = clone(S.cfg), equipe = cfg.equipe || [], marca = cfg.marca || {};
          delete cfg.equipe; delete cfg.marca; delete cfg.semEx;
          const o = await supa.from('chk_oficinas').update({ nome: marca.oficina || 'Oficina', marca, config: cfg, atualizado_em: new Date().toISOString() }).eq('id', this.of).select('id');
          if (o.error) throw o.error; if (!o.data || !o.data.length) throw new Error('permission denied');
          const muda = equipe.filter(u => ehUuid(u.id) && this.eqBase.get(u.id) !== JSON.stringify([u.nome, u.papel, u.ativo]));
          for (const u of muda) {
            const existe = this.eqBase.has(u.id), dados = { nome: u.nome || 'Sem nome', papel: u.papel, ativo: u.ativo !== false };
            const r = existe ? await supa.from('chk_membros').update(dados).eq('id', u.id) : await supa.from('chk_membros').insert(Object.assign({ id: u.id, oficina_id: this.of }, dados));
            if (r.error) throw r.error;
            this.eqBase.set(u.id, JSON.stringify([u.nome, u.papel, u.ativo]));
          }
          /* quem saiu da lista fica inativo: o histórico continua apontando para a pessoa */
          for (const id of [...this.eqBase.keys()]) if (!equipe.some(u => u.id === id)) { const r = await supa.from('chk_membros').update({ ativo: false }).eq('id', id); if (r.error) throw r.error; this.eqBase.delete(id); }
        }
      } catch (e) { toast(/permission|security/i.test(String(e && e.message)) ? 'Só o gestor altera as configurações.' : msgErro(e)); }
      finally { this.cfgBusy = false; }
    },

    /* ---------- mídia: arquivo privado, endereço temporário para mostrar ---------- */
    async sobe(file) {
      const vid = file.type.startsWith('video/');
      const blob = vid ? file : await comprime(file, 1600, 0.74);
      const ext = vid ? ((file.name || '').split('.').pop() || 'mp4').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5) || 'mp4' : 'jpg';
      const pasta = S.carId || (S.novo && S.novo.id) || 'avulso', path = this.of + '/' + pasta + '/' + uuid() + '.' + ext;
      let ult = null;
      for (let t = 0; t < 3; t++) {
        const { error } = await supa.storage.from(BUCKET).upload(path, blob, { contentType: blob.type || (vid ? 'video/mp4' : 'image/jpeg'), upsert: false });
        if (!error || /exists|duplicate/i.test(error.message || '')) { urls.set(path, URL.createObjectURL(blob)); return { a: path, t: vid ? 'v' : 'i', em: new Date().toISOString(), por: S.me }; }
        ult = error; await new Promise(r => setTimeout(r, 900 * (t + 1)));
      }
      throw new Error(/size|large|413/i.test(String(ult && ult.message)) ? 'Arquivo grande demais. O limite é 100 MB por vídeo.' : 'Não foi possível enviar agora. Confira a internet e tente de novo.');
    },
    url(p) {
      const u = urls.get(p); if (u) return u;
      pedir.add(p); clearTimeout(tUrl); tUrl = setTimeout(() => this.assina(), 50);
      return PIX + '#' + encodeURIComponent(p);
    },
    async assina() {
      const ps = [...pedir]; pedir.clear(); if (!ps.length) return;
      let data = null; try { data = (await supa.storage.from(BUCKET).createSignedUrls(ps, 43200)).data; } catch (e) {}
      const mapa = new Map((data || []).filter(d => d && d.signedUrl).map(d => [d.path, d.signedUrl]));
      ps.forEach(p => {
        const u = mapa.get(p) || PIX; urls.set(p, u);
        const marca = '#' + encodeURIComponent(p);
        document.querySelectorAll('img,video').forEach(el => { if ((el.getAttribute('src') || '').endsWith(marca)) { el.setAttribute('src', u); if (el.dataset.src) el.dataset.src = u; } });
      });
    },
  });

  /* ---------- telas de entrada ---------- */
  const marcaHtml = () => `<header class="top"><div class="brand"><div class="mark">${IC.ramp}</div><div><b>Check Dias</b><span>Pátio e checklist</span></div></div></header>`;
  function telaHtml() {
    const t = Store.tela; let c = '';
    if (t === 'carrega') c = '<div class="skel"></div><div class="skel"></div>';
    else if (t === 'login') c = `<div class="panel stack" style="max-width:420px;margin:8vh auto 0">
        <h1>Entrar</h1><p class="muted small" style="margin:0">Use o mesmo e-mail e a mesma senha da Central Dias.</p>
        <label class="f">E-mail<input class="in" id="lg-email" type="email" autocomplete="username" inputmode="email" autocapitalize="none"></label>
        <label class="f">Senha<input class="in" id="lg-senha" type="password" autocomplete="current-password"></label>
        <p class="small" id="lg-msg" style="margin:0;color:var(--bad);font-weight:600" role="alert"></p>
        <button class="btn pri big" data-act="entrar">Entrar</button></div>`;
    else if (t === 'semacesso') c = `<div class="panel stack" style="max-width:480px;margin:8vh auto 0"><h1>Acesso ainda não liberado</h1>
        <p style="margin:0">A conta <b>${esc((Store.user && Store.user.email) || '')}</b> entrou, mas ainda não está na equipe do Check Dias. Peça a liberação ao gestor.</p>
        <button class="btn big" data-act="sair">Sair e entrar com outra conta</button></div>`;
    else c = `<div class="panel stack" style="max-width:480px;margin:8vh auto 0"><h1>Não abriu</h1><p style="margin:0">${esc(Store.erroTela)}</p><button class="btn pri big" data-act="tentar">Tentar de novo</button></div>`;
    return marcaHtml() + '<main><div class="wrap stack">' + c + '</div></main>';
  }
  const renderBase = render;
  render = function () { if (Store.tela) { $('#app').innerHTML = telaHtml(); $('#app').dataset.k = 'tela-' + Store.tela; return; } renderBase(); };

  ACT.entrar = async function (d, el) {
    const email = ($('#lg-email').value || '').trim(), senha = $('#lg-senha').value || '', msg = $('#lg-msg');
    if (!email || !senha) { msg.textContent = 'Preencha e-mail e senha.'; return; }
    el.disabled = true; el.textContent = 'Entrando…';
    const { error } = await supa.auth.signInWithPassword({ email, password: senha });
    if (error) { el.disabled = false; el.textContent = 'Entrar'; msg.textContent = /Invalid login/i.test(error.message) ? 'E-mail ou senha incorretos.' : 'Não foi possível entrar agora. Tente de novo.'; return; }
    Store.entra();
  };
  ACT.sair = async function () { S.sheet = null; try { await supa.auth.signOut(); } catch (e) {} Store.tela = 'login'; render(); };
  ACT.tentar = function () { Store.entra(); };
  ACT.quem = function () { S.sheet = { t: 'conta', email: (Store.user && Store.user.email) || '' }; render(); };
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && Store.tela === 'login' && e.target && e.target.id === 'lg-senha') { const b = document.querySelector('[data-act="entrar"]'); if (b) b.click(); } });

  /* ---------- placa: a IA lê a foto e a ficha vem da consulta que a Central já tem ---------- */
  const titulo = s => String(s || '').toLowerCase().replace(/(^|[\s/-])([a-zà-ú])/g, (m, a, b) => a + b.toUpperCase()).trim();
  /* "VW T CROSS TSI TSI" vira "VW T Cross TSI": tira repetição e mantém siglas em maiúsculas */
  function nomeVeiculo(t) {
    const out = [];
    String(t || '').replace(/[\/]/g, ' ').split(/\s+/).filter(Boolean).forEach(w => { if (!out.length || out[out.length - 1].toUpperCase() !== w.toUpperCase()) out.push(w); });
    return out.map(w => (w.length <= 3 || /\d/.test(w)) ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1).toLowerCase()).join(' ').slice(0, 60);
  }
  function aplicaFicha(n, f) {
    if (!f || f.error) return false;
    const fi = f.ficha || {};
    if (f.veiculo && !n.modelo) n.modelo = nomeVeiculo(f.veiculo);
    if (!n.ano && (f.anoModelo || f.ano)) n.ano = String(f.anoModelo || f.ano).slice(0, 4);
    if (!n.cor && f.cor) n.cor = titulo(f.cor).slice(0, 30);
    const cb = String(fi.combustivel || f.combustivel || '').toLowerCase();
    if (/diesel/.test(cb)) n.comb = 'diesel'; else if (/el[eé]tric/.test(cb) && !/h[ií]brid/.test(cb)) n.comb = 'eletrico'; else if (/h[ií]brid/.test(cb)) n.comb = 'hibrido'; else if (/flex|[aá]lcool.*gasolina|gasolina.*[aá]lcool/.test(cb)) n.comb = 'flex'; else if (/gasolina/.test(cb)) n.comb = 'gasolina';
    const cx = String(fi.cambio || '').toLowerCase();
    if (/autom|cvt/.test(cx)) n.cambio = 'automatico'; else if (/manual|mec[aâ]n/.test(cx)) n.cambio = 'manual';
    if (fi.chassi) n.chassi = fi.chassi;
    return !!f.veiculo;
  }
  function pintaNovo() {
    const n = S.novo; if (S.view !== 'novo' || !n || !$('#n-placa')) return;
    for (const k of ['placa', 'modelo', 'ano', 'cor']) { const i = $('#n-' + k); if (i && i !== document.activeElement && i.value !== String(n[k] || '')) i.value = n[k] || ''; }
    document.querySelectorAll('[data-act="novoSet"]').forEach(b => { if (b.dataset.k === 'comb' || b.dataset.k === 'cambio') b.setAttribute('aria-pressed', String(String(n[b.dataset.k]) === b.dataset.v)); });
    const l = $('#n-lida'); if (l) l.textContent = n.lida || '';
  }
  let ultPlaca = '';
  async function buscaFicha(p) {
    if (p === ultPlaca) return; ultPlaca = p;
    try {
      const { data: { session } } = await supa.auth.getSession(); if (!session) return;
      const r = await fetch(C.url + '/functions/v1/consulta-placa?placa=' + p, { headers: { Authorization: 'Bearer ' + session.access_token, apikey: C.key } });
      const f = await r.json().catch(() => null), n = S.novo;
      if (!n || n.placa !== p) return;
      if (r.ok && aplicaFicha(n, f)) { n.lida = 'Dados do veículo preenchidos pela placa. Confira antes de salvar.'; guardaNovo(); pintaNovo(); }
    } catch (e) { ultPlaca = ''; }
  }
  const placaBase = CH.placa;
  CH.placa = function (el) {
    placaBase(el);
    const n = S.novo; if (n && placaOk(n.placa || '') && !(n.modelo || '').trim()) buscaFicha(n.placa);
  };
  Store.leituraPlaca = async function (file, n) {
    const img = await lerData(await comprime(file, 1400, 0.82));
    const { data, error } = await supa.functions.invoke('chk-ia', { body: { acao: 'placa', imagem: img } });
    if (error) throw error;
    if (data && data.placa) { n.placa = data.placa; ultPlaca = data.placa; return aplicaFicha(n, data.ficha) ? 'Placa lida e dados do veículo preenchidos. Confira antes de salvar.' : 'Placa lida pela foto. Confira e complete os dados.'; }
    return 'Não consegui ler a placa nesta foto. Digite a placa ou refaça a foto mais de perto.';
  };

  /* ---------- voz: grava, mostra o que está acontecendo e devolve o texto para a pessoa conferir ---------- */
  if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder) {
    let rec = null, partes = [], fluxo = null, limite = null, relogio = null, t0 = 0, aoFinal = () => {}, aoEstado = () => {};
    const pilula = (txt, cls) => {
      let p = document.getElementById('vozpill');
      if (!txt) { if (p) p.remove(); return; }
      if (!p) { p = document.createElement('div'); p.id = 'vozpill'; p.setAttribute('role', 'status'); document.body.appendChild(p); }
      p.className = cls || ''; p.textContent = txt;
    };
    const botoes = st => document.querySelectorAll('.mic[aria-pressed="true"]').forEach(b => { if (st) b.dataset.st = st; else delete b.dataset.st; });
    const fim = () => { if (fluxo) fluxo.getTracks().forEach(t => t.stop()); fluxo = null; rec = null; clearTimeout(limite); clearInterval(relogio); };
    const pronto = () => { pilula(''); botoes(null); aoEstado({ state: 'idle' }); };
    Store.dict = {
      onFinal(f) { aoFinal = f; }, onState(f) { aoEstado = f; },
      async start() {
        try { fluxo = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } }); }
        catch (e) { const er = new Error('mic'); er.code = 'not_granted'; throw er; }
        partes = []; try { rec = new MediaRecorder(fluxo, { audioBitsPerSecond: 32000 }); } catch (e) { rec = new MediaRecorder(fluxo); }
        const alvo = S.micFor, pecas = alvo === 'msgTxt' && !!S.d.msgPc;
        rec.ondataavailable = e => { if (e.data && e.data.size) partes.push(e.data); };
        rec.onstop = async () => {
          const tipo = (rec && rec.mimeType) || 'audio/webm', blob = new Blob(partes, { type: tipo }); fim();
          if (blob.size < 1200) { toast('Não ouvi nada. Fale perto do celular.'); return pronto(); }
          pilula('Transcrevendo…', 'env'); botoes('env');
          try {
            const fd = new FormData(); fd.append('audio', new File([blob], /mp4|aac|m4a/.test(tipo) ? 'audio.mp4' : /ogg/.test(tipo) ? 'audio.ogg' : 'audio.webm', { type: tipo }));
            if (pecas) fd.append('modo', 'pecas');
            const { data, error } = await supa.functions.invoke('chk-ia', { body: fd });
            if (error) throw error;
            const itens = pecas && data && Array.isArray(data.itens) ? data.itens.filter(i => i && i.nome) : [];
            if (itens.length) {
              const ta = document.getElementById(alvo);
              if (ta) { ta.value = (ta.value.trim() ? ta.value.trim() + '\n' : '') + itens.map(i => (parseInt(i.q, 10) || 1) + ' × ' + String(i.nome).trim()).join('\n'); ta.dispatchEvent(new Event('input', { bubbles: true })); ta.scrollTop = ta.scrollHeight; }
            } else if (data && data.texto) aoFinal({ text: data.texto });
            else toast('Não entendi o áudio. Tente de novo, mais perto do celular.');
          } catch (e) { toast('Não foi possível transcrever agora. Tente de novo ou digite.'); }
          pronto();
        };
        rec.start(); t0 = Date.now(); botoes('rec');
        const tique = () => { const s = Math.floor((Date.now() - t0) / 1000); pilula('● Gravando ' + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') + ' · toque no microfone para terminar', 'rec'); };
        tique(); relogio = setInterval(tique, 500);
        setTimeout(() => botoes('rec'), 30);
        limite = setTimeout(() => { if (rec && rec.state === 'recording') rec.stop(); }, 120000);
      },
      async stop() { if (rec && rec.state === 'recording') { clearInterval(relogio); rec.stop(); } else { fim(); pronto(); } },
    };
    ligaDitado(Store.dict);
  }

  if (/[?&]embed=1/.test(location.search)) document.documentElement.classList.add('embed');
})();
