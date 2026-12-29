// Imita o Firebase dentro do navegador, com as mesmas permissões das regras. Nada sai do computador.
(({ D, DONO }) => {
  let cb = [], aviso, u = null, n = 0; window.D = D; window.QUEM = DONO; window.NEGOU = [];
  const dono = () => u?.email === DONO, ficha = () => D['acessos/' + u?.email], aut = () => dono() || !!ficha(), gestor = () => dono() || ficha()?.perfil === 'gestor';
  const nega = p => { window.NEGOU.push(p); throw { code: 'permission-denied' }; };
  const PROIBE = ['cpf', 'rg', 'nascimento', 'telefone', 'celular', 'email', 'endereco', 'senha', 'tecnico'];
  const escreve = (p, v) => { const c = p.split('/')[0]; if (c === 'acessos') return dono(); if (c === 'historico') return gestor() && !!v && v.quem === u.email; if (!v) return dono(); return gestor() && !Object.keys(v).some(k => PROIBE.includes(k)); };
  const le = c => c === 'acessos' ? dono() : c === 'historico' ? gestor() : aut();
  const doc = p => ({ path: p, get: async () => { if (p !== 'acessos/' + u.email && !le(p.split('/')[0])) nega(p); return { exists: !!D[p], data: () => D[p] }; } });
  const col = c => ({
    doc: i => doc(c + '/' + (i || 'novo' + ++n)), orderBy() { return this; }, limit() { return this; },
    ler: () => ({ docs: Object.keys(D).filter(k => k.startsWith(c + '/')).map(k => ({ id: k.slice(c.length + 1), data: () => structuredClone(D[k]) })) }),
    async get() { if (!le(c)) nega(c); return this.ler(); },
    onSnapshot(f, x) { if (!le(c)) { setTimeout(() => x({ code: 'permission-denied' })); return () => {}; } const g = () => f(this.ler()); cb.push(g); setTimeout(g); return () => { cb = cb.filter(y => y !== g); }; } });
  const fs = { doc, collection: col, batch() { const l = []; return { set: (d, v) => l.push([d.path, v]), delete: d => l.push([d.path]), commit: async () => { const ruim = (x, a) => x === undefined || (Array.isArray(x) ? a || x.some(y => ruim(y, true)) : !!x && typeof x === 'object' && Object.values(x).some(y => ruim(y, false))); for (const [p, v] of l) if (v && ruim(v)) { window.NEGOU.push('formato ' + p); throw Error('formato que o Firestore recusa'); } for (const [p, v] of l) if (!escreve(p, v)) nega(p); for (const [p, v] of l) v ? D[p] = v : delete D[p]; cb.slice().forEach(g => setTimeout(g)); } }; } };
  const au = { get currentUser() { return u; }, onAuthStateChanged(f) { aviso = f; setTimeout(() => f(u)); }, signInWithPopup: async () => { u = { email: window.QUEM }; aviso(u); }, signOut: async () => { u = null; aviso(null); } };
  const auth = () => au; auth.GoogleAuthProvider = function () { this.setCustomParameters = () => {}; };
  const firestore = () => fs; firestore.FieldValue = { serverTimestamp: () => ({ toDate: () => new Date() }) };
  window.firebase = { initializeApp: () => ({ auth }), auth, firestore };
})(window.__TESTE);
