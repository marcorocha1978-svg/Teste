# Vereador de Salvador — dados oficiais

Site estático de transparência cívica que organiza informações publicadas pela Câmara Municipal de Salvador. A interface mostra o diretório oficial, matérias individuais de 2025 e 2026, busca textual em ementas e regras de classificação explicáveis.

## Executar, testar e compilar

Requer Node.js e Python 3. Para reconstruir os índices a partir do CSV oficial arquivado, executar os testes e compilar os arquivos estáticos:

```bash
npm install
python3 scripts/build_proposals.py
python3 -m unittest discover -s tests -v
npm run build
npm run preview
```

O build de produção é gravado em `docs/`. Essa pasta foi preparada como origem estática do GitHub Pages na branch `main`.

## Dados e limites

- O CSV original da consulta oficial foi obtido em 11/12/2026; os índices da interface cobrem somente 2025 e 2026.
- O CSV individual e o resumo anual da Câmara divergem em 2 registros para 2025 e 1 para 2026; a causa não foi identificada, e os totais permanecem separados.
- Esta versão não calcula presença por vereador nem votos nominais. A busca textual não confirma endereços, e as categorias são classificações automáticas, não categorias oficiais.
- As fontes, critérios, método de associação de autoria e demais limitações estão descritos em [AUDITORIA.md](AUDITORIA.md).

## Fontes principais

- [Diretório oficial da Câmara](https://www.cms.ba.gov.br/vereadores)
- [Acompanhamento individual de proposições](https://cmsalvador.sys.inf.br/cl/prop_interna/)
- [Resumo de produtividade parlamentar](http://45.4.247.157/leg/salvador/LEG_SYS_produtividade_parlamentar_proposicao/)
- [Consulta de frequência](http://45.4.247.157/leg/salvador/LEG_SYS_frequencia/)
