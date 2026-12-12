const DB_KEY = "skj-hub-premium-v1";
const defaultPrices = [
  {name:"Íman personalizado",eur:5},{name:"Photocard",eur:4},{name:"Chaveiro",eur:7},
  {name:"Kit de festa",eur:18},{name:"Topper personalizado",eur:8},{name:"Molde / design",eur:6},
];
const modules = [
  { section: "VISÃO GERAL", items: [
    ["inicio", "Início", "⌂"],
    ["encomendas", "Encomendas", "▧"],
    ["calendario", "Calendário", "▦"],
    ["clientes", "Clientes", "♙"],
  ]},
  { section: "O TEU NEGÓCIO", items: [
    ["stock", "Stock", "▤"],
    ["fornecedores", "Fornecedores", "♧"],
    ["precario", "Preçário", "€"],
    ["orcamentos", "Orçamentos", "◉"],
    ["pagamentos", "Pagamentos", "↔"],
    ["despesas", "Custos e despesas", "⌁"],
    ["relatorios", "Relatórios", "▥"],
  ]},
  { section: "ESTÚDIO CRIATIVO", items: [
    ["moldes", "Editor de moldes", "✳"],
    ["mockups", "Gerador de mockups", "◌"],
    ["canva", "Moldes para Canva", "▱"],
    ["ia", "Estúdio de IA", "✧"],
    ["photocard", "Photocard & Polaroid", "▧"],
    ["biblioteca", "Biblioteca de imagens", "▣"],
    ["kits", "Kits criativos", "✿"],
    ["etiquetas", "Gerador de etiquetas", "▱"],
  ]},
  { section: "CRESCIMENTO", items: [
    ["instagram", "Planeador Instagram", "◎"],
    ["formacao", "Área de formação", "✎"],
  ]},
];
const cards = {
  encomendas: ["▧", "Encomendas", "Acompanha pedidos, estados, prazos e valores num só lugar."],
  clientes: ["♙", "Clientes", "Mantém os contactos e o histórico dos teus clientes organizados."],
  moldes: ["✳", "Estúdio de moldes", "Cria peças redondas, quadradas e rectangulares prontas a imprimir."],
  stock: ["▤", "Stock", "Controla materiais, quantidades disponíveis e níveis mínimos."],
  orcamentos: ["◉", "Calculadora de orçamentos", "Calcula custos e prepara um preço para cada encomenda."],
  relatorios: ["▥", "Relatórios mensais", "Consulta receitas, despesas e resultado do atelier."],
};
const schema = {
  encomendas: {
    title: "Encomendas", singular: "encomenda", fields: [
      ["cliente","Cliente"],["produto","Produto"],["prazo","Data de entrega","date"],
      ["estado","Estado","select",["Pendente","Em produção","Pronta","Entregue"]],
      ["valor","Valor (€)","number"],["pago","Pago (€)","number"],
    ], columns: ["cliente","produto","prazo","estado","valor","pago"],
  },
  clientes: { title:"Clientes", singular:"cliente", fields:[["nome","Nome"],["telefone","Telefone"],["email","Email"],["notas","Notas"]], columns:["nome","telefone","email","notas"] },
  stock: { title:"Stock", singular:"artigo", fields:[["artigo","Artigo"],["quantidade","Quantidade","number"],["minimo","Stock mínimo","number"],["custo","Custo unitário (€)","number"]], columns:["artigo","quantidade","minimo","custo"] },
  fornecedores: { title:"Fornecedores", singular:"fornecedor", fields:[["nome","Nome"],["contacto","Contacto"],["categoria","Categoria"],["notas","Notas"]], columns:["nome","contacto","categoria","notas"] },
  despesas: { title:"Custos e despesas", singular:"despesa", fields:[["descricao","Descrição"],["valor","Valor (€)","number"],["data","Data","date"],["categoria","Categoria"]], columns:["descricao","valor","data","categoria"] },
  instagram: { title:"Planeador Instagram", singular:"publicação", fields:[["campanha","Campanha / tema"],["data","Data","date"],["legenda","Legenda"],["estado","Estado","select",["Ideia","Preparação","Agendada","Publicada"]]], columns:["campanha","data","legenda","estado"] },
  formacao: { title:"Área de formação", singular:"nota de formação", fields:[["titulo","Título"],["categoria","Categoria"],["notas","Apontamentos"]], columns:["titulo","categoria","notas"] },
};
let db = loadDb();
let activePage = "inicio";
let toastTimer;
let designImage = null;
let designImageData = "";
let designShape = "redondo";

function loadDb() {
  try {
    const stored = JSON.parse(localStorage.getItem(DB_KEY) || "{}");
    return { ...stored, records: { ...(stored.records || {}) }, images: stored.images || [] };
  } catch (error) {
    console.error("Não foi possível ler os dados guardados.", error);
    return { records: {}, images: [] };
  }
}
function saveDb() {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
    const label = document.getElementById("sync-label");
    if (label) label.textContent = "Dados guardados neste dispositivo";
    return true;
  } catch (error) {
    console.error("Não foi possível guardar os dados.", error);
    showToast("Não foi possível guardar. O armazenamento pode estar cheio; exporta uma cópia.");
    return false;
  }
}
function rows(key) { return db.records[key] || []; }
function setRows(key, value) { db.records[key] = value; saveDb(); }
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[char]));
}
function euros(value) { return new Intl.NumberFormat("pt-PT",{style:"currency",currency:"EUR"}).format(Number(value)||0); }
function shortDate(value) {
  if (!value) return "—";
  const date = new Date(`${value}T12:00:00`);
  return Number.isNaN(date.valueOf()) ? escapeHtml(value) : new Intl.DateTimeFormat("pt-PT",{day:"2-digit",month:"short",year:"numeric"}).format(date);
}
function showToast(message) {
  const el = document.getElementById("toast");
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2800);
}
function navItem(page) { return modules.flatMap(group => group.items).find(item => item[0] === page); }
function navigate(page) {
  activePage = page;
  const item = navItem(page);
  document.getElementById("page-crumb").textContent = item ? item[1] : "Início";
  document.querySelectorAll(".nav-link[data-page]").forEach(link => link.classList.toggle("active", link.dataset.page === page));
  document.getElementById("sidebar").classList.remove("open");
  renderPage();
}
function renderNav() {
  const nav = document.getElementById("navigation");
  nav.innerHTML = modules.map(group => `<div class="nav-group"><div class="side-label">${group.section}</div>${group.items.map(([page,label,icon])=>`<button class="nav-link" data-page="${page}"><span class="nav-icon">${icon}</span>${label}</button>`).join("")}</div>`).join("");
}
function pageHead(title, description, button = "") {
  return `<div class="page-head"><div><div class="eyebrow">SKJ HUB PREMIUM</div><h1>${title}</h1><p>${description}</p></div>${button}</div>`;
}
function renderHome() {
  const orders = rows("encomendas");
  const due = orders.filter(order => order.estado !== "Entregue" && order.prazo).length;
  const income = orders.reduce((sum, order) => sum + (Number(order.pago) || 0), 0);
  return `${pageHead("O teu atelier, com mais leveza","Tudo o que precisas para criar, organizar e fazer crescer o teu negócio.")}<div class="welcome"><div><div class="eyebrow">BEM-VINDA AO TEU ESPAÇO</div><h1>Olá, criadora ✦</h1><p>As tuas ideias merecem um espaço bonito para acontecer.</p></div><button class="button" data-page="moldes">✳ &nbsp; Criar um molde</button></div>
  <div class="stats"><div class="stat"><div class="stat-label">Encomendas activas</div><div class="stat-value">${orders.filter(o=>o.estado!=="Entregue").length}</div><div class="stat-foot">pedidos em acompanhamento</div></div><div class="stat"><div class="stat-label">Próximas entregas</div><div class="stat-value">${due}</div><div class="stat-foot">com data definida</div></div><div class="stat"><div class="stat-label">Total recebido</div><div class="stat-value">${euros(income)}</div><div class="stat-foot">pagamentos registados</div></div><div class="stat"><div class="stat-label">Clientes</div><div class="stat-value">${rows("clientes").length}</div><div class="stat-foot">na tua lista de contactos</div></div></div>
  <h2 class="section-title">Acesso rápido</h2><div class="module-grid">${Object.entries(cards).map(([page,[icon,title,desc]])=>`<article class="module-card"><div class="module-icon">${icon}</div><h3>${title}</h3><p>${desc}</p><button class="open-link" data-page="${page}">Abrir ferramenta&nbsp; →</button></article>`).join("")}</div>
  <h2 class="section-title">O teu espaço de trabalho</h2><div class="module-grid">${modules.flatMap(g=>g.items).filter(([page])=>!Object.hasOwn(cards,page)&&page!=="inicio").map(([page,title,icon])=>`<article class="module-card"><div class="module-icon">${icon}</div><h3>${title}</h3><p>${moduleDescription(page)}</p><button class="open-link" data-page="${page}">Abrir ferramenta&nbsp; →</button></article>`).join("")}</div>
  <div class="notice" style="margin-top:20px"><strong>Privacidade e sincronização:</strong> esta versão gratuita guarda os teus dados apenas no navegador e dispositivo actual. Não introduzas dados sensíveis de clientes. Para autenticação privada real e sincronização entre dispositivos é necessária uma integração externa segura (por exemplo, Supabase), ainda não configurada.</div>`;
}
function moduleDescription(page) {
  return ({
    calendario:"Vê datas de entrega e organiza a tua agenda de produção.",
    fornecedores:"Guarda contactos úteis e categorias de fornecimento.",
    precario:"Consulta preços de referência em euros e kwanzas.",
    pagamentos:"Acompanha valores cobrados e pagamentos pendentes.",
    despesas:"Regista custos de produção e despesas do atelier.",
    mockups:"Pré-visualiza o teu design em formatos de produto.",
    canva:"Descarrega um molde SVG ou continua a criação no Canva.",
    ia:"Prepara instruções criativas para um serviço de IA externo.",
    photocard:"Cria cartões fotográficos e molduras estilo Polaroid.",
    biblioteca:"Guarda imagens no navegador para usar nos teus designs.",
    kits:"Descarrega conjuntos de moldes SVG prontos a personalizar.",
    etiquetas:"Cria e imprime etiquetas personalizadas.",
    instagram:"Planeia temas, legendas e datas para as tuas publicações.",
    formacao:"Organiza apontamentos e temas de aprendizagem.",
  })[page] || "Uma ferramenta útil para o teu atelier.";
}
function renderEntity(key) {
  const def = schema[key];
  const formFields = def.fields.map(([name,label,type="text",options]) => `<div class="field"><label for="field-${name}">${label}</label>${type==="select"?`<select id="field-${name}" name="${name}">${options.map(option=>`<option>${option}</option>`).join("")}</select>`:`<input id="field-${name}" name="${name}" type="${type}" ${type==="number"?'min="0" step="0.01"':''} ${name==="cliente"?'list="client-names"':''} ${["cliente","produto","nome","artigo","descricao","campanha","titulo","valor"].includes(name)?"required":""}>`}</div>`).join("");
  const clientList = key==="encomendas" ? `<datalist id="client-names">${rows("clientes").map(client=>`<option value="${escapeHtml(client.nome)}">`).join("")}</datalist>` : "";
  const list = rows(key);
  return `${pageHead(def.title,`Regista e acompanha ${def.singular === "publicação" ? "as tuas publicações" : `os teus ${def.title.toLowerCase()}`}.`,`<button class="button" data-scroll="record-form">＋ Adicionar</button>`)}
    <div class="panel"><h2>Adicionar ${def.singular}</h2><p class="panel-sub">Os campos ficam guardados neste navegador.</p><form id="record-form" data-record="${key}">${clientList}<div class="form-grid">${formFields}</div><div class="row" style="margin-top:14px"><button class="button small" type="submit">Guardar ${def.singular}</button></div></form></div>
    <div class="panel"><h2>Registos (${list.length})</h2><div class="table-wrap">${list.length ? `<table><thead><tr>${def.columns.map(column=>`<th>${escapeHtml(def.fields.find(field=>field[0]===column)?.[1]||column)}</th>`).join("")}<th></th></tr></thead><tbody>${list.map((record,index)=>`<tr>${def.columns.map(column=>`<td>${column==="prazo"||column==="data"?shortDate(record[column]):column==="valor"||column==="pago"||column==="custo"?euros(record[column]):column==="estado"?`<span class="tag">${escapeHtml(record[column])}</span>`:escapeHtml(record[column]||"—")}</td>`).join("")}<td><button class="delete-btn" data-delete="${key}" data-index="${index}" aria-label="Apagar registo">×</button></td></tr>`).join("")}</tbody></table>`:`<div class="empty">Ainda não há registos. Adiciona o primeiro acima.</div>`}</div></div>`;
}
function renderCalendar() {
  const upcoming = rows("encomendas").filter(order=>order.prazo&&order.estado!=="Entregue").sort((a,b)=>a.prazo.localeCompare(b.prazo));
  return `${pageHead("Calendário de entregas","As próximas datas importantes das tuas encomendas.")}<div class="panel"><h2>Agenda</h2><p class="panel-sub">As datas vêm das encomendas registadas.</p>${upcoming.length?`<div class="calendar-list">${upcoming.map(order=>`<div class="calendar-item"><span><strong>${escapeHtml(order.cliente)}</strong> · ${escapeHtml(order.produto)} <span class="tag">${escapeHtml(order.estado)}</span></span><time>${shortDate(order.prazo)}</time></div>`).join("")}</div>`:`<div class="empty">Ainda não há entregas agendadas. Adiciona uma data numa encomenda.</div>`}</div>`;
}
function renderPrices() {
  return `${pageHead("Preçário","Preços indicativos. Personaliza os valores conforme os teus custos e mercado.")}<div class="notice">Valores de exemplo para edição e referência — não são preços recomendados. A conversão para kwanzas é indicativa; confirma sempre a taxa de câmbio actual.</div><div class="panel"><div class="toolbar"><label for="rate">Taxa de câmbio: 1 € =</label><input id="rate" type="number" min="0" step="1" value="${escapeHtml(db.exchangeRate||950)}" aria-label="Taxa de câmbio EUR para AOA"><span>AOA</span><button class="button small" data-action="save-rate">Guardar taxa</button></div><div class="price-list">${(db.prices||defaultPrices).map((price,index)=>`<div class="price-box"><strong>${escapeHtml(price.name)}</strong><span>${euros(price.eur)} &nbsp;·&nbsp; ${new Intl.NumberFormat("pt-PT").format(Math.round(price.eur*(db.exchangeRate||950)))} AOA</span><button class="delete-btn" data-price-delete="${index}" style="float:right">×</button></div>`).join("")}</div><form id="price-form" class="row" style="margin-top:17px"><input name="name" placeholder="Novo produto" required><input name="eur" type="number" min="0" step=".01" placeholder="Preço (€)" required><button class="button small">Adicionar ao preçário</button></form></div>`;
}
function renderQuote() {
  return `${pageHead("Calculadora de orçamentos","Estima o preço da encomenda com base nos teus custos.")}<div class="panel"><h2>Calcular orçamento</h2><p class="panel-sub">Insere os custos estimados e a margem que pretendes aplicar.</p><form id="quote-form" class="form-grid"><div class="field"><label for="materials">Materiais (€)</label><input id="materials" name="materials" type="number" min="0" step=".01" value="0"></div><div class="field"><label for="hours">Horas de trabalho</label><input id="hours" name="hours" type="number" min="0" step=".25" value="1"></div><div class="field"><label for="hourly">Valor por hora (€)</label><input id="hourly" name="hourly" type="number" min="0" step=".5" value="8"></div><div class="field"><label for="other">Outros custos (€)</label><input id="other" name="other" type="number" min="0" step=".01" value="0"></div><div class="field"><label for="margin">Margem (%)</label><input id="margin" name="margin" type="number" min="0" step="1" value="30"></div></form><div class="stat-row" style="margin-top:17px"><div class="stat"><div class="stat-label">Custo estimado</div><div class="stat-value" id="quote-cost">€ 8,00</div></div><div class="stat"><div class="stat-label">Preço sugerido</div><div class="stat-value" id="quote-price">€ 10,40</div></div></div><p class="panel-sub" style="margin:12px 0 0">Cálculo: (materiais + horas × valor/hora + outros custos) × (1 + margem). Ajusta o preço final à tua realidade.</p></div>`;
}
function monthOf(date) { return date && date.slice(0,7); }
function renderReports() {
  const current = new Date().toISOString().slice(0,7);
  const revenue = rows("encomendas").filter(o=>monthOf(o.dataPagamento)===current).reduce((sum,o)=>sum+(Number(o.pago)||0),0);
  const expenses = rows("despesas").filter(o=>monthOf(o.data)===current).reduce((sum,o)=>sum+(Number(o.valor)||0),0);
  const completed = rows("encomendas").filter(o=>monthOf(o.prazo)===current&&o.estado==="Entregue").length;
  return `${pageHead("Relatório mensal","Resumo do mês actual com base nos dados que registaste.")}<div class="notice">Os resultados reflectem apenas os registos guardados nesta aplicação. Regista datas e pagamentos para um resumo mais completo.</div><div class="stats"><div class="stat"><div class="stat-label">Recebido este mês</div><div class="stat-value">${euros(revenue)}</div><div class="stat-foot">pagamentos de encomendas</div></div><div class="stat"><div class="stat-label">Despesas este mês</div><div class="stat-value">${euros(expenses)}</div><div class="stat-foot">custos registados</div></div><div class="stat"><div class="stat-label">Resultado registado</div><div class="stat-value">${euros(revenue-expenses)}</div><div class="stat-foot">recebido menos despesas</div></div><div class="stat"><div class="stat-label">Entregues este mês</div><div class="stat-value">${completed}</div><div class="stat-foot">encomendas concluídas</div></div></div><div class="panel" style="margin-top:17px"><h2>${new Intl.DateTimeFormat("pt-PT",{month:"long",year:"numeric"}).format(new Date())}</h2><p class="panel-sub">Para adicionar dados, usa Encomendas e Custos e despesas.</p></div>`;
}
function renderPayments() {
  const orders=rows("encomendas");
  return `${pageHead("Controlo de pagamentos","Actualiza os valores pagos e consulta os montantes pendentes.")}<div class="notice">Regista primeiro as encomendas. Os pagamentos são associados aos valores definidos em cada encomenda.</div><div class="panel"><h2>Pagamentos por encomenda (${orders.length})</h2><div class="table-wrap">${orders.length?`<table><thead><tr><th>CLIENTE</th><th>PRODUTO</th><th>VALOR</th><th>PAGO</th><th>DATA DO PAGAMENTO</th><th>PENDENTE</th><th>ACTUALIZAR</th></tr></thead><tbody>${orders.map((order,index)=>`<tr><td>${escapeHtml(order.cliente)}</td><td>${escapeHtml(order.produto)}</td><td>${euros(order.valor)}</td><td><form class="payment-form row" data-index="${index}"><input aria-label="Valor pago" name="pago" type="number" min="0" step=".01" max="${Number(order.valor)||''}" value="${Number(order.pago)||0}" style="width:95px;padding:6px;border:1px solid var(--line);border-radius:6px"><input aria-label="Data do pagamento" name="dataPagamento" type="date" value="${escapeHtml(order.dataPagamento||"")}" style="width:132px;padding:6px;border:1px solid var(--line);border-radius:6px"></form></td><td>${shortDate(order.dataPagamento)}</td><td>${euros(Math.max(0,(Number(order.valor)||0)-(Number(order.pago)||0)))}</td><td><button class="button small" data-save-payment="${index}">Guardar</button></td></tr>`).join("")}</tbody></table>`:`<div class="empty">Ainda não há encomendas. Regista uma encomenda para acompanhar pagamentos.</div>`}</div></div>`;
}
function editorPanel(label="Editor de moldes") {
  return `${pageHead(label,"Desenha uma peça, adiciona texto ou uma imagem e exporta para impressão.")}<div class="notice"><strong>Impressão:</strong> o desenho é exportado em PNG/SVG. A impressão abre a caixa de impressão do navegador; escolhe A4 e ajusta a escala. Para guardar como PDF, selecciona «Guardar como PDF» no destino.</div><div class="tool-layout"><div class="panel"><h2>Personaliza o teu molde</h2><p class="panel-sub">Pré-visualização do desenho</p><div class="editor-controls"><div class="field"><label for="design-shape">Formato</label><select id="design-shape"><option value="redondo">Redondo</option><option value="quadrado">Quadrado</option><option value="retangular">Rectangular</option><option value="polaroid">Polaroid</option></select></div><div class="field"><label for="design-size">Medida</label><select id="design-size">${[28,32,44,55,58].map(mm=>`<option value="${mm}">${mm} mm</option>`).join("")}</select></div><div class="field"><label for="design-text">Texto</label><input id="design-text" maxlength="32" placeholder="Escreve uma mensagem"></div><div class="field"><label for="design-color">Cor do texto</label><input id="design-color" type="color" value="#ad7057"></div><div class="field"><label for="design-image">Fotografia (opcional)</label><input id="design-image" type="file" accept="image/*"></div><div class="row"><button class="button small" data-action="export-png">Descarregar PNG</button><button class="button small light" data-action="export-svg">Descarregar SVG</button><button class="button small outline" data-action="print">Imprimir / PDF</button></div></div></div><div class="panel print-panel"><div class="canvas-wrap"><canvas id="design-canvas" width="900" height="650" aria-label="Pré-visualização do molde"></canvas></div><p class="panel-sub" style="margin:12px 0 0">A imagem carregada é processada apenas no teu navegador. A medida seleccionada é indicada no molde.</p></div></div>`;
}
function renderMockups() {
  return `${pageHead("Gerador de mockups","Pré-visualiza um conceito simples com formato, texto e cor.")}<div class="tool-layout"><div class="panel"><h2>Personaliza o mockup</h2><div class="editor-controls"><div class="field"><label for="mock-shape">Formato</label><select id="mock-shape"><option value="round">Redondo</option><option value="square">Quadrado</option><option value="rect">Rectangular</option></select></div><div class="field"><label for="mock-text">Texto</label><input id="mock-text" maxlength="30" placeholder="A tua marca"></div><div class="field"><label for="mock-color">Cor</label><input id="mock-color" type="color" value="#ad7057"></div></div></div><div class="panel preview-stage"><div id="mock-preview" class="mockup">SKJ HUB</div></div></div><p class="panel-sub">Este é um mockup gráfico simples, não uma fotografia realista do produto.</p>`;
}
function renderCanva() {
  return `${pageHead("Moldes para Canva","Exporta um SVG que podes carregar no Canva como elemento.")}<div class="panel"><div class="integration"><strong>Como usar:</strong> descarrega o molde SVG abaixo e carrega-o no teu projecto Canva. O Canva é um serviço externo; esta aplicação não envia os teus dados para lá.</div><div class="form-grid" style="margin:18px 0"><div class="field"><label for="canva-format">Formato do molde</label><select id="canva-format"><option>Redondo</option><option>Quadrado</option><option>Rectangular</option></select></div><div class="field"><label for="canva-size">Medida</label><select id="canva-size">${[28,32,44,55,58].map(mm=>`<option>${mm} mm</option>`).join("")}</select></div></div><div class="row"><button class="button" data-action="canva-svg">Descarregar molde SVG</button><a class="button light" href="https://www.canva.com/" target="_blank" rel="noopener noreferrer">Abrir Canva ↗</a></div></div>`;
}
function renderAi() {
  return `${pageHead("Estúdio de inteligência artificial","Transforma uma ideia numa instrução pronta a usar.")}<div class="panel"><div class="integration"><strong>Integração externa necessária:</strong> a geração de imagens por IA não está activa. Não há serviço pago ligado a esta aplicação. Escreve um briefing, copia-o e utiliza-o num serviço à tua escolha.</div><div class="field" style="margin-top:18px"><label for="ai-idea">A tua ideia</label><textarea id="ai-idea" placeholder="Ex.: cria um padrão floral delicado para uma lembrança de baptizado em tons nude e marfim"></textarea></div><div class="field" style="margin-top:13px"><label for="ai-style">Estilo</label><select id="ai-style"><option>Elegante e minimalista</option><option>Romântico e floral</option><option>Divertido e colorido</option><option>Vintage e artesanal</option></select></div><div class="row" style="margin-top:14px"><button class="button" data-action="make-prompt">Preparar briefing</button><button class="button light" data-action="copy-prompt">Copiar texto</button></div><div class="field" style="margin-top:14px"><label for="ai-result">Briefing pronto a copiar</label><textarea id="ai-result" readonly placeholder="O teu briefing aparece aqui."></textarea></div></div>`;
}
function renderLibrary() {
  return `${pageHead("Biblioteca de imagens","Guarda imagens localmente para consultar enquanto crias.")}<div class="notice">As imagens ficam neste navegador e podem ocupar espaço. Exporta uma cópia de segurança regularmente.</div><div class="panel"><label class="button file-label">＋ Adicionar imagens<input id="library-upload" type="file" accept="image/*" multiple hidden></label><div class="price-list" style="margin-top:18px">${db.images.length?db.images.map((image,index)=>`<div class="price-box"><img class="image-thumb" src="${image.data}" alt="${escapeHtml(image.name)}"><strong style="margin-top:8px">${escapeHtml(image.name)}</strong><button class="delete-btn" data-image-delete="${index}" style="float:right">×</button></div>`).join(""):`<div class="empty">A biblioteca está vazia. Adiciona imagens do teu dispositivo.</div>`}</div></div>`;
}
function renderKits() {
  return `${pageHead("Kits criativos","Descarrega os moldes SVG do kit que queres personalizar.")}<div class="module-grid">${[{name:"Kit celebração",description:"Um selo redondo e uma etiqueta para oferecer.",items:["redondo","retangular"]},{name:"Kit photocard",description:"Molduras simples para recordar momentos.",items:["quadrado","retangular"]},{name:"Kit atelier",description:"Formas base para criar uma colecção personalizada.",items:["redondo","quadrado","retangular"]}].map((kit,index)=>`<article class="module-card"><div class="module-icon">✿</div><h3>${kit.name}</h3><p>${kit.description}</p><button class="open-link" data-kit="${index}">Descarregar kit&nbsp; →</button></article>`).join("")}</div>`;
}
function renderTraining() {
  return `<div class="notice">A área inclui um organizador de notas local. Cursos externos pagos não são activados nem incluídos.</div>${renderEntity("formacao")}`;
}
function renderPage() {
  const content = document.getElementById("content");
  if(activePage==="inicio") content.innerHTML=renderHome();
  else if(schema[activePage]) content.innerHTML=renderEntity(activePage);
  else if(activePage==="calendario") content.innerHTML=renderCalendar();
  else if(activePage==="precario") content.innerHTML=renderPrices();
  else if(activePage==="orcamentos") content.innerHTML=renderQuote();
  else if(activePage==="pagamentos") content.innerHTML=renderPayments();
  else if(activePage==="relatorios") content.innerHTML=renderReports();
  else if(activePage==="moldes"||activePage==="photocard"||activePage==="etiquetas") content.innerHTML=editorPanel(activePage==="etiquetas"?"Gerador de etiquetas":activePage==="photocard"?"Photocard & Polaroid":"Editor de moldes");
  else if(activePage==="mockups") content.innerHTML=renderMockups();
  else if(activePage==="canva") content.innerHTML=renderCanva();
  else if(activePage==="ia") content.innerHTML=renderAi();
  else if(activePage==="biblioteca") content.innerHTML=renderLibrary();
  else if(activePage==="kits") content.innerHTML=renderKits();
  else if(activePage==="instagram") content.innerHTML=renderEntity("instagram");
  else if(activePage==="formacao") content.innerHTML=renderTraining();
  if(["moldes","photocard","etiquetas"].includes(activePage)) {
    document.getElementById("design-shape").value = activePage==="photocard"?"polaroid":activePage==="etiquetas"?"retangular":designShape;
    designShape=document.getElementById("design-shape").value;
    drawDesign();
  }
  if(activePage==="orcamentos") updateQuote();
  if(activePage==="mockups") updateMockup();
}
function drawDesign() {
  const canvas=document.getElementById("design-canvas");
  if(!canvas) return;
  const ctx=canvas.getContext("2d");
  const size=Number(document.getElementById("design-size")?.value||44);
  const shape=document.getElementById("design-shape")?.value||designShape;
  designShape=shape;
  const text=document.getElementById("design-text")?.value||"";
  const color=document.getElementById("design-color")?.value||"#ad7057";
  ctx.clearRect(0,0,canvas.width,canvas.height);
  const width=shape==="redondo"?460:shape==="quadrado"?440:shape==="polaroid"?420:590;
  const height=shape==="redondo"?460:shape==="quadrado"?440:shape==="polaroid"?560:320;
  const x=(canvas.width-width)/2,y=(canvas.height-height)/2;
  ctx.save();
  ctx.beginPath();
  if(shape==="redondo") ctx.ellipse(canvas.width/2,canvas.height/2,width/2,height/2,0,0,Math.PI*2);
  else ctx.roundRect(x,y,width,height,shape==="quadrado"?12:18);
  ctx.clip();
  ctx.fillStyle="#fffdfa";ctx.fillRect(x,y,width,height);
  if(designImage) {
    const imageHeight=shape==="polaroid"?height*.72:height;
    ctx.save();
    if(shape==="polaroid"){ctx.beginPath();ctx.rect(x+22,y+22,width-44,imageHeight-30);ctx.clip();}
    const ratio=Math.max((width-44)/designImage.width,imageHeight/designImage.height);
    const iw=designImage.width*ratio,ih=designImage.height*ratio;
    ctx.globalAlpha=.78;ctx.drawImage(designImage,canvas.width/2-iw/2,shape==="polaroid"?y+12:canvas.height/2-ih/2,iw,ih);ctx.globalAlpha=1;
    if(shape!=="polaroid"){ctx.fillStyle="#fffdfa8c";ctx.fillRect(x,y,width,height);}
    ctx.restore();
  }
  if(text){ctx.fillStyle=color;ctx.textAlign="center";ctx.textBaseline="middle";ctx.font=`600 ${Math.min(50,width/(text.length*.62))}px "Playfair Display", Georgia, serif`;ctx.fillText(text,canvas.width/2,shape==="polaroid"?y+height*.86:canvas.height/2,width-34);}
  ctx.restore();
  ctx.strokeStyle="#ad7057";ctx.lineWidth=3;ctx.setLineDash([9,7]);ctx.beginPath();
  if(shape==="redondo")ctx.ellipse(canvas.width/2,canvas.height/2,width/2,height/2,0,0,Math.PI*2);else ctx.roundRect(x,y,width,height,shape==="quadrado"?12:18);
  ctx.stroke();ctx.setLineDash([]);
  ctx.fillStyle="#806a60";ctx.font="18px DM Sans, sans-serif";ctx.textAlign="center";ctx.fillText(`${size} mm · ${shape}`,canvas.width/2,canvas.height-20);
}
function designSvg(shape,size,text,color,imageHref="") {
  const width=size;
  const height=shape==="polaroid"?Math.round(size*1.35):shape==="redondo"||shape==="quadrado"?size:Math.round(size*.55);
  const frame=shape==="redondo"?`<circle cx="${width/2}" cy="${height/2}" r="${width/2-1}" fill="#fffdfa" stroke="#ad7057" stroke-width=".5" stroke-dasharray="2 1"/>`:`<rect x=".25" y=".25" width="${width-.5}" height="${height-.5}" rx="${shape==="quadrado"||shape==="polaroid"?2:1.5}" fill="#fffdfa"/>`;
  const outline=shape==="redondo"?`<circle cx="${width/2}" cy="${height/2}" r="${width/2-1}" fill="none" stroke="#ad7057" stroke-width=".5" stroke-dasharray="2 1"/>`:`<rect x=".25" y=".25" width="${width-.5}" height="${height-.5}" rx="${shape==="quadrado"||shape==="polaroid"?2:1.5}" fill="none" stroke="#ad7057" stroke-width=".5" stroke-dasharray="2 1"/>`;
  const clipShape=shape==="redondo"?`<circle cx="${width/2}" cy="${height/2}" r="${width/2-1}"/>`:`<rect x="${shape==="polaroid"?4:0}" y="${shape==="polaroid"?4:0}" width="${shape==="polaroid"?width-8:width}" height="${shape==="polaroid"?height*.7-4:height}" rx="${shape==="redondo"?width/2:1}"/>`;
  const image=imageHref?`<defs><clipPath id="photo">${clipShape}</clipPath></defs><image href="${imageHref}" x="0" y="0" width="${width}" height="${height}" preserveAspectRatio="xMidYMid slice" clip-path="url(#photo)"/>`:"";
  const safeText=escapeHtml(text);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}mm" height="${height}mm" viewBox="0 0 ${width} ${height}">${frame}${image}${outline}${safeText?`<text x="50%" y="${shape==="polaroid"?"88%":"52%"}" text-anchor="middle" dominant-baseline="middle" fill="${color}" font-family="Georgia,serif" font-size="${Math.min(8,width/(safeText.length*.7))}">${safeText}</text>`:""}</svg>`;
}
function download(name,content,type) {
  const link=document.createElement("a");
  link.href=URL.createObjectURL(new Blob([content],{type}));
  link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
}
function exportSvg() {
  const shape=document.getElementById("design-shape")?.value||designShape;
  const size=Number(document.getElementById("design-size")?.value||44);
  const text=document.getElementById("design-text")?.value||"";
  const color=document.getElementById("design-color")?.value||"#ad7057";
  download("molde-skj-hub.svg",designSvg(shape,size,text,color,designImageData),"image/svg+xml");
}
function exportPng() {
  const canvas=document.getElementById("design-canvas");
  if(!canvas) return;
  const shape=document.getElementById("design-shape")?.value||designShape;
  const width=shape==="redondo"?460:shape==="quadrado"?440:shape==="polaroid"?420:590;
  const height=shape==="redondo"?460:shape==="quadrado"?440:shape==="polaroid"?560:320;
  const output=document.createElement("canvas");output.width=width;output.height=height;
  output.getContext("2d").drawImage(canvas,(canvas.width-width)/2,(canvas.height-height)/2,width,height,0,0,width,height);
  output.toBlob(blob=>{if(blob){const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="molde-skj-hub.png";a.click();URL.revokeObjectURL(url);}else showToast("Não foi possível exportar a imagem.");},"image/png");
}
function printDesign() {
  const shape=document.getElementById("design-shape")?.value||designShape;
  const size=Number(document.getElementById("design-size")?.value||44);
  const text=document.getElementById("design-text")?.value||"";
  const color=document.getElementById("design-color")?.value||"#ad7057";
  const svg=designSvg(shape,size,text,color,designImageData);
  const printWindow=window.open("","_blank");
  if(!printWindow){showToast("Permite a abertura da janela de impressão no navegador.");return;}
  printWindow.document.write(`<!doctype html><html lang="pt-PT"><head><meta charset="utf-8"><title>Molde SKJ HUB</title><style>@page{size:A4;margin:0}body{margin:0;width:210mm;height:297mm;display:grid;place-items:center}svg{display:block;max-width:190mm;max-height:277mm}@media screen{body{background:#eee}svg{margin:10mm;box-shadow:0 2px 8px #999}}</style></head><body>${svg}<script>window.onload=()=>setTimeout(()=>window.print(),300)<\/script></body></html>`);
  printWindow.document.close();
}
function updateQuote() {
  const form=document.getElementById("quote-form");
  if(!form)return;
  const data=new FormData(form);
  const cost=(Number(data.get("materials"))||0)+(Number(data.get("hours"))||0)*(Number(data.get("hourly"))||0)+(Number(data.get("other"))||0);
  document.getElementById("quote-cost").textContent=euros(cost);
  document.getElementById("quote-price").textContent=euros(cost*(1+(Number(data.get("margin"))||0)/100));
}
function updateMockup() {
  const preview=document.getElementById("mock-preview");
  if(!preview)return;
  preview.className=`mockup ${document.getElementById("mock-shape").value}`;
  preview.textContent=document.getElementById("mock-text").value||"SKJ HUB";
  preview.style.color=document.getElementById("mock-color").value;
}
function backup() {
  download(`skj-hub-backup-${new Date().toISOString().slice(0,10)}.json`,JSON.stringify(db,null,2),"application/json");
  showToast("Cópia de segurança descarregada.");
}
function restore(file) {
  const reader=new FileReader();
  reader.onload=()=>{
    try {
      const restored=JSON.parse(reader.result);
      if(!restored||typeof restored!=="object"||Array.isArray(restored)||!restored.records||typeof restored.records!=="object"||!Array.isArray(restored.images||[]))throw new Error("Formato de cópia inválido.");
      db={...restored,records:restored.records,images:restored.images||[]};
      if(saveDb()){renderPage();showToast("Cópia restaurada.");}
    } catch(error) { console.error("Erro a restaurar cópia.",error);showToast("A cópia não é válida ou não pôde ser restaurada."); }
  };
  reader.onerror=()=>showToast("Não foi possível ler o ficheiro seleccionado.");
  reader.readAsText(file);
}
function handleSubmit(event) {
  const form=event.target;
  if(form.classList.contains("payment-form")) {
    event.preventDefault();
    const index=Number(form.dataset.index);
    const order=rows("encomendas")[index];
    if(!order)return;
    const data=new FormData(form);
    order.pago=String(Number(data.get("pago"))||0);
    order.dataPagamento=data.get("dataPagamento")||new Date().toISOString().slice(0,10);
    setRows("encomendas",rows("encomendas"));
    renderPage();showToast("Pagamento actualizado.");return;
  }
  if(form.id==="record-form") {
    event.preventDefault();
    const key=form.dataset.record;
    const record=Object.fromEntries(new FormData(form).entries());
    record.id=globalThis.crypto?.randomUUID?.()||`${Date.now()}-${Math.random()}`;
    if(key==="encomendas"&&Number(record.pago)>0)record.dataPagamento=new Date().toISOString().slice(0,10);
    setRows(key,[record,...rows(key)]);
    renderPage();showToast("Registo guardado.");return;
  }
  if(form.id==="price-form") {
    event.preventDefault();
    const data=new FormData(form);
    db.prices=[...(db.prices||defaultPrices),{name:data.get("name"),eur:Number(data.get("eur"))}];
    saveDb();renderPage();showToast("Produto adicionado ao preçário.");
  }
}
function handleClick(event) {
  const target=event.target.closest("[data-page],[data-action],[data-delete],[data-price-delete],[data-image-delete],[data-kit],[data-scroll],[data-save-payment]");
  if(!target)return;
  if(target.dataset.page){navigate(target.dataset.page);return;}
  if(target.dataset.scroll){document.getElementById(target.dataset.scroll)?.scrollIntoView({behavior:"smooth"});return;}
  if(target.dataset.delete!==undefined){
    const key=target.dataset.delete,index=Number(target.dataset.index);
    if(Number.isInteger(index)){setRows(key,rows(key).filter((_,i)=>i!==index));renderPage();showToast("Registo removido.");}return;
  }
  if(target.dataset.savePayment!==undefined){
    const form=document.querySelector(`.payment-form[data-index="${target.dataset.savePayment}"]`);
    if(form)form.requestSubmit();
    return;
  }
  if(target.dataset.priceDelete!==undefined){  const items=[...(db.prices||defaultPrices)];items.splice(Number(target.dataset.priceDelete),1);db.prices=items;saveDb();renderPage();return;}
  if(target.dataset.imageDelete!==undefined){db.images.splice(Number(target.dataset.imageDelete),1);saveDb();renderPage();return;}
  if(target.dataset.kit!==undefined){
    const kits=[["redondo","retangular"],["quadrado","retangular"],["redondo","quadrado","retangular"]][Number(target.dataset.kit)];
    kits.forEach((shape,index)=>download(`skj-kit-${Number(target.dataset.kit)+1}-${index+1}.svg`,designSvg(shape,58,"","#ad7057"),"image/svg+xml"));
    showToast("Os moldes SVG do kit foram descarregados.");return;
  }
  const action=target.dataset.action;
  if(action==="backup")backup();
  else if(action==="restore")document.getElementById("restore-file").click();
  else if(action==="export-svg")exportSvg();
  else if(action==="export-png")exportPng();
  else if(action==="print")printDesign();
  else if(action==="save-rate"){
    const rate=Number(document.getElementById("rate").value);
    if(rate>0){db.exchangeRate=rate;saveDb();renderPage();showToast("Taxa de câmbio guardada.");}else showToast("Indica uma taxa superior a zero.");
  } else if(action==="canva-svg"){
    const format=document.getElementById("canva-format").value.toLowerCase();
    const shape=format==="redondo"?"redondo":format==="quadrado"?"quadrado":"retangular";
    const size=parseInt(document.getElementById("canva-size").value,10);
    download(`molde-canva-${size}mm.svg`,designSvg(shape,size,"","#ad7057"),"image/svg+xml");showToast("Molde SVG descarregado.");
  } else if(action==="make-prompt"){
    const idea=document.getElementById("ai-idea").value.trim();
    if(!idea){showToast("Escreve uma ideia para preparar o briefing.");return;}
    document.getElementById("ai-result").value=`Cria um design original para produtos personalizados. Estilo: ${document.getElementById("ai-style").value}. Ideia: ${idea}. Paleta: marfim, rosa nude e ouro rosé. Composição limpa, elegante e adequada para impressão.`;
  } else if(action==="copy-prompt"){
    const result=document.getElementById("ai-result");
    if(!result.value){showToast("Prepara primeiro o teu briefing.");return;}
    navigator.clipboard?.writeText(result.value).then(()=>showToast("Briefing copiado."),()=>{result.select();showToast("Selecciona o texto e copia-o.");});
  }
}
function handleChange(event) {
  if(event.target.id==="restore-file"&&event.target.files?.[0]){restore(event.target.files[0]);event.target.value="";}
  if(event.target.id==="design-image"&&event.target.files?.[0]){
    const reader=new FileReader();
    reader.onload=()=>{designImage=new Image();designImage.onload=()=>{const raster=document.createElement("canvas");raster.width=designImage.naturalWidth;raster.height=designImage.naturalHeight;raster.getContext("2d").drawImage(designImage,0,0);designImageData=raster.toDataURL("image/png");drawDesign();};designImage.onerror=()=>showToast("Não foi possível carregar esta imagem.");designImage.src=reader.result;};
    reader.onerror=()=>showToast("Não foi possível ler a imagem.");
    reader.readAsDataURL(event.target.files[0]);
  }
  if(event.target.id==="design-shape"||event.target.id==="design-size"||event.target.id==="design-color")drawDesign();
  if(event.target.id==="library-upload"&&event.target.files?.length) addImages([...event.target.files]);
  if(["mock-shape","mock-color"].includes(event.target.id))updateMockup();
}
function addImages(files) {
  let pending=files.length;
  files.forEach(file=>{
    if(!file.type.startsWith("image/")){pending--;return;}
    const reader=new FileReader();
    reader.onload=()=>{
      db.images.push({name:file.name,data:reader.result});
      pending--;
      if(!pending){if(saveDb()){renderPage();showToast("Imagens guardadas na biblioteca.");}}
    };
    reader.onerror=()=>{pending--;showToast(`Não foi possível ler ${file.name}.`);};
    reader.readAsDataURL(file);
  });
  if(!files.length)showToast("Selecciona pelo menos uma imagem.");
}
function init() {
  renderNav();
  document.getElementById("today").textContent=new Intl.DateTimeFormat("pt-PT",{weekday:"short",day:"numeric",month:"short"}).format(new Date());
  document.getElementById("navigation").addEventListener("click",event=>{const link=event.target.closest("[data-page]");if(link)navigate(link.dataset.page);});
  document.getElementById("content").addEventListener("click",handleClick);
  document.addEventListener("click",event=>{const action=event.target.closest("[data-action='backup'],[data-action='restore']");if(action)handleClick(event);});
  document.getElementById("content").addEventListener("submit",handleSubmit);
  document.getElementById("content").addEventListener("input",event=>{
    if(["design-text","design-color"].includes(event.target.id))drawDesign();
    if(["quote-form"].includes(event.target.form?.id))updateQuote();
    if(["mock-text"].includes(event.target.id))updateMockup();
  });
  document.getElementById("content").addEventListener("change",handleChange);
  document.getElementById("restore-file").addEventListener("change",handleChange);
  document.getElementById("menu-toggle").addEventListener("click",()=>document.getElementById("sidebar").classList.toggle("open"));
  document.querySelector(".brand").addEventListener("click",event=>{event.preventDefault();navigate("inicio");});
  navigate("inicio");
}
init();
