// Confere firestore.rules no simulador oficial do Firebase: npm run regras
import test, { before, after, beforeEach } from 'node:test';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds as pode, assertFails as nega } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, deleteDoc, collection, getDocs, serverTimestamp } from 'firebase/firestore';
import { DONO, GESTOR, CONSULTA, FORA } from './dados.js';
let amb;
before(async () => { amb = await initializeTestEnvironment({ projectId: 'demo-diagnostico', firestore: { rules: readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8').replace('EMAIL_DO_RESPONSAVEL', DONO) } }); });
after(() => amb.cleanup());
const C = ['clientes', 'problemas', 'melhorias', 'guia'];
beforeEach(async () => {
  await amb.clearFirestore();
  await amb.withSecurityRulesDisabled(async c => { const b = c.firestore(); await setDoc(doc(b, 'acessos/' + GESTOR), { nome: 'G', perfil: 'gestor' }); await setDoc(doc(b, 'acessos/' + CONSULTA), { nome: 'C', perfil: 'consulta' }); for (const k of C) await setDoc(doc(b, k + '/x'), { t: 1 }); await setDoc(doc(b, 'historico/h'), { quem: DONO }); });
});
const como = m => amb.authenticatedContext(m, { email: m, email_verified: true }).firestore();

test('responsável faz tudo', async () => { const b = como(DONO); await pode(getDocs(collection(b, 'acessos'))); await pode(setDoc(doc(b, 'acessos/n@e.test'), { nome: 'N', perfil: 'consulta' })); for (const k of C) { await pode(setDoc(doc(b, k + '/y'), { t: 1 })); await pode(deleteDoc(doc(b, k + '/x'))); } });
test('gestor altera, mas não exclui nem mexe nos acessos', async () => {
  const b = como(GESTOR); for (const k of C) { await pode(getDocs(collection(b, k))); await pode(setDoc(doc(b, k + '/y'), { t: 1 })); await pode(updateDoc(doc(b, k + '/x'), { t: 2 })); await nega(deleteDoc(doc(b, k + '/x'))); }
  await nega(getDocs(collection(b, 'acessos'))); await nega(setDoc(doc(b, 'acessos/' + CONSULTA), { perfil: 'gestor' })); await pode(getDoc(doc(b, 'acessos/' + GESTOR)));
});
test('consulta só lê', async () => { const b = como(CONSULTA); for (const k of C) { await pode(getDocs(collection(b, k))); await nega(setDoc(doc(b, k + '/y'), { t: 1 })); await nega(updateDoc(doc(b, k + '/x'), { t: 2 })); } await nega(getDoc(doc(b, 'historico/h'))); await nega(setDoc(doc(b, 'acessos/' + CONSULTA), { perfil: 'gestor' })); });
test('dado pessoal proibido não entra', async () => { const b = como(DONO); for (const k of ['cpf', 'telefone', 'endereco', 'senha', 'tecnico']) for (const c of ['clientes', 'problemas']) await nega(setDoc(doc(b, c + '/z'), { t: 1, [k]: 'x' })); });
test('histórico só recebe linha própria e não muda', async () => { const b = como(GESTOR); await pode(setDoc(doc(b, 'historico/n'), { quem: GESTOR, em: serverTimestamp(), acao: 'a' })); await nega(setDoc(doc(b, 'historico/m'), { quem: DONO, em: serverTimestamp() })); await nega(updateDoc(doc(b, 'historico/h'), { quem: GESTOR })); await nega(deleteDoc(doc(como(DONO), 'historico/h'))); });
test('sem acesso, sem login ou com e-mail não confirmado não lê nada', async () => { for (const k of C) { await nega(getDoc(doc(como(FORA), k + '/x'))); await nega(getDoc(doc(amb.unauthenticatedContext().firestore(), k + '/x'))); await nega(getDoc(doc(amb.authenticatedContext('x', { email: DONO, email_verified: false }).firestore(), k + '/x'))); } });
