# Fontes, extração e conferência dos dados

A Câmara Municipal de Salvador publica um diretório de vereadores, consultas de frequência e produtividade, atas e uma consulta individual de proposições. Em 11 de dezembro de 2026, foi exportado um CSV real da consulta individual. O arquivo original está em `public/sources/proposicoes-oficiais-2026-12-11.csv` e também pode ser baixado pelo site.

## Onde estão os dados

| Informação | Fonte oficial | O que foi consultado |
|---|---|---|
| Vereadores e partidos | [Diretório da 20ª Legislatura][1] | 43 nomes e partidos da legislatura 2025–2028 |
| Frequência | [Consulta Frequência][2] | Relatório com filtros por sessão e período; a série não foi exportada e comparada |
| Resumo da produção | [Produtividade Parlamentar de Proposição][3] | Totais anuais por autor e código de matéria |
| Matérias individuais | [Acompanhamento de proposição][4] | CSV com número, autor, ementa, data de movimentação, etapa/localização, situação e autores/requerentes adicionais |
| Sessões e atas | [Consulta de sessão][5] e [atas][6] | Fontes oficiais para consulta; não foram convertidas em totais de presença ou voto nominal |

O CSV foi baixado pela função de exportação da aplicação Scriptcase. O procedimento abre a consulta individual, envia o formulário de exportação CSV e recupera o arquivo temporário retornado pelo sistema. O script reproduzível `scripts/download_official_proposals.py` registra esse fluxo, sem credenciais. Não foi identificada uma API pública documentada.

## Arquivos baixados

Esta cópia do repositório preserva o CSV original e os índices derivados necessários para a interface. O diretório, as consultas de frequência e produtividade, as sessões e as atas são acessados por links às fontes oficiais; páginas HTML de terceiros não são hospedadas neste repositório.

O CSV original contém 31.977 registros de dados e 31.977 números de proposição distintos. Ementas com quebras de linha fazem o arquivo ter mais linhas físicas que registros. O arquivo cobre vários anos. O índice do site inclui apenas matérias de 2025 e 2026 cujo campo “Autor” pode ser associado por nome ou variação explícita a um dos 43 nomes do diretório. O índice não tenta atribuir coautoria usando a coluna “Autor/Requerente/Vistas/Outros”.

## Divergência entre as consultas de proposições

O número de registros do CSV filtrado pelo ano e o total do resumo anual oficial não coincidem:

| Ano | CSV individual | Resumo anual oficial | Diferença CSV menos resumo | Matérias associadas aos nomes do diretório |
|---|---:|---:|---:|---:|
| 2025 | 2.039 | 2.037 | +2 | 1.767, em 41 nomes |
| 2026 | 1.751 | 1.750 | +1 | 1.428, em 41 nomes |

Cada total está preservado na interface com seu próprio link oficial. A causa da diferença não foi identificada. Por isso, o site não combina os números nem substitui um pelo outro. Dentro do CSV, não foram encontrados números de proposição duplicados nesses dois anos.

## Associação de autoria ao diretório

O índice considera a coluna “Autor” como autoria principal. Variações explícitas de nome são registradas no script, por exemplo “Professor Hamilton” associado a Hamilton Assis. Não há associação por partido, notícia ou semelhança presumida. Se não houver linha associável naquele ano, o site mostra “sem linha associada”; não transforma esse estado em zero.

O CSV contém autores que não fazem parte do diretório atual, incluindo órgãos e outros nomes. Esses registros ficam preservados no arquivo original, mas não são apresentados como matérias dos 43 vereadores atuais.

## Regra de classificação

Cada registro recebe exatamente um grupo, sempre na mesma ordem:

1. **Homenagens:** a ementa contém termos como parabéns, pesar, título de cidadão, denominação/nome de rua, data comemorativa, homenagem, aplauso ou reconhecimento. Esta regra tem prioridade, inclusive sobre código de projeto de lei.
2. **Propostas de lei:** código oficial PLE, PLC, PDL ou PEL, quando a regra de homenagem não se aplica.
3. **Perguntas e cobranças:** ementa contém termos explícitos de pedido de informação, esclarecimento, fiscalização, convocação ou prestação de contas.
4. **Pedidos de melhoria nos bairros:** matéria do tipo oficial PIN cuja ementa também contém termo do dicionário fixo de serviços, obras ou equipamentos públicos.
5. **Outros:** demais registros.

A interface mostra o motivo aplicado a cada item. Essa é uma classificação automática por código e palavras; não é uma categoria oficial da Câmara. O significado completo de todos os códigos ainda não foi confirmado por uma legenda oficial acessível.

## Busca por local e repetições

A coluna chamada “Localização” no CSV descreve a etapa de tramitação, como o setor de protocolo legislativo. Ela não informa rua ou bairro. A busca do site procura o texto digitado na ementa, sem mapa, geocodificação ou sinônimos. Um resultado indica que a expressão aparece na ementa; não confirma endereço físico.

Uma recorrência só aparece se duas ou mais matérias encontradas estiverem no grupo “Pedidos de melhoria nos bairros” e compartilharem uma família de serviço identificada por dicionário fixo de palavras. O site mostra os números das matérias, autores e a data “Movimentado”, que não é necessariamente a data do pedido. O aviso exibido é: “Pedido repetido não prova que a Prefeitura ignorou.”

## Presença, votos e comparação

A Câmara publica um relatório de frequência, uma consulta de sessões e atas. Nesta versão não foi calculada presença por vereador e sessão, nem comparada com uma segunda série oficial. Também não foi extraída uma base completa de votos nominais. Não se afirma que fontes batem ou divergem; a comparação solicitada permanece pendente.

## Estimativas e pontos não confirmados

Nenhum número estimado é apresentado. Permanecem não confirmados: presença por vereador, votos nominais, causa da diferença entre o CSV e o resumo anual, endereços físicos quando a ementa não os nomeia claramente, e pedidos que usem termos diferentes da busca digitada. A cópia dos dados representa a consulta feita em 11/12/2026; a Câmara pode atualizar as páginas depois dessa data.

O projeto continua em prévia. Não foi publicado.

## Referências

[1]: https://www.cms.ba.gov.br/vereadores "Vereadores - 20ª Legislatura 2025–2028"
[2]: http://45.4.247.157/leg/salvador/LEG_SYS_frequencia/ "Consulta Frequência"
[3]: http://45.4.247.157/leg/salvador/LEG_SYS_produtividade_parlamentar_proposicao/ "Consulta Produtividade Parlamentar de Proposição"
[4]: https://cmsalvador.sys.inf.br/cl/prop_interna/ "Acompanhamento individual de proposições"
[5]: http://45.4.247.157/leg/salvador/consulta.html "Consultas e Transparência"
[6]: http://45.4.247.157/leg/salvador/LEG_SYS_sessao_ata/ "Consulta Sessão Plenária"
