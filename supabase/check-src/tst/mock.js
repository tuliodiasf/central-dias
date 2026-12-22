// Supabase de mentira, em memória, só para testar a camada de dados sem tocar no banco real.
(function () {
  const DB = window.__DB = { chk_membros: [], chk_oficinas: [], chk_veiculos: [], storage: {}, chamadas: [], sessao: null, ouvintes: [] };
  const U = { 'tulio@x.com': { id: 'user-1', email: 'tulio@x.com' }, 'outro@x.com': { id: 'user-2', email: 'outro@x.com' } };
  DB.chk_oficinas.push({ id: '11111111-1111-4111-8111-111111111111', nome: 'Dias Centro Automotivo', marca: { produto: 'Check Dias', cor: '#cc0000', tel: '(34) 3213-1003' }, config: {} });
  DB.chk_membros.push({ id: '22222222-2222-4222-8222-222222222222', oficina_id: DB.chk_oficinas[0].id, user_id: 'user-1', nome: 'Túlio', papel: 'gestor', ativo: true });
  function Q(t) { this.t = t; this.f = []; this.op = 'select'; }
  Q.prototype = {
    select() { this.ret = true; return this; }, insert(r) { this.op = 'insert'; this.row = r; return this; }, update(r) { this.op = 'update'; this.row = r; return this; }, delete() { this.op = 'delete'; return this; },
    eq(k, v) { this.f.push(r => String(r[k]) === String(v)); return this; }, or() { return this; }, order() { return this; }, range(a, b) { this.rg = [a, b]; return this; }, limit() { return this; },
    single() { this.one = 1; return this; }, maybeSingle() { this.one = 2; return this; },
    then(ok, bad) { return this.run().then(ok, bad); },
    async run() {
      DB.chamadas.push(this.op + ':' + this.t);
      if (DB.offline) throw new TypeError('Failed to fetch');
      const tb = DB[this.t]; let rows = tb.filter(r => this.f.every(f => f(r)));
      if (this.op === 'insert') {
        const r = JSON.parse(JSON.stringify(this.row));
        if (tb.some(x => x.id === r.id)) return { data: null, error: { code: '23505', message: 'duplicate key value violates unique constraint "' + this.t + '_pkey"' } };
        if (this.t === 'chk_veiculos' && tb.some(x => x.num === r.num)) return { data: null, error: { code: '23505', message: 'duplicate key value violates unique constraint "chk_veiculos_oficina_id_num_key"' } };
        tb.push(r); rows = [r];
      } else if (this.op === 'update') { rows.forEach(r => Object.assign(r, JSON.parse(JSON.stringify(this.row)))); }
      else if (this.op === 'delete') { rows.forEach(r => tb.splice(tb.indexOf(r), 1)); }
      if (this.rg) rows = rows.slice(this.rg[0], this.rg[1] + 1);
      const out = JSON.parse(JSON.stringify(rows));
      if (this.one === 1) return out.length ? { data: out[0], error: null } : { data: null, error: { message: 'no rows' } };
      if (this.one === 2) return { data: out[0] || null, error: null };
      return { data: out, error: null };
    },
  };
  window.supabase = { createClient: () => ({
    auth: {
      async getSession() { return { data: { session: DB.sessao } }; }, onAuthStateChange(f) { DB.ouvintes.push(f); },
      async signInWithPassword({ email, password }) { if (!U[email] || password !== 'certa') return { error: { message: 'Invalid login credentials' } }; DB.sessao = { user: U[email], access_token: 'tok' }; return { error: null }; },
      async signOut() { DB.sessao = null; DB.ouvintes.forEach(f => f('SIGNED_OUT')); },
    },
    from: t => new Q(t),
    storage: { from: () => ({ async upload(p, b) { DB.storage[p] = b.size; return { error: null }; }, async createSignedUrls(ps) { return { data: ps.map(p => ({ path: p, signedUrl: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==' })) }; } }) },
    functions: { async invoke(n, { body }) { DB.chamadas.push('fn:' + n + ':' + (body instanceof FormData ? 'audio' : body.acao)); if (body instanceof FormData) { await new Promise(r => setTimeout(r, 500)); return body.get('modo') === 'pecas' ? { data: { texto: 'duas bieleta e um par de batente', itens: [{ q: 2, nome: 'Bieleta' }, { q: 2, nome: 'Kit batente' }] }, error: null } : { data: { texto: 'duas pastilhas dianteiras' }, error: null }; } return { data: { placa: 'HIG6723', ficha: { veiculo: 'VW T CROSS TSI TSI', ano: '2011', anoModelo: '2012', cor: 'PRATA', ficha: { combustivel: 'ALCOOL / GASOLINA', cambio: 'AUTOMATICA' } } }, error: null }; } },
    channel() { const c = { on() { return c; }, subscribe() { return c; } }; return c; },
  }) };
})();
