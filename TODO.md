# Entregas — Vereador de Salvador

- [x] **Diretório oficial:** mostrar os 43 nomes e partidos da legislatura 2025–2028, com link para a Câmara.
- [x] **Exportação oficial:** baixar e preservar o CSV original da consulta individual de proposições, com URL, data, colunas e método registrados. O arquivo contém 31.977 registros de vários anos.
- [x] **Propostas individuais por vereador:** criar índice das matérias de 2025 e 2026 pela autoria principal da coluna “Autor”, associando apenas nomes/variações identificáveis no diretório. Mostrar ementa, número, autor, data de movimentação e situação, com link à consulta oficial.
- [x] **Grupos de propostas:** aplicar uma regra determinística única a todos os itens nos grupos pedidos de melhoria nos bairros, perguntas e cobranças, homenagens, propostas de lei e outros. Permitir abrir cada grupo e ler item por item; mostrar o motivo da classificação.
- [x] **Busca territorial em texto:** procurar o termo digitado na ementa, indicar que “Localização” no CSV é etapa de tramitação e não endereço. Não inferir local pela autoria, notícia ou mapa.
- [x] **Repetições:** agrupar dois ou mais registros encontrados para o mesmo termo e tipo de serviço reconhecido por palavras-chave, com números, autores e datas de movimentação. Mostrar exatamente: “Pedido repetido não prova que a Prefeitura ignorou.”
- [ ] **Presença e votos:** exibir somente depois de extrair e conferir valores por vereador. Até lá, mostrar que não há número confirmado e ligar às fontes oficiais.
- [ ] **Comparação oficial de presença:** comparar os cálculos com outra fonte da Câmara quando houver período e unidade comparáveis; registrar números que batem, divergências e causas. Se não for possível, declarar que a comparação não foi feita.
- [x] **Diferenças de proposições:** registrar que o CSV individual e o resumo anual oficial divergem em 2 matérias para 2025 e 1 para 2026; causa não identificada; manter os totais separados.
- [x] **Estimativas e pontos não confirmados:** documentar que não há estimativas publicadas e que presença, votos nominais, confirmação geográfica e diferença entre consultas permanecem não confirmados.
- [x] **Validação e publicação:** testes automatizados, filtros, busca, dados e build estático verificados; site publicado via GitHub Pages.
