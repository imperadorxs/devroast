# Specs — Formato e convenções

Toda feature não trivial ganha um arquivo `.md` nesta pasta **antes** de ser implementada.

## Estrutura de um spec

```
# Spec — <nome da feature>

## Contexto
O que é, por que estamos fazendo, qual problema resolve.

## Pesquisa / Abordagens       ← opcional, só quando há trade-offs reais
Comparação de opções com prós, contras e recomendação final.

## <Seções técnicas livres>
Arquitetura de arquivos, tipos, queries, contratos de API, diagramas —
o que for necessário para quem for implementar não precisar adivinhar nada.

## Decisões tomadas
Tabela com as decisões não-óbvias: | Questão | Decisão | Justificativa |

## To-dos de implementação
Checklist granular e acionável. Cada item = uma coisa concreta a fazer.
```

## Regras

- **Escreva antes de implementar.** O spec é o contrato; o código é a consequência.
- **Seções técnicas são livres** — adicione o que for útil (schema, props, queries, ASCII diagrams). Remova o que não for.
- **Pesquisa é opcional** — inclua só quando a escolha de abordagem não for óbvia.
- **To-dos devem ser granulares** — cada item deve ser executável sem abrir o spec.
- **Decisões tomadas registram o porquê**, não o quê — o quê já está no código.
- Specs não são docs finais; podem e devem ser atualizados conforme a implementação revela novos trade-offs.
