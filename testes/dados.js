// Dados inventados. Nunca use cliente real aqui: o repositório é público.
export const DONO = 'responsavel@exemplo.test', GESTOR = 'gestor@exemplo.test', CONSULTA = 'noc@exemplo.test', FORA = 'estranho@exemplo.test', AGORA = '2031-03-18T10:00:00-03:00';
export const analise = (cliente = 'CLIENTE NOVO', dia = '2031-03-18') => ({
  rel: { cliente, cidade: 'Cidade Teste', bairro: 'Centro', dia, hora: '09:00', per: '01/01 a 18/03/2031', olt: 'OLT Teste', ra: true, sit: 'Urgente', conc: 'Conclusão de teste.', cpf: '000', telefone: '000',
    con: [{ ct: '900', bairro: 'Centro', caixa: '1000', quedas: 7, maior: '2h00', on: false }], pts: [{ t: 'Abrir OS', s: 'NOC', g: 'raos' }] },
  cas: [{ ct: '100', cx: '1000', dia: '2031-03-17', sint: 'Sem conexão', causa: 'Conector', sol: 'Conectores refeitos', det: 'Teste.', volta: null, tecnico: 'Fulano' }] });
export function dados(mal = '') {
  const D = { ['acessos/' + GESTOR]: { nome: 'Gestor Exemplo', perfil: 'gestor' }, ['acessos/' + CONSULTA]: { nome: 'NOC Exemplo', perfil: 'consulta' } };
  D['clientes/ana_2031-03-10'] = { cliente: 'ANA EXEMPLO' + mal, cidade: 'Cidade Teste', bairro: 'Centro' + mal, dia: '2031-03-10', hora: '08:00', per: 'teste', olt: 'OLT Teste', ra: true, sit: 'Urgente', conc: 'Texto' + mal, pdf: mal ? 'javascript:alert(1)' : '',
    con: [{ ct: '100' + mal, bairro: 'Centro', caixa: '1000', quedas: 12, maior: '3h00', on: false }, { ct: '101', bairro: 'Centro', caixa: '1000', quedas: 3, maior: '1h00', on: true }], pts: [{ t: 'Conferir porta' + mal, s: 'Campo', g: 'porta', ok: false }, { t: 'Ver alarmes', s: 'NOC', g: 'massiva', ok: false }] };
  D['clientes/beto_2031-02-01'] = { cliente: 'BETO EXEMPLO', cidade: 'Outra Cidade', bairro: 'Praia', dia: '2031-02-01', hora: '', per: 'teste', olt: 'OLT Teste', ra: false, sit: 'Em tratativa', conc: 'Texto', pdf: '', con: [{ ct: '200', bairro: 'Praia', caixa: '2000', quedas: 5, maior: '1h00', on: true }], pts: [] };
  const p = (id, rel, ct, cx, dia, sint, causa, sol, volta) => { D['problemas/' + id] = { rel, ct, cx, dia, sint, causa, sol, det: 'Detalhe' + mal, volta }; };
  p('a0', 'ana_2031-03-10', '100', '1000', '2031-01-05', 'Sem conexão', 'Drop rompido', 'Drop trocado', 10);
  p('a1', 'ana_2031-03-10', '100', '1000', '2031-03-01', 'Sem conexão', 'Conector' + mal, 'Conectores refeitos', null);
  p('a2', 'ana_2031-03-10', '101', '1000', '2031-03-10', 'Queda simultânea', 'Caixa ou rede', '', null);
  p('b0', 'beto_2031-02-01', '200', '2000', '2031-01-20', 'Lentidão', 'Configuração', 'Reconfiguração', null);
  return D;
}
