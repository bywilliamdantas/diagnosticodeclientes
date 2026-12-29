import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { AGORA, DONO, GESTOR, CONSULTA, FORA, dados, analise } from './dados.js';

const le = f => readFileSync(new URL(f, import.meta.url), 'utf8'), FALSO = le('firebase-falso.js'), CONTRASTE = le('contraste.js');
const SITE = { '/': ['text/html', le('../index.html')], '/app.js': ['text/javascript', le('../app.js')], '/estilo.css': ['text/css', le('../estilo.css')], '/firebase-config.js': ['text/javascript', ''], '/ilustracao.svg': ['image/svg+xml', le('../ilustracao.svg')] };
const TELAS = { geral: ['resumo', 'evolucao', 'causas', 'solucoes', 'caixas', 'pend'], consulta: ['Sem conexão', 'Lentidão', 'Outro'], clientes: ['', 'Resolvido'], problemas: ['', 'v', 'guia'], melhorias: ['', 'Descartada'], arquivos: ['up', 'bk', 'hi', 'ace'] };
let nav; before(async () => { nav = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {}); }); after(() => nav.close());

async function abre({ quem = DONO, w = 1440, h = 900, tema = 'claro', D = dados() } = {}) {
  const c = await nav.newContext({ viewport: { width: w, height: h }, locale: 'pt-BR', timezoneId: 'America/Fortaleza', serviceWorkers: 'block', reducedMotion: 'reduce', acceptDownloads: true }), g = await c.newPage();
  g.erros = []; g.on('pageerror', e => g.erros.push(String(e)));
  await c.route('**/*', r => { const u = new URL(r.request().url()), s = u.host === 'painel.test' && SITE[u.pathname]; return s ? r.fulfill({ contentType: s[0] + '; charset=utf-8', body: s[1] }) : r.abort(); });
  await g.clock.setFixedTime(new Date(AGORA));
  await g.addInitScript(`window.__TESTE=${JSON.stringify({ D, DONO })};${FALSO};try{localStorage.setItem('diag-tema','${tema}')}catch(x){}`);
  await g.goto('https://painel.test/', { waitUntil: 'domcontentloaded' });
  await g.evaluate(q => { window.QUEM = q; }, quem); await g.click('#entrar'); await g.waitForTimeout(400);
  g.vai = async (t, s) => { await g.click(`nav [data-vai=${t}]`); await g.waitForTimeout(60); if (s !== undefined) { await g.click(`#subm [data-s="${s}"]`); await g.waitForTimeout(60); } };
  g.fim = () => c.close(); return g;
}

test('todas as telas abrem sem erro, sem rolagem lateral e com textos legíveis', async () => {
  for (const [w, h] of [[1440, 900], [1100, 800], [390, 844]]) for (const tema of ['claro', 'escuro']) {
    const g = await abre({ w, h, tema }); await g.addScriptTag({ content: CONTRASTE });
    for (const [t, ss] of Object.entries(TELAS)) for (const s of ss) {
      await g.vai(t, s);
      assert.ok(await g.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `rolagem lateral em ${t}/${s}, ${w}px`);
      assert.deepEqual(await g.evaluate(() => window.contraste()), {}, `contraste em ${t}/${s}, ${tema}, ${w}px`);
    }
    assert.deepEqual(g.erros, []); await g.fim();
  }
});

test('texto malicioso vindo do banco aparece como texto', async () => {
  const g = await abre({ D: dados('<img src=x onerror="window.INVADIU=1">') });
  for (const [t, ss] of Object.entries(TELAS)) for (const s of ss) await g.vai(t, s);
  await g.vai('clientes', ''); await g.locator('button[data-r]').first().click();
  assert.equal(await g.locator('#dg a[href^="javascript"]').count(), 0); await g.click('#dg [data-fecha]');
  await g.vai('problemas', ''); await g.locator('button[data-c]').first().click();
  assert.equal(await g.evaluate(() => window.INVADIU), undefined); assert.equal(await g.locator('img[src="x"]').count(), 0); await g.fim();
});

test('contas: volta em até 30 dias, não volta, em observação e em aberto', async () => {
  const g = await abre(); await g.vai('geral', 'resumo');
  assert.match(await g.innerText('#tela'), /1 de 2 consertos voltaram/); assert.match(await g.innerText('.avs.v'), /Ana Exemplo: 1 ponto fora do ar na consulta de 10\/03\/2031 às 08:00/);
  await g.vai('geral', 'evolucao'); assert.match((await g.innerText('#tela')).replace(/\s+/g, ' '), /01\/2031 2 2 1 50%/); await g.fim();
});

test('consulta mostra causas, soluções e alerta da caixa', async () => {
  const g = await abre({ quem: CONSULTA }); await g.vai('consulta', 'Sem conexão'); await g.fill('#con-cx', '1000');
  const t = await g.innerText('#tela'); assert.match(t, /Drop rompido/); assert.match(t, /A caixa 1000 já teve 1 problema de caixa ou rede/); assert.match(t, /Histórico da caixa 1000/); await g.fim();
});

test('importar guarda só os campos permitidos e marca o conserto anterior como voltou', async () => {
  const g = await abre({ quem: GESTOR }); await g.vai('arquivos', 'up');
  await g.setInputFiles('#arq', { name: 'a.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ analises: [analise()] })) });
  await g.waitForTimeout(200); assert.match(await g.innerText('#fila'), /1 conexão, 1 problema e 1 pendência/);
  assert.equal(await g.evaluate(() => Object.keys(D).filter(k => k.startsWith('clientes/')).length), 2);
  await g.click('[data-salva]'); await g.waitForTimeout(300);
  const r = await g.evaluate(() => [D['clientes/cliente-novo_2031-03-18'], D['problemas/cliente-novo_2031-03-18_0'], D['problemas/a1'].volta]);
  assert.ok(r[0] && !('cpf' in r[0]) && !('telefone' in r[0])); assert.ok(r[1] && !('tecnico' in r[1])); assert.equal(r[2], 16);
  assert.deepEqual(await g.evaluate(() => window.NEGOU), []); await g.fim();
});

test('arquivo errado explica o problema e não grava nada', async () => {
  const g = await abre(); await g.vai('arquivos', 'up');
  await g.setInputFiles('#arq', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"a":1}') }); await g.waitForTimeout(150);
  assert.match(await g.innerText('#fila'), /não é uma análise válida/); assert.equal(await g.locator('[data-salva]').count(), 0); await g.fim();
});

test('registrar, editar e excluir problema', async () => {
  const g = await abre(); await g.vai('problemas', ''); await g.click('#novo');
  await g.fill('#n-ct', '100'); await g.fill('#n-causa', 'Drop rompido'); await g.fill('#n-det', 'Rompeu de novo'); await g.click('#fn .pri'); await g.waitForTimeout(250);
  assert.equal(await g.evaluate(() => D['problemas/a1'].volta), 17); assert.equal(await g.locator('#tela tbody tr').count(), 5);
  await g.click('[data-c=b0]'); await g.fill('#n-volta', '2031-01-30'); await g.click('#fn .pri'); await g.waitForTimeout(250); assert.equal(await g.evaluate(() => D['problemas/b0'].volta), 10);
  await g.click('[data-c=b0]'); await g.click('[data-apaga]'); assert.ok(await g.evaluate(() => !!D['problemas/b0'])); await g.click('[data-apaga]'); await g.waitForTimeout(250); assert.ok(await g.evaluate(() => !D['problemas/b0'])); await g.fim();
});

test('pendência, situação, melhoria e guia ficam salvos com histórico', async () => {
  const g = await abre({ quem: GESTOR }); await g.vai('clientes', ''); await g.click('[data-r="ana_2031-03-10"]'); await g.check('[data-p="0"]'); await g.waitForTimeout(200);
  assert.equal(await g.evaluate(() => D['clientes/ana_2031-03-10'].pts[0].ok), true); await g.selectOption('#sit', 'Resolvido'); await g.waitForTimeout(200); await g.click('[data-fecha]');
  await g.vai('melhorias', ''); await g.selectOption('[data-m=m-porta][data-k=st]', 'Em andamento'); await g.waitForTimeout(200);
  assert.equal(await g.evaluate(() => D['melhorias/m-porta'].ini), '2031-03-18'); assert.match(await g.innerText('#tela'), /Desde 18\/03\/2031/);
  await g.vai('problemas', 'guia'); await g.click('[data-guia="Conector"]'); await g.fill('#g-0', 'Texto da equipe'); await g.click('#fg .pri'); await g.waitForTimeout(200); assert.match(await g.innerText('#tela'), /Texto da equipe/);
  assert.equal(await g.evaluate(() => Object.keys(D).filter(k => k.startsWith('historico/')).length), 4); await g.fim();
});

test('consulta só vê, gestor não libera acesso e estranho não entra', async () => {
  let g = await abre({ quem: CONSULTA }); await g.vai('problemas', ''); assert.equal(await g.locator('#novo').count(), 0); await g.vai('melhorias', ''); assert.equal(await g.locator('[data-m]').count(), 0);
  await g.vai('arquivos'); assert.equal(await g.locator('#subm [data-s]').count(), 1); assert.equal(await g.locator('#f-ace').count(), 0); assert.deepEqual(await g.evaluate(() => window.NEGOU), []); await g.fim();
  g = await abre({ quem: GESTOR }); await g.vai('arquivos', 'ace'); assert.equal(await g.locator('#f-ace').count(), 0); await g.fim();
  g = await abre({ quem: FORA }); assert.ok(await g.locator('#login').isVisible()); assert.match(await g.innerText('#l-m'), /ainda não tem acesso/); await g.fim();
  g = await abre(); await g.vai('arquivos', 'ace'); await g.fill('#a-em', 'Nova@Exemplo.test'); await g.fill('#a-no', 'Nova'); await g.click('#f-ace .pri'); await g.waitForTimeout(200); assert.equal(await g.evaluate(() => D['acessos/nova@exemplo.test'].perfil), 'gestor'); await g.fim();
});

test('backup baixa e restaura', async () => {
  const g = await abre(); await g.vai('arquivos', 'bk'); const [b] = await Promise.all([g.waitForEvent('download'), g.click('#bk')]); const j = readFileSync(await b.path(), 'utf8'); assert.equal(Object.keys(JSON.parse(j).problemas).length, 4);
  await g.evaluate(() => { delete D['problemas/b0']; }); await g.vai('arquivos', 'up'); await g.setInputFiles('#arq', { name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(j) }); await g.waitForTimeout(150); await g.click('[data-salva]'); await g.waitForTimeout(250);
  assert.ok(await g.evaluate(() => !!D['problemas/b0'])); await g.fim();
});
