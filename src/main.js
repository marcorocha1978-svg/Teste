import roster from '../public/data/vereadores.json';
import index from '../public/data/propostas-index.json';
import './styles.css';

const sources = {
  roster: 'https://www.cms.ba.gov.br/vereadores',
  attendance: 'http://45.4.247.157/leg/salvador/LEG_SYS_frequencia/',
  productivity: 'http://45.4.247.157/leg/salvador/LEG_SYS_produtividade_parlamentar_proposicao/',
  individual: 'https://cmsalvador.sys.inf.br/cl/prop_interna/',
  minutes: 'http://45.4.247.157/leg/salvador/LEG_SYS_sessao_ata/',
  sessionQuery: 'http://45.4.247.157/leg/salvador/consulta.html'
};

const categories = [
  {title:'Pedidos de melhoria nos bairros', description:'Indicações oficiais do tipo PIN cuja ementa também contém ao menos um termo do dicionário de serviços, obras ou equipamentos públicos. O local pode não estar identificado.'},
  {title:'Perguntas e cobranças', description:'Ementas com termos explícitos de pedido de informação, esclarecimento, fiscalização, convocação ou prestação de contas.'},
  {title:'Homenagens', description:'Ementas que mencionam parabéns, pesar, título de cidadão, denominação ou nome de rua, homenagem, data comemorativa, aplauso ou reconhecimento.'},
  {title:'Propostas de lei', description:'Matérias cujo código oficial é PLE, PLC, PDL ou PEL, exceto quando a regra de homenagem se aplica primeiro.'},
  {title:'Outros', description:'Demais matérias e ementas em que as regras anteriores não identificam um dos quatro grupos.'}
];

const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const link = (url, label, cls='source-link') => `<a class="${cls}" href="${url}" target="_blank" rel="noopener noreferrer">${label}<span aria-hidden="true"> ↗</span></a>`;
const countLink = (count, url=sources.individual) => link(url, `<strong>${Number(count).toLocaleString('pt-BR')}</strong>`, 'number-source');
const siteAsset = (path) => `${import.meta.env.BASE_URL}${path.replace(/^\/+/, '')}`;
const cache = new Map();
let activeTab = 'representantes';
let searchName = '';
let queryPlace = '';
let queryResults = null;
let queryMessage = '';
let selectedMember = null;
let selectedYear = '2026';
let loadingYear = null;

function normalize(value) {
  return String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR').replace(/[^a-z0-9]+/g, ' ').trim();
}

async function loadYear(year) {
  const key = String(year);
  if (cache.has(key)) return cache.get(key);
  if (loadingYear === key) return [];
  loadingYear = key;
  try {
    const response = await fetch(siteAsset(`data/proposicoes-${key}.json`));
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const result = await response.json();
    cache.set(key, result.records || []);
    return cache.get(key);
  } catch (error) {
    console.error('Falha ao carregar proposições oficiais', error);
    queryMessage = 'Não foi possível carregar o arquivo de dados nesta abertura. Tente novamente ou consulte a Câmara.';
    return [];
  } finally {
    loadingYear = null;
  }
}

async function loadSelectedYears() {
  const years = selectedYear === 'todos' ? ['2025', '2026'] : [selectedYear];
  return (await Promise.all(years.map(loadYear))).flat();
}

function yearPicker(id='year-select') {
  return `<label class="year-control" for="${id}"><span>Ano das propostas</span><select id="${id}" data-year-select><option value="2025" ${selectedYear==='2025'?'selected':''}>2025</option><option value="2026" ${selectedYear==='2026'?'selected':''}>2026</option><option value="todos" ${selectedYear==='todos'?'selected':''}>2025 e 2026</option></select></label>`;
}

function render() {
  const filtered = roster.members.filter((m) => `${m.name} ${m.party}`.toLocaleLowerCase('pt-BR').includes(searchName.toLocaleLowerCase('pt-BR')));
  document.querySelector('#app').innerHTML = `
    <header class="site-head">
      <a class="wordmark" href="#top" aria-label="Vereador de Salvador, início"><span class="mark">VS</span><span>Vereador <b>de Salvador</b></span></a>
      <div class="source-badge">Dados oficiais, sem notas</div>
    </header>
    <main id="top">
      <section class="intro">
        <p class="eyebrow">A Câmara Municipal, em linguagem simples</p>
        <h1>O que os vereadores<br class="desktop-break"> apresentam e como atuam</h1>
        <p class="lede">Veja propostas individuais da legislatura atual. Presença e votos ainda não têm números conferidos nesta versão.</p>
        <div class="intro-meta"><span>Legislatura 2025–2028</span><span>Dados consultados em 11 dez. 2026</span></div>
      </section>
      <nav class="tabs" aria-label="Seções do site">
        <button data-tab="representantes" class="tab ${activeTab==='representantes'?'active':''}">Vereadores</button>
        <button data-tab="busca" class="tab ${activeTab==='busca'?'active':''}">Buscar bairro ou rua</button>
        <button data-tab="metodo" class="tab ${activeTab==='metodo'?'active':''}">Como organizamos</button>
      </nav>
      ${activeTab==='representantes' ? renderRepresentatives(filtered) : activeTab==='busca' ? renderSearch() : renderMethod()}
    </main>
    <footer>
      <p>Este site organiza dados publicados pela Câmara. Não mede desempenho e não atribui notas.</p>
      <p>Fontes: ${link(sources.roster,'diretório oficial')} · ${link(sources.individual,'proposições individuais')} · ${link(sources.productivity,'resumo anual')} · ${link(sources.attendance,'frequência')} · ${link(sources.minutes,'atas das sessões')}</p>
      <details class="download-details"><summary>Arquivo oficial consultado</summary><p>O CSV integral foi exportado da consulta individual oficial em 11/12/2026. Ele contém matérias de vários anos; o índice deste site usa apenas 2025 e 2026 e autores associados ao diretório atual.</p><p>${link(siteAsset('sources/proposicoes-oficiais-2026-12-11.csv'),'Baixar CSV oficial integral')} · ${link(sources.roster,'Diretório oficial atualizado')} · ${link(sources.attendance,'Frequência oficial')} · ${link(sources.productivity,'Resumo da produção oficial')} · ${link(sources.minutes,'Atas das sessões')}</p></details>
      <p class="fineprint">A exportação e o índice local são cópias consultadas em 11/12/2026. Para conferir a movimentação mais recente, abra a fonte oficial.</p>
    </footer>`;

  document.querySelectorAll('[data-tab]').forEach((button) => button.addEventListener('click', () => { activeTab = button.dataset.tab; selectedMember = null; render(); }));
  const nameInput = document.querySelector('#name-search');
  if (nameInput) nameInput.addEventListener('input', (event) => { searchName = event.target.value; const cursor = event.target.selectionStart; render(); const next = document.querySelector('#name-search'); next.focus(); next.setSelectionRange(cursor, cursor); });
  document.querySelectorAll('[data-member]').forEach((button) => button.addEventListener('click', async () => {
    selectedMember = selectedMember === button.dataset.member ? null : button.dataset.member;
    const current = selectedMember;
    render();
    if (current) { await loadSelectedYears(); if (selectedMember === current) render(); }
  }));
  document.querySelectorAll('[data-year-select]').forEach((select) => select.addEventListener('change', async (event) => {
    selectedYear = event.target.value; queryResults = null; queryMessage = ''; render();
    if (activeTab === 'representantes' && selectedMember) { const current = selectedMember; await loadSelectedYears(); if (selectedMember === current) render(); }
  }));
  document.querySelector('#place-form')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    queryPlace = document.querySelector('#place-search').value.trim();
    if (queryPlace.length < 3) { queryResults = []; queryMessage = 'Digite ao menos 3 caracteres.'; render(); return; }
    queryResults = null; queryMessage = 'Buscando no texto oficial das ementas…'; render();
    const records = await loadSelectedYears();
    const term = normalize(queryPlace);
    queryResults = records.filter((item) => normalize(item.title).includes(term)).sort((a,b) => (b.movementDate||'').localeCompare(a.movementDate||''));
    queryMessage = '';
    render();
  });
  document.querySelector('#clear-place')?.addEventListener('click', () => { queryPlace=''; queryResults=null; queryMessage=''; render(); document.querySelector('#place-search')?.focus(); });
}

function renderRepresentatives(filtered) {
  const yearKeys = selectedYear === 'todos' ? ['2025','2026'] : [selectedYear];
  const summaries = ['2025','2026'].map((year) => index.years[year]);
  return `<section class="section-wrap">
    <div class="section-heading"><div><p class="eyebrow">Diretório oficial</p><h2>${link(sources.roster,`<strong>${roster.members.length}</strong> vereadores na lista oficial`,'number-source')}</h2><p>Nome e partido conforme a Câmara. Abra um nome para consultar as matérias individualizadas.</p></div><label class="search-box"><span>Buscar vereador</span><input id="name-search" type="search" placeholder="Nome ou partido" value="${esc(searchName)}"></label></div>
    <div class="period-bar">${yearPicker()}<p>Consulta individual do período: em 2025, ${countLink(summaries.find(s=>s.year===2025)?.exportRows||0)} matérias exportadas; o resumo anual mostra ${countLink(summaries.find(s=>s.year===2025)?.officialProductivityReportTotal||0,sources.productivity)}. Em 2026, ${countLink(summaries.find(s=>s.year===2026)?.exportRows||0)} matérias exportadas; o resumo anual mostra ${countLink(summaries.find(s=>s.year===2026)?.officialProductivityReportTotal||0,sources.productivity)}. As diferenças entre as consultas oficiais não foram reconciliadas.</p></div>
    <div class="source-note"><strong>O que os números contam:</strong> matérias no arquivo CSV individual, associadas pelo campo “Autor” a um nome do diretório. O arquivo tem outros anos e autores externos; neste site, a lista por vereador cobre 2025 e 2026. Linha ausente significa “sem autoria associada neste recorte”, não zero.</div>
    <div class="member-list">${filtered.map(m=>{
      const totals = yearKeys.map(year => ({year, data:index.years[year].members[m.name]}));
      const totalHtml = totals.map(({year,data}) => `<span>${year}: ${data?.matched ? `${countLink(data.count)} matérias` : '<span class="unconfirmed">sem linha associada</span>'}</span>`).join('');
      return `<article class="member-card"><button class="member-open" data-member="${esc(m.name)}" aria-expanded="${selectedMember===m.name}"><span class="avatar" aria-hidden="true">${esc(m.name.split(' ').map(x=>x[0]).slice(0,2).join(''))}</span><span class="member-name"><strong>${esc(m.name)}</strong><small>${esc(m.party)}</small></span><span class="chevron" aria-hidden="true">${selectedMember===m.name?'−':'+'}</span></button><div class="member-sources">${totalHtml}<span>Presença: ${link(sources.attendance,'fonte oficial')}</span><span>Votos: ${link(sources.minutes,'atas e sessões')}</span></div>${selectedMember===m.name ? renderMemberDetail(m.name,yearKeys) : ''}</article>`;
    }).join('') || '<p class="empty">Nenhum vereador encontrado com esse nome ou partido.</p>'}</div>
    <p class="data-note">O CSV é um retrato consultado em 11/12/2026. A Câmara pode atualizar a consulta depois dessa data. ${link(sources.individual,'Abrir consulta individual oficial')}</p>
  </section>`;
}

function renderMemberDetail(name, years) {
  const records = years.flatMap(year => (cache.get(year)||[]).filter(item => item.member === name));
  const summaries = years.map(year => ({year, data:index.years[year].members[name]}));
  const hasAny = records.length > 0;
  const groups = categories.map((category, n) => {
    const matching = records.filter(item => item.category === category.title);
    const officialCount = summaries.reduce((sum, entry) => sum + (entry.data?.categories?.[category.title] || 0), 0);
    const countHtml = officialCount ? countLink(officialCount) : 'sem linha associada';
    return `<details class="category"><summary><span class="category-number">0${n+1}</span><span>${esc(category.title)}</span><span class="category-count">${countHtml}</span></summary><p>${esc(category.description)}</p>${matching.length ? `<div class="proposal-list">${matching.map(proposalCard).join('')}</div>` : `<p class="category-status">${hasAny ? 'Nenhuma matéria associada a este grupo nesse recorte.' : 'Não há matéria associada ao nome neste recorte.'}</p>`}</details>`;
  }).join('');
  return `<div class="member-detail" id="member-detail"><h3>Propostas e matérias de ${esc(name)}</h3><div class="detail-tools">${yearPicker('year-select-member')}<p>Autoria principal conforme a coluna “Autor” da exportação individual.</p></div>${years.map(year=>{const d=index.years[year].members[name];return `<p>${year}: ${d?.matched ? `${countLink(d.count)} matérias associadas.` : 'Sem linha de autoria associada no arquivo consultado.'}</p>`}).join('')}<div class="category-list">${groups}</div><div class="unavailable-grid"><div><strong>Presença</strong><p>Sem total individual conferido nesta versão. ${link(sources.attendance,'Abrir frequência oficial')}</p></div><div><strong>Votos</strong><p>Sem série de votações nominais conferida nesta versão. ${link(sources.sessionQuery,'Abrir consulta de sessões')}</p></div></div></div>`;
}

function proposalCard(item) {
  const date = item.movementDate ? `Movimentada em ${esc(item.movementDate)}` : 'Data de movimentação não preenchida';
  return `<article class="proposal-record"><h4>${link(item.source,esc(item.number),'proposal-number')} <span>· ${esc(item.category)}</span></h4><p class="proposal-title">${esc(item.title || 'Ementa não preenchida no arquivo')}</p><p class="proposal-meta">Autor oficial: ${esc(item.authorOriginal)} · ${date} · Situação: ${esc(item.status || 'não informada')}</p><p class="proposal-meta">${link(item.source,'Conferir na Câmara')}</p><details class="classification-explain"><summary>Como foi classificada</summary><p>${esc(item.classificationBasis)}</p></details></article>`;
}

function renderSearch() {
  const content = queryResults === null ? '' : queryResults.length ? `<p class="results-count">${countLink(queryResults.length)} matérias de vereadores do diretório mencionam “${esc(queryPlace)}” na ementa. A busca não confirma que a matéria trate de um endereço físico.</p><div class="proposal-list">${queryResults.map(proposalCard).join('')}</div>` : `<div class="empty-state"><h3>Nenhuma ementa encontrada para “${esc(queryPlace)}”</h3><p>A consulta procura o texto digitado. Ela não confirma que nenhum pedido tenha sido feito em outros termos.</p></div>`;
  const repeated = (queryResults||[]).filter(item=>item.category==='Pedidos de melhoria nos bairros'&&item.requestType).reduce((groups,item)=>{(groups[item.requestType] ||= []).push(item);return groups;},{});
  const repeatedGroups = Object.entries(repeated).filter(([,items])=>new Set(items.map(item=>item.number)).size>1);
  const repeatHtml = repeatedGroups.length ? `<div class="repeat-list">${repeatedGroups.map(([type,items])=>`<article><h3>${esc(type)}: ${countLink(new Set(items.map(item=>item.number)).size)} matérias citam “${esc(queryPlace)}”</h3><ul>${items.map(item=>`<li>${link(item.source,esc(item.number),'proposal-number')} — ${esc(item.authorOriginal)} — data de movimentação ${esc(item.movementDate||'não informada')}</li>`).join('')}</ul></article>`).join('')}</div>` : '<p class="category-status">Ainda não há dois registros com o mesmo grupo de serviço identificado pela regra de palavras.</p>';
  return `<section class="section-wrap narrow"><p class="eyebrow">Busca textual em matérias oficiais</p><h2>O que a Câmara menciona para este lugar?</h2><p>Digite o nome de um bairro ou rua. A busca procura a expressão na ementa das propostas de vereadores do diretório oficial.</p>${yearPicker()}<form class="place-search" id="place-form"><label for="place-search">Bairro ou rua</label><div><input id="place-search" type="search" placeholder="Ex.: Liberdade ou Rua Chile" value="${esc(queryPlace)}"><button type="submit">Buscar</button><button type="button" id="clear-place">Limpar</button></div></form><p class="source-note"><strong>Limite da busca:</strong> o campo “Localização” no CSV é a etapa de tramitação, não um endereço. O resultado aparece quando a frase digitada está escrita na ementa. Não usamos mapa nem inferimos local por autoria.</p>${queryMessage ? `<p class="query-message" role="status">${esc(queryMessage)}</p>` : ''}${content}<aside class="repeat-warning"><strong>Sobre pedidos repetidos</strong><p>Quando dois ou mais registros encontrados pertencem ao grupo “Pedidos de melhoria nos bairros” e citam a mesma expressão digitada, o site agrupa por tipo de serviço identificado por palavras-chave e mostra números, autores e datas de movimentação. ${link(sources.individual,'Cada matéria pode ser conferida na fonte oficial')}.</p><p>Pedido repetido não prova que a Prefeitura ignorou.</p>${repeatHtml}</aside></section>`;
}

function renderMethod() {
  return `<section class="section-wrap narrow"><p class="eyebrow">Regra igual para todos</p><h2>Como organizamos as matérias</h2><p>Usamos o tipo e a ementa da exportação oficial. Cada matéria recebe um único grupo, na ordem abaixo. As regras são automáticas e iguais para os vereadores.</p>
    <div class="category-list">${categories.map((c,i)=>`<details class="category"><summary><span class="category-number">0${i+1}</span><span>${esc(c.title)}</span></summary><p>${esc(c.description)}</p><p class="category-status">A explicação específica de cada item aparece junto à ementa.</p></details>`).join('')}</div>
    <h3>Busca por bairro ou rua</h3><p>A expressão digitada é procurada na ementa, ignorando diferenças entre maiúsculas, minúsculas e acentos. O campo oficial “Localização” significa etapa de tramitação. Por isso, ele não é usado para localizar rua ou bairro. A busca não encontra sinônimos nem variações que não estejam escritos no texto.</p>
    <h3>Pedidos repetidos</h3><p>O grupo aparece quando ao menos duas ementas de “Pedidos de melhoria nos bairros” mencionam a mesma expressão digitada e compartilham uma família de serviço reconhecida por palavras-chave. A contagem usa números de proposição únicos. A data exibida é “Movimentado” no CSV, não necessariamente a data do pedido.</p><p><strong>Pedido repetido não prova que a Prefeitura ignorou.</strong></p>
    <h3>Totais e diferenças entre relatórios</h3><p>Em 2025, o CSV individual tem ${countLink(index.years['2025'].exportRows)} registros e o resumo anual da Câmara mostra ${countLink(index.years['2025'].officialProductivityReportTotal,sources.productivity)}. Em 2026, o CSV individual tem ${countLink(index.years['2026'].exportRows)} e o resumo anual mostra ${countLink(index.years['2026'].officialProductivityReportTotal,sources.productivity)}. As consultas oficiais diferem em 2 registros em 2025 e 1 em 2026. A causa não foi identificada; os totais não foram combinados.</p>
    <h3>Presença e votos</h3><p>A Câmara publica frequência, consultas de sessões e atas. Ainda não foi feita uma comparação de presenças por vereador, sessão e período entre duas fontes oficiais. Por isso, esta versão não apresenta presença calculada nem número de votos nominais.</p>
    <div class="source-grid"><div><strong>Dados consultados</strong><p>Diretório oficial com ${link(sources.roster,`${roster.members.length} vereadores`)}. CSV de proposições consultado em 11/12/2026. Índice do site limitado a 2025 e 2026.</p></div><div><strong>Diferenças não resolvidas</strong><p>Contagem anual do CSV versus resumo oficial. Motivo não identificado. A autoria principal é a coluna “Autor”; coautoria não foi inferida.</p></div><div><strong>Não confirmado</strong><p>Presença por vereador, votos nominais, endereço físico em cada ementa e resultados fora do texto literal buscado. Nenhum número estimado é apresentado.</p></div></div>
    <h3>Fontes oficiais</h3><ul class="source-list"><li>${link(sources.roster,'Diretório de vereadores — legislatura 2025–2028')}</li><li>${link(sources.individual,'Acompanhamento individual de proposições')}</li><li>${link(sources.productivity,'Resumo da produção legislativa')}</li><li>${link(sources.attendance,'Frequência de vereadores')}</li><li>${link(sources.minutes,'Sessões e atas')}</li><li>${link(sources.sessionQuery,'Consulta de sessão plenária')}</li></ul>
    <p class="data-note">Exportação CSV: ${link(siteAsset('sources/proposicoes-oficiais-2026-12-11.csv'),'baixar arquivo original consultado')}.</p>
  </section>`;
}

render();
