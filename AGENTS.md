# Orientações para quem mexe no código

- O repositório é público. Nunca coloque dado real de cliente ou da equipe em código, teste, commit ou imagem. Exemplos só com dados inventados (`testes/dados.js`).
- Do cliente o banco guarda só nome, contrato e bairro. CPF, telefone, endereço, senha e nome de técnico não entram: a importação filtra por lista permitida e `firestore.rules` recusa.
- Sem etapa de montagem: `index.html`, `estilo.css`, `relatorio.js`, `app.js` e Firebase por CDN.
- Todo texto vindo do banco passa por `e()` antes de ir para a tela. Toda gravação passa por `muda()`, que também grava o histórico.
- `relatorio.js` só monta texto e faz contas (extrato, relatório, checklist); quem grava é `app.js`. O relatório do painel não leva telefone, endereço nem nome de técnico.
- Campos opcionais da análise: `diag`, `int`, `os`, `mes`, `crit`, `chk`, `fora`. Sem eles, relatório e checklist saem dos problemas e do guia. O preenchimento do checklist fica em `vis`, no próprio cliente.
- O Firestore não aceita lista dentro de lista. O Firebase falso dos testes confere isso.
- Perfis: responsável (e-mail fixo nas regras), `gestor` (altera) e `consulta` (só vê). Mudou permissão? Ajuste `firestore.rules`, `app.js` e os testes juntos.
- `firestore.rules` não se publica sozinho: cole no console do Firebase trocando `EMAIL_DO_RESPONSAVEL`. Não grave o e-mail aqui.
- "Voltou" é uma nova OS no mesmo ponto em até 30 dias depois do conserto.
- Ao mudar arquivos do site, aumente a versão do cache em `sw.js`.
- Rode `npm run painel` antes de enviar. Textos em português simples. O visual está em `DESIGN.md`.
