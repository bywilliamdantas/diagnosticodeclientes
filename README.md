# Diagnóstico de clientes

Painel que reúne as análises de conexão, registra cada problema com a causa e a solução, e mostra o que se repete para orientar melhorias.

Site: https://bywilliamdantas.github.io/diagnosticodeclientes/

## O que ele faz

- **Geral:** resumo, evolução por mês, causas, soluções, caixas e pendências por setor.
- **Consulta:** a partir do sintoma e da caixa, mostra as causas prováveis, o que conferir e o que já funcionou.
- **Clientes:** a análise de cada cliente, com situação, pendências, relatório e checklist da visita. O checklist fica salvo e os dois saem em PDF pela impressão.
- **Problemas:** registro de causa, solução e se o problema voltou, mais o guia por causa.
- **Melhorias:** ideias ligadas às causas, com comparação de antes e depois.
- **Arquivos:** nova análise a partir do extrato colado, importação, backup, histórico e acessos.

## Onde ficam os dados

Este repositório tem só o código e é público. Os dados ficam no Firebase, com login do Google e acesso por pessoa. Do cliente entram apenas nome, contrato e bairro.

## Testes

```
cd testes
npm ci
npm run painel
npm run regras
```

O segundo precisa de Java. Os dois rodam sozinhos a cada envio.
