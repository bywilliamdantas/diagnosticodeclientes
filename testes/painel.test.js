import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { AGORA, DONO, GESTOR, CONSULTA, FORA, dados, analise } from './dados.js';

const le = f => readFileSync(new URL(f, import.meta.url), 'utf8'), FALSO = le('firebase-falso.js'), CONTRASTE = le('contraste.js');
const SITE = { '/': ['text/html', le('../index.html')], '/app.js': ['text/javascript', le('../app.js')], '/relatorio.js': ['text/javascript', le('../relatorio.js')], '/estilo.css': ['text/css', le('../estilo.css')], '/firebase-config.js': ['text/javascript', ''], '/ilustracao.svg': ['image/svg+xml', le('../ilustracao.svg')] };
const TELAS = { geral: ['resumo', 'evolucao', 'causas', 'solucoes', 'caixas', 'pend'], consulta: ['Sem conexão', 'Lentidão', 'Outro'], clientes: ['', 'Resolvido'], problemas: ['', 'v', 'guia'], melhorias: ['', 'Descartada'], arquivos: ['up', 'nova', 'bk', 'hi', 'ace'] };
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
    for (const d of ['rel', 'chk']) {
      await g.vai('clientes', ''); await g.click('button[data-r="ana_2031-03-10"]'); await g.click(`[data-doc=${d}]`); await g.waitForTimeout(80);
      assert.ok(await g.evaluate(() => { const x = document.querySelector('#dg'); return x.scrollWidth <= x.clientWidth + 1; }), `rolagem lateral em ${d}, ${w}px`);
      assert.deepEqual(await g.evaluate(() => window.contraste()), {}, `contraste em ${d}, ${tema}, ${w}px`); await g.keyboard.press('Escape');
    }
    assert.deepEqual(g.erros, []); await g.fim();
  }
});

test('texto malicioso vindo do banco aparece como texto', async () => {
  const g = await abre({ D: dados('<img src=x onerror="window.INVADIU=1">') });
  for (const [t, ss] of Object.entries(TELAS)) for (const s of ss) await g.vai(t, s);
  await g.vai('clientes', ''); await g.locator('button[data-r]').first().click();
  assert.equal(await g.locator('#dg a[href^="javascript"]').count(), 0); for (const d of ['rel', 'chk']) { await g.click(`[data-doc=${d}]`); await g.waitForTimeout(60); assert.match(await g.innerText('#dg .dcr'), /onerror/); await g.click('#dg [data-r]'); }
  await g.click('#dg [data-fecha]');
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

const EXT = `NAS-Port-Id: 0-1-X	17/03/2031
09:00:00		25:00h	E: 1 MB R: 2 MB		100.0.0.1	10.0.0.1		aa:bb
NAS-Port-Id: 0-1-X	10/03/2031 08:00:00	17/03/2031 07:00:00	167:00h	E: 1 MB R: 2 MB	Lost-Carrier	100.0.0.1	10.0.0.1		aa:bb
NAS-Port-Id: 0-1-X	01/03/2031 08:00:00	10/03/2031 07:59:50	215:59h	E: 1 MB R: 2 MB	User-Request	100.0.0.1	10.0.0.1		aa:bb
NAS-Port-Id: 0-1-X	10/02/2031 08:00:00	01/03/2031 07:30:00	455:30h	E: 1 MB R: 2 MB	Lost-Carrier	100.0.0.1	10.0.0.1		aa:bb
NAS-Port-Id: 0-1-X	10/02/2031 08:00:00	01/03/2031 07:30:00	455:30h	E: 1 MB R: 2 MB	Lost-Carrier	100.0.0.1	10.0.0.1		aa:bb`;

test('nova análise conta as quedas do extrato colado e gera relatório e checklist', async () => {
  const g = await abre({ quem: GESTOR }); await g.vai('arquivos', 'nova');
  for (const [k, v] of Object.entries({ cli: 'Caio Exemplo', ct: '300', cid: 'Cidade Teste', ba: 'Centro', cx: '3000', ext: 'sem nada' })) await g.fill('#a-' + k, v);
  await g.click('#f-nova .pri'); assert.match(await g.innerText('#msg'), /Não encontrei sessões/);
  await g.fill('#a-ext', EXT); await g.fill('#a-pts', 'NOC: ver alarmes\nligar (85) 99999-0000'); await g.click('#f-nova .pri'); await g.waitForTimeout(100);
  assert.match(await g.innerText('#fila'), /4 sessões lidas, 2 quedas e 2h30 fora/); await g.click('[data-salva]'); await g.waitForTimeout(250);
  const r = await g.evaluate(() => D['clientes/caio-exemplo_2031-03-18']);
  assert.deepEqual([r.con[0].quedas, r.con[0].maior, r.con[0].on, r.per], [2, '2h00', true, '10/02 a 18/03/2031']); assert.deepEqual(r.mes, [{ m: '2031-02', q: 0 }, { m: '2031-03', q: 2 }]);
  assert.deepEqual(r.pts.map(p => [p.s, p.t]), [['NOC', 'ver alarmes'], ['Campo', 'ligar [removido]']]);
  await g.vai('clientes', ''); await g.click('button[data-r="caio-exemplo_2031-03-18"]'); await g.click('[data-doc=rel]'); const t = await g.innerText('#dg'); assert.match(t, /Situação na consulta: conectado desde 17\/03\/2031 às 09:00/); assert.match(t, /Extrato da conexão/);
  await g.click('#dg [data-r]'); await g.click('[data-doc=chk]'); assert.match(await g.innerText('#dg'), /Caixa 3000 e fibra/); await g.fim();
});

test('checklist fica salvo, aparece no relatório e sobrevive a uma nova importação', async () => {
  const g = await abre(), id = 'ana_2031-03-10'; await g.vai('clientes', ''); await g.click(`button[data-r="${id}"]`); await g.click('[data-doc=chk]');
  assert.match(await g.innerText('#dg'), /O que já deu problema aqui/);
  await g.locator('[data-mk]').first().check(); await g.locator('[data-nt]').first().fill('às 9h'); await g.locator('[data-md]').first().fill('98'); await g.fill('#v-causa', 'Conector'); await g.click('[data-svis]'); await g.waitForTimeout(500);
  assert.match(await g.innerText('#dg'), /1 de \d+ itens marcados/); assert.ok(await g.locator('[data-mk]').first().isChecked()); assert.equal(await g.locator('[data-nt]').first().inputValue(), 'às 9h');
  await g.click('#dg [data-r]'); await g.click('[data-doc=rel]'); assert.match(await g.innerText('#dg'), /Resultado da visita[\s\S]*Conector/); await g.keyboard.press('Escape');
  await g.vai('arquivos', 'up'); const n = analise('ANA', '2031-03-10'); await g.setInputFiles('#arq', { name: 'a.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(n)) }); await g.waitForTimeout(150); await g.click('[data-salva]'); await g.waitForTimeout(250);
  assert.equal(await g.evaluate(i => D['clientes/' + i].vis.causa, id), 'Conector'); await g.fim();
});

test('impressão usa a folha e consulta não altera o checklist', async () => {
  const g = await abre({ quem: CONSULTA }); await g.evaluate(() => { window.print = () => { window.IMP = [document.title, document.body.className, document.querySelector('#folha').innerText]; dispatchEvent(new Event('afterprint')); }; });
  await g.vai('clientes', ''); await g.click('button[data-r="ana_2031-03-10"]'); await g.click('[data-doc=chk]'); assert.equal(await g.locator('[data-svis]').count(), 0); assert.ok(await g.locator('[data-mk]').first().isDisabled());
  await g.click('[data-imp]'); await g.waitForTimeout(150); const i = await g.evaluate(() => window.IMP); assert.equal(i[0], 'Checklist da visita - Ana Exemplo'); assert.match(i[1], /imprime-folha/); assert.match(i[2], /Medições/);
  assert.equal(await g.evaluate(() => document.body.className), ''); await g.fim();
});
