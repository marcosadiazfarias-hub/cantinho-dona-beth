/**
 * Lógica da Página Oficial — Cantinho da Dona Beth
 * Os dados de precificação, catálogo, telefone e horários ficam centralizados em `public/config.js`.
 */
(function (root) {
  const STORAGE_KEY_SACOLA = 'cantinho_dona_beth_sacola_v1';
  const STORAGE_KEY_COOKIES = 'cantinho_dona_beth_cookies_v1';
  const PRAZO_EXPIRACAO_SACOLA_MS = 12 * 60 * 60 * 1000;
  const DATA_LIMITE_INAUGURACAO = new Date('2026-12-20T00:00:00-03:00');

  const EMPRESA_PADRAO = {
    whatsapp: '5548988044370',
    endereco: 'R. Adelina Vargas Petzold, 118 Casa 2 - Bairro Nova Palhoça, Palhoça/SC',
    razaoSocial: '70.242.643 ELIZABETH DIAZ GONCALVES',
    cnpj: '70.242.643/0001-27',
    horarios: {
      semana: { inicioHora: 8, inicioMinuto: 30, fimHora: 18, fimMinuto: 0, texto: '08h30 às 18h00' },
      sabado: { inicioHora: 8, inicioMinuto: 30, fimHora: 13, fimMinuto: 0, texto: '08h30 às 13h00' }
    }
  };

  function aplicarPrecoConfigurado(item, tabelaPrecos = {}) {
    const temPrecoNaTabela = Object.prototype.hasOwnProperty.call(tabelaPrecos, item.id);
    const precoBruto = temPrecoNaTabela ? tabelaPrecos[item.id] : item.precoRef;
    const precoValido = typeof precoBruto === 'number' && Number.isFinite(precoBruto) && precoBruto >= 0
      ? precoBruto
      : null;

    return {
      ...item,
      precoRef: precoValido
    };
  }

  function sanitizarTexto(valor, maxLen = 120) {
    if (!valor) return '';
    return String(valor)
      .replace(/[<>]/g, '')
      .trim()
      .slice(0, maxLen);
  }

  function escaparHtml(valor) {
    return String(valor ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function normalizarBusca(texto) {
    return String(texto || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();
  }

  function formatarMoeda(valor) {
    return Number(valor).toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    });
  }

  function formatarExibicaoTelefone(num) {
    const limpo = String(num).replace(/\D/g, '');
    if (limpo.length === 13 && limpo.startsWith('55')) {
      const ddd = limpo.slice(2, 4);
      const p1 = limpo.slice(4, 9);
      const p2 = limpo.slice(9, 13);
      return `+55 (${ddd}) ${p1}-${p2}`;
    }
    return `+${limpo}`;
  }

  function obterHorarioBrasilia(agora = new Date(), DateTimeFormatCtor = Intl.DateTimeFormat) {
    try {
      const partes = new DateTimeFormatCtor('en-US', {
        timeZone: 'America/Sao_Paulo',
        weekday: 'short',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      }).formatToParts(agora);

      const mapa = {};
      partes.forEach((parte) => {
        mapa[parte.type] = parte.value;
      });

      const dias = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
      return {
        diaSemana: dias[mapa.weekday] ?? agora.getDay(),
        horaAtual: Number(mapa.hour),
        minutoAtual: Number(mapa.minute)
      };
    } catch {
      return {
        diaSemana: agora.getDay(),
        horaAtual: agora.getHours(),
        minutoAtual: agora.getMinutes()
      };
    }
  }

  function estaAbertoNoHorario({ diaSemana, horaAtual, minutoAtual }, horarios = EMPRESA_PADRAO.horarios) {
    const minutosDoDia = horaAtual * 60 + minutoAtual;
    const hSem = horarios.semana || EMPRESA_PADRAO.horarios.semana;
    const hSab = horarios.sabado || EMPRESA_PADRAO.horarios.sabado;
    const inicioSemana = hSem.inicioHora * 60 + hSem.inicioMinuto;
    const fimSemana = hSem.fimHora * 60 + hSem.fimMinuto;
    const inicioSabado = hSab.inicioHora * 60 + hSab.inicioMinuto;
    const fimSabado = hSab.fimHora * 60 + hSab.fimMinuto;

    const abertoSemana = diaSemana >= 1 && diaSemana <= 5 && minutosDoDia >= inicioSemana && minutosDoDia < fimSemana;
    const abertoSabado = diaSemana === 6 && minutosDoDia >= inicioSabado && minutosDoDia < fimSabado;
    return abertoSemana || abertoSabado;
  }

  function calcularResumoItens(sacola, itensCatalogo) {
    let totalUnidades = 0;
    let subtotalEstimado = 0;
    let temItemSobConsulta = false;

    const mapaItens = new Map(itensCatalogo.map((item) => [item.id, item]));
    const itensDetalhados = [];

    sacola.forEach((entry) => {
      const item = mapaItens.get(entry.id);
      if (!item) return;
      totalUnidades += entry.quantidade;
      if (item.precoRef !== null) {
        subtotalEstimado += item.precoRef * entry.quantidade;
      } else {
        temItemSobConsulta = true;
      }
      itensDetalhados.push({ ...item, quantidade: entry.quantidade });
    });

    return {
      itensDetalhados,
      totalUnidades,
      subtotalEstimado,
      temItemSobConsulta
    };
  }

  function determinarTipoPedido(sacola, itensCatalogo) {
    const mapaItens = new Map(itensCatalogo.map((item) => [item.id, item]));
    let temArmarinho = false;
    let temLa = false;
    let temServico = false;

    sacola.forEach((entry) => {
      const item = mapaItens.get(entry.id);
      if (!item) return;
      if (item.tipo === 'servico') temServico = true;
      else if (item.categoria === 'Armarinho & Aviamentos') temArmarinho = true;
      else temLa = true;
    });

    if (temArmarinho && !temLa && !temServico) return 'Pedido de Aviamentos / Armarinho';
    if (!temArmarinho && temLa && !temServico) return 'Confecção / Encomenda em Lã';
    if (!temArmarinho && !temLa && temServico) return 'Orçamento de Reparos / Costura';
    return 'Pedido Misto (Aviamentos e Serviços)';
  }

  function montarMensagemWhatsApp({
    tipo,
    nome,
    bairro,
    atendimento,
    prazo,
    pagamento,
    observacoes,
    resumo
  }) {
    const { itensDetalhados, subtotalEstimado, temItemSobConsulta } = resumo;

    const linhas = [
      `Olá, Dona Beth! 👋`,
      `Estou enviando um pedido/orçamento pelo site oficial do *Cantinho da Dona Beth*:`,
      ``,
      `📌 *Tipo:* ${tipo}`,
      `👤 *Nome:* ${nome || '(informar nome)'}`,
      bairro ? `🏡 *Bairro:* ${bairro}` : null
    ];

    if (itensDetalhados.length > 0) {
      linhas.push('', `🧺 *Itens selecionados:*`);
      itensDetalhados.forEach((item) => {
        const precoInfo = item.precoRef !== null
          ? ` (ref. a partir de ${formatarMoeda(item.precoRef * item.quantidade)})`
          : ' (sob consulta)';
        linhas.push(`• ${item.quantidade}x ${item.nome}${precoInfo}`);
      });

      if (subtotalEstimado > 0) {
        const sufixo = temItemSobConsulta ? ' + itens sob consulta' : '';
        linhas.push(`💰 *Estimativa inicial:* a partir de ${formatarMoeda(subtotalEstimado)}${sufixo}`);
      }
    }

    linhas.push(
      ``,
      `🤝 *Atendimento:* ${atendimento}`,
      `⏱️ *Prazo desejado:* ${prazo}`,
      `💳 *Pagamento preferido:* ${pagamento}`
    );

    if (observacoes) {
      linhas.push(``, `📝 *Detalhes / Lista:*`, observacoes);
    }

    linhas.push(``, `Aguardo seu retorno. Muito obrigado(a)!`);

    return linhas.filter((linha) => linha !== null).join('\n');
  }

  function criarCardCatalogoHtml(item, quantidade) {
    const precoLabel = item.precoRef !== null
      ? `A partir de ${formatarMoeda(item.precoRef)}`
      : 'Sob consulta';

    const acaoHtml = quantidade > 0
      ? `
      <div class="flex items-center justify-between gap-2 bg-bege/80 border border-carmim/30 rounded-xl p-1">
        <button
          type="button"
          data-action-click="alterarQuantidade"
          data-action-args="${escaparHtml(JSON.stringify([item.id, -1]))}"
          aria-label="Diminuir quantidade de ${escaparHtml(item.nome)}"
          class="w-8 h-8 rounded-lg bg-white hover:bg-creme text-marrom font-bold text-base flex items-center justify-center shadow-sm transition cursor-pointer"
        >−</button>
        <span class="text-xs font-extrabold text-carmim">${quantidade} na sacola</span>
        <button
          type="button"
          data-action-click="alterarQuantidade"
          data-action-args="${escaparHtml(JSON.stringify([item.id, 1]))}"
          aria-label="Aumentar quantidade de ${escaparHtml(item.nome)}"
          class="w-8 h-8 rounded-lg bg-carmim hover:bg-carmimHover text-white font-bold text-base flex items-center justify-center shadow-sm transition cursor-pointer"
        >+</button>
      </div>
    `
      : `
      <button
        type="button"
        data-action-click="adicionarItem"
        data-action-args="${escaparHtml(JSON.stringify([item.id]))}"
        class="w-full py-2.5 px-3 rounded-xl bg-bege hover:bg-carmim hover:text-white text-marrom font-bold text-xs transition cursor-pointer flex items-center justify-center gap-1.5"
      >
        <span>+</span>
        <span>${item.tipo === 'servico' ? 'Adicionar ao Orçamento' : 'Adicionar ao Pedido'}</span>
      </button>
    `;

    return `
    <article class="bg-white rounded-2xl border ${quantidade > 0 ? 'border-carmim ring-1 ring-carmim/20' : 'border-dourado/35'} p-4 sm:p-5 shadow-sm hover:shadow-md transition flex flex-col justify-between gap-4">
      <div class="space-y-2.5">
        <div class="flex items-start justify-between gap-2">
          <span class="w-11 h-11 rounded-xl bg-bege flex items-center justify-center text-2xl shrink-0" aria-hidden="true">
            ${escaparHtml(item.icone)}
          </span>
          <span class="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-creme border border-bege text-marromClaro text-right">
            ${escaparHtml(item.categoria)}
          </span>
        </div>

        <div>
          <h3 class="text-base font-bold text-marrom leading-snug">
            ${escaparHtml(item.nome)}
          </h3>
          <p class="text-xs text-marromClaro mt-1 leading-relaxed">
            ${escaparHtml(item.descricao)}
          </p>
        </div>
      </div>

      <div class="space-y-3 pt-2 border-t border-bege/80">
        <div class="flex items-center justify-between gap-2 text-xs">
          <span class="font-bold text-carmim">${escaparHtml(precoLabel)}</span>
          <span class="text-[11px] text-marromClaro">${escaparHtml(item.prazo)}</span>
        </div>
        ${acaoHtml}
      </div>
    </article>
  `;
  }

  function criarItemSacolaHtml(item) {
    const valorTexto = item.precoRef !== null
      ? `~ ${formatarMoeda(item.precoRef * item.quantidade)}`
      : 'Sob consulta';

    return `
      <div class="bg-creme rounded-xl p-3 border border-bege flex items-center justify-between gap-2.5">
        <div class="min-w-0 flex-1">
          <p class="text-xs font-bold text-marrom truncate">
            ${escaparHtml(item.icone)} ${escaparHtml(item.nome)}
          </p>
          <p class="text-[11px] text-marromClaro mt-0.5">
            ${escaparHtml(valorTexto)}
          </p>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            data-action-click="alterarQuantidade"
            data-action-args="${escaparHtml(JSON.stringify([item.id, -1]))}"
            aria-label="Diminuir quantidade"
            class="w-7 h-7 rounded-lg bg-white border border-bege hover:bg-bege text-marrom font-bold text-xs flex items-center justify-center cursor-pointer"
          >−</button>
          <span class="w-5 text-center text-xs font-extrabold text-marrom">${item.quantidade}</span>
          <button
            type="button"
            data-action-click="alterarQuantidade"
            data-action-args="${escaparHtml(JSON.stringify([item.id, 1]))}"
            aria-label="Aumentar quantidade"
            class="w-7 h-7 rounded-lg bg-white border border-bege hover:bg-bege text-marrom font-bold text-xs flex items-center justify-center cursor-pointer"
          >+</button>
          <button
            type="button"
            data-action-click="removerItem"
            data-action-args="${escaparHtml(JSON.stringify([item.id]))}"
            aria-label="Remover item"
            class="w-7 h-7 rounded-lg text-marromClaro hover:text-carmim hover:bg-carmim/10 text-xs flex items-center justify-center cursor-pointer"
            title="Remover"
          >✕</button>
        </div>
      </div>
    `;
  }

  function criarAplicacao({
    config = root.CANTINHO_CONFIG || {},
    doc = root.document,
    win = root,
    storage = root.localStorage,
    nav = root.navigator,
    scheduleTimeout = setTimeout,
    scheduleInterval = setInterval,
    nowProvider = () => new Date(),
    DateTimeFormatCtor = Intl.DateTimeFormat
  } = {}) {
    const empresa = { ...EMPRESA_PADRAO, ...config.empresa };
    const horariosLoja = { ...EMPRESA_PADRAO.horarios, ...config.empresa?.horarios };
    const tabelaPrecos = config.precos || {};

    const catalogoProdutos = (Array.isArray(config.produtos) ? config.produtos : [])
      .map((item) => aplicarPrecoConfigurado(item, tabelaPrecos));
    const catalogoServicos = (Array.isArray(config.servicos) ? config.servicos : [])
      .map((item) => aplicarPrecoConfigurado(item, tabelaPrecos));
    const todosItens = [...catalogoProdutos, ...catalogoServicos];

    let sacola = [];
    let filtroProdutoAtivo = 'Todos';
    let filtroServicoAtivo = 'Todos';
    let termoBuscaProduto = '';
    let termoBuscaServico = '';
    let ultimaUrlWhatsAppGerada = '';
    let ultimoResumoGerado = '';
    let observadorOrcamento = null;

    function buscarItemPorId(id) {
      return todosItens.find((item) => item.id === id) || null;
    }

    function obterQuantidadeNaSacola(id) {
      const encontrado = sacola.find((entry) => entry.id === id);
      return encontrado ? encontrado.quantidade : 0;
    }

    function lerStorage(chave) {
      try {
        return storage.getItem(chave);
      } catch {
        return null;
      }
    }

    function gravarStorage(chave, valor) {
      try {
        storage.setItem(chave, valor);
      } catch {
        // Ignora falha caso armazenamento local esteja indisponível
      }
    }

    function removerStorage(chave) {
      try {
        if (typeof storage.removeItem === 'function') {
          storage.removeItem(chave);
        }
      } catch {
        // Ignora falha caso armazenamento local esteja indisponível
      }
    }

    function carregarSacolaSalva() {
      if (lerStorage(STORAGE_KEY_COOKIES) === '0') {
        sacola = [];
        return;
      }
      const bruto = lerStorage(STORAGE_KEY_SACOLA);
      if (!bruto) {
        sacola = [];
        return;
      }
      try {
        const parsed = JSON.parse(bruto);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) || !Array.isArray(parsed.itens)) {
          sacola = [];
          return;
        }
        const salvoEm = Number(parsed.salvoEm);
        const expirado = !Number.isFinite(salvoEm) || (nowProvider().getTime() - salvoEm) > PRAZO_EXPIRACAO_SACOLA_MS;
        if (expirado) {
          sacola = [];
          removerStorage(STORAGE_KEY_SACOLA);
          return;
        }
        sacola = parsed.itens
          .filter((entry) => entry && buscarItemPorId(entry.id) && Number(entry.quantidade) > 0)
          .map((entry) => ({
            id: entry.id,
            quantidade: Math.min(99, Math.floor(Number(entry.quantidade)))
          }));
      } catch {
        sacola = [];
      }
    }

    function salvarSacola() {
      if (lerStorage(STORAGE_KEY_COOKIES) === '0') return;
      gravarStorage(STORAGE_KEY_SACOLA, JSON.stringify({
        itens: sacola,
        salvoEm: nowProvider().getTime()
      }));
    }

    function verificarAvisoCookies() {
      const banner = doc.getElementById('cookie-banner');
      if (!banner) return;
      const valor = lerStorage(STORAGE_KEY_COOKIES);
      const respondido = valor === '1' || valor === '0';
      banner.classList.toggle('hidden', respondido);
    }

    function aceitarCookies() {
      gravarStorage(STORAGE_KEY_COOKIES, '1');
      if (sacola.length > 0) {
        salvarSacola();
      }
      const banner = doc.getElementById('cookie-banner');
      if (banner) {
        banner.classList.add('hidden');
      }
    }

    function recusarCookies() {
      gravarStorage(STORAGE_KEY_COOKIES, '0');
      removerStorage(STORAGE_KEY_SACOLA);
      const banner = doc.getElementById('cookie-banner');
      if (banner) {
        banner.classList.add('hidden');
      }
    }

    function mostrarToast(mensagem) {
      const container = doc.getElementById('toast-container');
      if (!container) return;

      const toast = doc.createElement('div');
      toast.className = 'toast-enter pointer-events-auto bg-marrom text-creme text-xs font-semibold px-4 py-2.5 rounded-xl shadow-lg border border-dourado/50';
      toast.textContent = mensagem;
      container.appendChild(toast);

      scheduleTimeout(() => {
        toast.classList.add('toast-fade-out');
        scheduleTimeout(() => toast.remove(), 260);
      }, 2400);
    }

    function atualizarTextosTelefone() {
      const formatado = formatarExibicaoTelefone(empresa.whatsapp);
      const footerPhone = doc.getElementById('footer-phone-display');
      const contactPhone = doc.getElementById('contact-phone-display');
      const footerCopyright = doc.getElementById('footer-copyright');
      const policyCompany = doc.getElementById('policy-company-info');
      const policyAddress = doc.getElementById('policy-address-info');

      if (footerPhone) footerPhone.textContent = `WhatsApp: ${formatado}`;
      if (contactPhone) contactPhone.textContent = formatado;
      if (footerCopyright) {
        footerCopyright.textContent = `© 2026 Cantinho da Dona Beth · CNPJ: ${empresa.cnpj}. Todos os direitos reservados.`;
      }
      if (policyCompany) {
        policyCompany.textContent = `Razão Social: ${empresa.razaoSocial} · CNPJ: ${empresa.cnpj}`;
      }
      if (policyAddress) {
        policyAddress.textContent = `Endereço: ${empresa.endereco} · WhatsApp: ${formatado}`;
      }
      if (typeof doc.querySelectorAll === 'function') {
        const valoresEmpresa = {
          endereco: empresa.endereco,
          'horario-semana': horariosLoja.semana.texto,
          'horario-sabado': horariosLoja.sabado.texto
        };
        doc.querySelectorAll('[data-company-field]').forEach((el) => {
          const campo = el.getAttribute('data-company-field');
          if (Object.prototype.hasOwnProperty.call(valoresEmpresa, campo)) {
            el.textContent = valoresEmpresa[campo];
          }
        });
      }
    }

    function atualizarStatusFuncionamento() {
      const horarioAtual = obterHorarioBrasilia(nowProvider(), DateTimeFormatCtor);
      const aberto = estaAbertoNoHorario(horarioAtual, horariosLoja);

      const dotTopo = doc.getElementById('status-dot-topo');
      const statusHero = doc.getElementById('status-loja-hero');
      const statusLoc = doc.getElementById('status-loja-localizacao');

      if (dotTopo) {
        dotTopo.classList.toggle('bg-whats', aberto);
        dotTopo.classList.toggle('bg-dourado', !aberto);
      }

      if (statusHero) {
        statusHero.textContent = aberto
          ? '● Aberto agora • Nova Palhoça'
          : '● Envie seu pedido no WhatsApp';
        statusHero.className = aberto
          ? 'inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-whats/15 text-whatsEscuro mb-1'
          : 'inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-bege text-marromClaro mb-1';
      }

      if (statusLoc) {
        statusLoc.textContent = aberto ? 'Aberto agora' : 'Recados no WhatsApp';
        statusLoc.className = aberto
          ? 'text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-whats/15 text-whatsEscuro'
          : 'text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-bege text-marromClaro';
      }
    }

    function renderizarFiltros({ containerId, itens, ativo, handlerName, classeAtivo, classeHover }) {
      const container = doc.getElementById(containerId);
      if (!container) return;

      const categorias = ['Todos', ...new Set(itens.map((item) => item.categoria))];
      container.innerHTML = categorias
        .map((cat) => {
          const selecionado = cat === ativo;
          return `
            <button
              type="button"
              role="tab"
              aria-selected="${selecionado}"
              data-action-click="${handlerName}"
              data-action-args="${escaparHtml(JSON.stringify([cat]))}"
              class="shrink-0 px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition cursor-pointer ${
                selecionado
                  ? `${classeAtivo} shadow-sm`
                  : `bg-white text-marrom border border-dourado/40 ${classeHover}`
              }"
            >
              ${escaparHtml(cat)}
            </button>
          `;
        })
        .join('');
    }

    function renderizarFiltrosProdutos() {
      renderizarFiltros({
        containerId: 'produtos-filtros',
        itens: catalogoProdutos,
        ativo: filtroProdutoAtivo,
        handlerName: 'selecionarFiltroProduto',
        classeAtivo: 'bg-marrom text-creme',
        classeHover: 'hover:bg-creme'
      });
    }

    function renderizarFiltrosServicos() {
      renderizarFiltros({
        containerId: 'servicos-filtros',
        itens: catalogoServicos,
        ativo: filtroServicoAtivo,
        handlerName: 'selecionarFiltroServico',
        classeAtivo: 'bg-carmim text-white',
        classeHover: 'hover:bg-bege'
      });
    }

    function renderizarGradeCatalogo({
      gridId,
      itens,
      categoriaAtiva,
      termoBusca,
      minBusca,
      incluirDescricao,
      emptyHtml
    }) {
      const grid = doc.getElementById(gridId);
      if (!grid) return;

      const buscaNormalizada = normalizarBusca(termoBusca);
      const buscaAtiva = buscaNormalizada.length >= minBusca;
      const filtradosPorCategoria = categoriaAtiva === 'Todos'
        ? itens
        : itens.filter((item) => item.categoria === categoriaAtiva);
      const resultados = buscaAtiva
        ? filtradosPorCategoria.filter((item) => {
          const textoAlvo = incluirDescricao
            ? `${item.nome} ${item.descricao} ${item.categoria}`
            : `${item.nome} ${item.categoria}`;
          return normalizarBusca(textoAlvo).includes(buscaNormalizada);
        })
        : filtradosPorCategoria;

      if (resultados.length === 0 && buscaAtiva) {
        grid.innerHTML = emptyHtml;
        return;
      }

      grid.innerHTML = resultados
        .map((item) => criarCardCatalogoHtml(item, obterQuantidadeNaSacola(item.id)))
        .join('');
    }

    function renderizarProdutos() {
      renderizarGradeCatalogo({
        gridId: 'produtos-grid',
        itens: catalogoProdutos,
        categoriaAtiva: filtroProdutoAtivo,
        termoBusca: termoBuscaProduto,
        minBusca: 1,
        incluirDescricao: true,
        emptyHtml: `
          <div class="col-span-full bg-white rounded-2xl border border-dourado/40 p-6 text-center space-y-2">
            <p class="text-sm font-bold text-marrom">Nenhum produto encontrado para essa busca.</p>
            <p class="text-xs text-marromClaro">
              Procurando um aviamento, cor de linha ou lã específica? Descreva direto no formulário de pedido abaixo ou pergunte no WhatsApp!
            </p>
          </div>
        `
      });
    }

    function renderizarServicos() {
      renderizarGradeCatalogo({
        gridId: 'servicos-grid',
        itens: catalogoServicos,
        categoriaAtiva: filtroServicoAtivo,
        termoBusca: termoBuscaServico,
        minBusca: 3,
        incluirDescricao: false,
        emptyHtml: `
          <div class="col-span-full bg-white rounded-2xl border border-dourado/40 p-6 text-center">
            <p class="text-sm font-bold text-marrom">Não existe serviço com esse nome ou categoria.</p>
          </div>
        `
      });
    }

    function popularSeletorRapido() {
      const select = doc.getElementById('quick-add-select');
      if (!select) return;

      const formatarOpcao = (item) => {
        const preco = item.precoRef !== null ? ` (a partir de ${formatarMoeda(item.precoRef)})` : ' (sob consulta)';
        return `<option value="${escaparHtml(item.id)}">${escaparHtml(item.icone)} ${escaparHtml(item.nome)}${escaparHtml(preco)}</option>`;
      };

      const optAviamentos = catalogoProdutos
        .filter((item) => item.categoria === 'Armarinho & Aviamentos')
        .map(formatarOpcao)
        .join('');

      const optLas = catalogoProdutos
        .filter((item) => item.categoria !== 'Armarinho & Aviamentos')
        .map(formatarOpcao)
        .join('');

      const optServicos = catalogoServicos
        .map(formatarOpcao)
        .join('');

      select.innerHTML = `
        <optgroup label="🧵 Aviamentos & Armarinho">${optAviamentos}</optgroup>
        <optgroup label="🧶 Confecção em Lã & Tricô">${optLas}</optgroup>
        <optgroup label="🪡 Reparos e Ajustes de Costura">${optServicos}</optgroup>
      `;
    }

    function selecionarFiltroProduto(categoria) {
      filtroProdutoAtivo = categoria;
      renderizarFiltrosProdutos();
      renderizarProdutos();
    }

    function selecionarFiltroServico(categoria) {
      filtroServicoAtivo = categoria;
      renderizarFiltrosServicos();
      renderizarServicos();
    }

    function filtrarBuscaProdutos(valor) {
      termoBuscaProduto = valor || '';
      renderizarProdutos();
    }

    function filtrarBuscaServicos(valor) {
      termoBuscaServico = valor || '';
      if (!normalizarBusca(termoBuscaServico)) {
        filtroServicoAtivo = 'Todos';
        renderizarFiltrosServicos();
      }
      renderizarServicos();
    }

    function limparBuscaServicos() {
      const input = doc.getElementById('busca-servicos');
      if (input) input.value = '';
      filtrarBuscaServicos('');
    }

    function sincronizarTipoPedidoComSacola() {
      if (sacola.length === 0) return;
      const valorAlvo = determinarTipoPedido(sacola, todosItens);
      const radio = doc.querySelector(`input[name="tipo-pedido"][value="${valorAlvo}"]`);
      if (radio) radio.checked = true;
    }

    function calcularResumoSacola() {
      return calcularResumoItens(sacola, todosItens);
    }

    function renderizarSacola() {
      const { itensDetalhados, totalUnidades, subtotalEstimado, temItemSobConsulta } = calcularResumoSacola();

      const headerCount = doc.getElementById('header-cart-count');
      const floatingPill = doc.getElementById('floating-cart-pill');
      const floatingText = doc.getElementById('floating-cart-text');
      const subtitle = doc.getElementById('cart-summary-subtitle');
      const btnLimpar = doc.getElementById('btn-limpar-sacola');
      const container = doc.getElementById('cart-items-container');
      const totalEl = doc.getElementById('cart-total-estimado');
      const notaEl = doc.getElementById('cart-total-nota');

      if (headerCount) headerCount.textContent = String(totalUnidades);

      if (floatingPill && floatingText) {
        if (totalUnidades > 0) {
          floatingPill.classList.remove('hidden');
          floatingPill.classList.add('inline-flex');
          floatingText.textContent = totalUnidades === 1 ? '1 item no pedido' : `${totalUnidades} itens no pedido`;
        } else {
          floatingPill.classList.add('hidden');
          floatingPill.classList.remove('inline-flex');
        }
      }

      if (btnLimpar) {
        btnLimpar.classList.toggle('hidden', totalUnidades === 0);
      }

      if (subtitle) {
        subtitle.textContent = totalUnidades === 0
          ? 'Nenhum item selecionado ainda'
          : totalUnidades === 1
            ? '1 item selecionado para o pedido'
            : `${totalUnidades} itens selecionados para o pedido`;
      }

      if (container) {
        if (itensDetalhados.length === 0) {
          container.innerHTML = `
            <div class="bg-creme border border-dashed border-dourado/60 rounded-2xl p-5 text-center space-y-2">
              <div class="text-2xl">🧵</div>
              <p class="text-xs font-bold text-marrom">Sua sacola está vazia</p>
              <p class="text-[11px] text-marromClaro leading-relaxed">
                Adicione aviamentos, peças em lã ou reparos acima — ou apenas escreva sua lista no formulário ao lado para enviar no WhatsApp!
              </p>
            </div>
          `;
        } else {
          container.innerHTML = itensDetalhados.map(criarItemSacolaHtml).join('');
        }
      }

      if (totalEl && notaEl) {
        if (itensDetalhados.length === 0) {
          totalEl.textContent = 'Sob consulta';
          notaEl.textContent = 'Adicione aviamentos, peças em lã ou reparos acima — ou descreva sua lista ao lado para receber o orçamento no WhatsApp.';
        } else if (subtotalEstimado > 0 && temItemSobConsulta) {
          totalEl.textContent = `A partir de ${formatarMoeda(subtotalEstimado)} + consulta`;
          notaEl.textContent = 'Estimativa inicial dos itens com valor base + aviamentos/itens sob consulta. O valor exato é confirmado pela Dona Beth no WhatsApp.';
        } else if (subtotalEstimado > 0) {
          totalEl.textContent = `A partir de ${formatarMoeda(subtotalEstimado)}`;
          notaEl.textContent = 'Valor de referência inicial. A Dona Beth confirma o orçamento final conforme cores, tamanhos ou detalhes da peça.';
        } else {
          totalEl.textContent = 'Sob consulta';
          notaEl.textContent = 'Os aviamentos e itens escolhidos variam conforme cor, metragem ou modelo. Envie no WhatsApp para receber o orçamento certinho!';
        }
      }
    }

    function montarTextoMensagemWhatsApp() {
      const tipoInput = doc.querySelector('input[name="tipo-pedido"]:checked');
      return montarMensagemWhatsApp({
        tipo: sanitizarTexto(tipoInput ? tipoInput.value : 'Pedido de Aviamentos / Armarinho', 80),
        nome: sanitizarTexto(doc.getElementById('cliente-nome')?.value, 70),
        bairro: sanitizarTexto(doc.getElementById('cliente-bairro')?.value, 60),
        atendimento: sanitizarTexto(doc.getElementById('pedido-atendimento')?.value, 80),
        prazo: sanitizarTexto(doc.getElementById('pedido-prazo')?.value, 80),
        pagamento: sanitizarTexto(doc.getElementById('pedido-pagamento')?.value, 50),
        observacoes: sanitizarTexto(doc.getElementById('pedido-observacoes')?.value, 400),
        resumo: calcularResumoSacola()
      });
    }

    function atualizarPreviaMensagem() {
      const preview = doc.getElementById('whatsapp-preview-text');
      if (!preview) return;
      preview.textContent = montarTextoMensagemWhatsApp();
    }

    function atualizarInterfaceCompleta() {
      renderizarProdutos();
      renderizarServicos();
      renderizarSacola();
      atualizarPreviaMensagem();
    }

    function adicionarItem(id, silencioso = false) {
      const item = buscarItemPorId(id);
      if (!item) return;

      const existente = sacola.find((entry) => entry.id === id);
      if (existente) {
        existente.quantidade = Math.min(99, existente.quantidade + 1);
      } else {
        sacola.push({ id, quantidade: 1 });
      }

      sincronizarTipoPedidoComSacola();
      salvarSacola();
      atualizarInterfaceCompleta();

      if (!silencioso) {
        mostrarToast(`✓ ${item.nome} adicionado à sacola!`);
      }
    }

    function alterarQuantidade(id, delta) {
      const indice = sacola.findIndex((entry) => entry.id === id);
      if (indice === -1) return;

      const novaQtd = sacola[indice].quantidade + delta;
      if (novaQtd <= 0) {
        sacola.splice(indice, 1);
      } else {
        sacola[indice].quantidade = Math.min(99, novaQtd);
      }

      sincronizarTipoPedidoComSacola();
      salvarSacola();
      atualizarInterfaceCompleta();
    }

    function removerItem(id) {
      sacola = sacola.filter((entry) => entry.id !== id);
      sincronizarTipoPedidoComSacola();
      salvarSacola();
      atualizarInterfaceCompleta();
    }

    function limparSacola() {
      if (sacola.length === 0) return;
      sacola = [];
      salvarSacola();
      atualizarInterfaceCompleta();
      mostrarToast('Sacola limpa.');
    }

    function adicionarAtalhoHero(id) {
      adicionarItem(id);
      const secao = doc.getElementById('orcamento');
      if (secao) secao.scrollIntoView({ behavior: 'smooth' });
    }

    function adicionarDoSeletorRapido() {
      const select = doc.getElementById('quick-add-select');
      if (!select || !select.value) return;
      adicionarItem(select.value);
    }

    function iniciarEncomendaPersonalizada() {
      const radioLa = doc.querySelector('input[name="tipo-pedido"][value="Confecção / Encomenda em Lã"]');
      if (radioLa) radioLa.checked = true;
      atualizarPreviaMensagem();

      const secao = doc.getElementById('orcamento');
      if (secao) secao.scrollIntoView({ behavior: 'smooth' });

      scheduleTimeout(() => {
        const obs = doc.getElementById('pedido-observacoes');
        if (obs) {
          obs.focus();
          if (!obs.value.trim()) {
            obs.placeholder = 'Descreva a peça em lã desejada (ex: casaquinho de bebê tamanho P, cor bege, ou touca adulto cor vinho)...';
          }
        }
      }, 450);
    }

    function alternarModal(modalId, abrir, bloquearScroll = false) {
      const modal = doc.getElementById(modalId);
      if (!modal) return;
      modal.classList.toggle('hidden', !abrir);
      modal.classList.toggle('flex', abrir);
      if (bloquearScroll && doc.body) {
        doc.body.classList.toggle('overflow-hidden', abrir);
      }
    }

    function dispararEnvioPeloFormulario() {
      const form = doc.getElementById('orcamento-form');
      if (!form) return;
      if (typeof form.requestSubmit === 'function') {
        form.requestSubmit();
      } else {
        form.dispatchEvent(new Event('submit', { cancelable: true }));
      }
    }

    function enviarPedidoWhatsApp(event) {
      event.preventDefault();

      const campoNome = doc.getElementById('cliente-nome');
      const campoObs = doc.getElementById('pedido-observacoes');
      const nome = sanitizarTexto(campoNome?.value, 70);
      const obs = sanitizarTexto(campoObs?.value, 400);

      if (!nome) {
        mostrarToast('Por favor, informe o seu nome para continuar.');
        if (campoNome) campoNome.focus();
        return;
      }

      if (sacola.length === 0 && !obs) {
        mostrarToast('Adicione pelo menos 1 item ou descreva o que precisa nos detalhes.');
        if (campoObs) campoObs.focus();
        return;
      }

      ultimoResumoGerado = montarTextoMensagemWhatsApp();
      ultimaUrlWhatsAppGerada = `https://wa.me/${empresa.whatsapp}?text=${encodeURIComponent(ultimoResumoGerado)}`;

      const modalSummary = doc.getElementById('modal-order-summary');
      if (modalSummary) modalSummary.textContent = ultimoResumoGerado;
      alternarModal('order-modal', true, true);

      win.open(ultimaUrlWhatsAppGerada, '_blank', 'noopener,noreferrer');
    }

    function reabrirWhatsAppModal() {
      if (ultimaUrlWhatsAppGerada) {
        win.open(ultimaUrlWhatsAppGerada, '_blank', 'noopener,noreferrer');
      }
    }

    function fecharModalPedido(deveLimparSacola = false) {
      alternarModal('order-modal', false, true);
      if (deveLimparSacola) {
        sacola = [];
        salvarSacola();
        const obs = doc.getElementById('pedido-observacoes');
        if (obs) obs.value = '';
        atualizarInterfaceCompleta();
        mostrarToast('Sacola limpa para um novo pedido!');
      }
    }

    function copiarTexto(texto) {
      if (nav && nav.clipboard && win.isSecureContext) {
        return nav.clipboard.writeText(texto);
      }

      return new Promise((resolve, reject) => {
        const textarea = doc.createElement('textarea');
        textarea.value = texto;
        textarea.className = 'copy-buffer';
        doc.body.appendChild(textarea);
        textarea.select();
        const copiado = doc.execCommand('copy');
        doc.body.removeChild(textarea);

        if (copiado) resolve();
        else reject(new Error('Não foi possível copiar o texto'));
      });
    }

    function copiarResumoPedido(usarUltimoEnviado = false) {
      const texto = usarUltimoEnviado && ultimoResumoGerado
        ? ultimoResumoGerado
        : montarTextoMensagemWhatsApp();
      return copiarTexto(texto)
        .then(() => mostrarToast('✅ Resumo do pedido copiado!'))
        .catch(() => mostrarToast('Não foi possível copiar o resumo automaticamente.'));
    }

    function copyAddress() {
      return copiarTexto(empresa.endereco)
        .then(() => {
          const btn = doc.getElementById('btn-copy-address');
          if (btn) {
            const original = btn.innerHTML;
            btn.innerHTML = '✅ Endereço Copiado!';
            scheduleTimeout(() => {
              btn.innerHTML = original;
            }, 2400);
          }
          mostrarToast('✅ Endereço copiado!');
        })
        .catch(() => mostrarToast('Não foi possível copiar o endereço.'));
    }

    function copiarTelefone() {
      const formatado = formatarExibicaoTelefone(empresa.whatsapp);
      return copiarTexto(formatado)
        .then(() => mostrarToast(`✅ Telefone ${formatado} copiado!`))
        .catch(() => mostrarToast('Não foi possível copiar o telefone.'));
    }

    function compartilharComVizinho() {
      const texto = [
        `Oi! Conhece o *Cantinho da Dona Beth — Aviamentos, Lãs e Reparos* aqui no Nova Palhoça? 🧵✨`,
        `Lá tem linhas, zíperes, botões, elásticos, agulhas e novelos de lã, além de confecção de peças em lã/tricô e reparos de costura!`,
        ``,
        `📍 *Endereço:* ${empresa.endereco} (atendimento na edícula dos fundos).`,
        `🌐 *Site para pedidos e orçamentos:* ${win.location.href}`
      ].join('\n');

      win.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, '_blank', 'noopener,noreferrer');
    }

    function abrirWhatsAppDireto(mensagemCustom) {
      const texto = mensagemCustom || `Olá, Dona Beth! Vi o site oficial do Cantinho da Dona Beth (${empresa.endereco}) e gostaria de tirar uma dúvida sobre aviamentos, peças em lã ou reparos.`;
      win.open(`https://wa.me/${empresa.whatsapp}?text=${encodeURIComponent(texto)}`, '_blank', 'noopener,noreferrer');
    }

    function abrirModalPolitica() {
      alternarModal('policy-modal', true, true);
    }

    function fecharModalPolitica() {
      alternarModal('policy-modal', false, true);
    }

    function abrirModalInauguracao() {
      if (nowProvider() < DATA_LIMITE_INAUGURACAO) {
        alternarModal('inauguracao-modal', true, true);
      }
    }

    function fecharModalInauguracao() {
      alternarModal('inauguracao-modal', false, true);
    }

    function definirEstadoMenuMobile(aberto) {
      const menu = doc.getElementById('mobile-menu');
      const btn = doc.getElementById('btn-mobile-menu');
      const iconOpen = doc.getElementById('icon-menu-open');
      const iconClose = doc.getElementById('icon-menu-close');
      if (!menu) return;

      menu.classList.toggle('hidden', !aberto);
      if (btn) btn.setAttribute('aria-expanded', String(aberto));
      if (iconOpen) iconOpen.classList.toggle('hidden', aberto);
      if (iconClose) iconClose.classList.toggle('hidden', !aberto);
    }

    function toggleMobileMenu() {
      const menu = doc.getElementById('mobile-menu');
      if (!menu) return;
      definirEstadoMenuMobile(menu.classList.contains('hidden'));
    }

    function fecharMobileMenu() {
      definirEstadoMenuMobile(false);
    }

    function fecharMobileMenuEAbrirPolitica() {
      fecharMobileMenu();
      abrirModalPolitica();
    }

    function mostrarLogoReserva(event) {
      const image = event.target;
      image.classList.add('hidden');
      if (image.nextElementSibling) image.nextElementSibling.classList.remove('hidden');
    }

    function executarAcaoDeclarativa(tipoEvento, event) {
      const target = event.target;
      if (!target || typeof target.closest !== 'function') return;

      const control = target.closest(`[data-action-${tipoEvento}]`);
      if (!control) return;

      const actionName = control.getAttribute(`data-action-${tipoEvento}`);
      const action = api[actionName];
      if (typeof action !== 'function') return;

      const encodedArgs = control.getAttribute('data-action-args');
      const args = encodedArgs === null ? [] : JSON.parse(encodedArgs);
      if (control.hasAttribute('data-action-message')) {
        args.unshift(control.getAttribute('data-action-message'));
      } else if (tipoEvento === 'submit' || tipoEvento === 'error') {
        args.unshift(event);
      } else if (
        tipoEvento === 'input' &&
        (actionName === 'filtrarBuscaProdutos' || actionName === 'filtrarBuscaServicos')
      ) {
        args.unshift(control.value);
      }

      action(...args);
    }

    function observarVisibilidadeOrcamento() {
      const botaoWhatsApp = doc.getElementById('floating-whatsapp-button');
      const secaoOrcamento = doc.getElementById('orcamento');
      const IntersectionObserverCtor = win.IntersectionObserver;

      if (!botaoWhatsApp || !secaoOrcamento || typeof IntersectionObserverCtor !== 'function' || observadorOrcamento) {
        return;
      }

      observadorOrcamento = new IntersectionObserverCtor((entries) => {
        const orcamentoVisivel = entries.some((entry) =>
          entry.target === secaoOrcamento && entry.isIntersecting
        );
        botaoWhatsApp.classList.toggle('hidden', orcamentoVisivel);
      });
      observadorOrcamento.observe(secaoOrcamento);
    }

    function iniciar() {
      carregarSacolaSalva();
      atualizarTextosTelefone();
      atualizarStatusFuncionamento();
      scheduleInterval(atualizarStatusFuncionamento, 60000);
      observarVisibilidadeOrcamento();

      renderizarFiltrosProdutos();
      renderizarFiltrosServicos();
      popularSeletorRapido();
      atualizarInterfaceCompleta();

      ['click', 'input', 'change', 'submit'].forEach((tipoEvento) => {
        doc.addEventListener(tipoEvento, (event) => executarAcaoDeclarativa(tipoEvento, event));
      });
      doc.addEventListener('error', (event) => executarAcaoDeclarativa('error', event), true);

      const modal = doc.getElementById('order-modal');
      if (modal) {
        modal.addEventListener('click', (event) => {
          if (event.target === modal) fecharModalPedido(false);
        });
      }

      const policyModal = doc.getElementById('policy-modal');
      if (policyModal) {
        policyModal.addEventListener('click', (event) => {
          if (event.target === policyModal) fecharModalPolitica();
        });
      }

      doc.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') {
          fecharModalPedido(false);
          fecharModalPolitica();
          fecharModalInauguracao();
          fecharMobileMenu();
        }
      });

      const inauguracaoModal = doc.getElementById('inauguracao-modal');
      if (inauguracaoModal) {
        inauguracaoModal.addEventListener('click', (event) => {
          if (event.target === inauguracaoModal) fecharModalInauguracao();
        });
      }

      abrirModalInauguracao();
      verificarAvisoCookies();
    }

    const api = {
      obterSacola: () => sacola.map((entry) => ({ ...entry })),
      buscarItemPorId,
      obterQuantidadeNaSacola,
      carregarSacolaSalva,
      salvarSacola,
      verificarAvisoCookies,
      aceitarCookies,
      recusarCookies,
      mostrarToast,
      atualizarTextosTelefone,
      atualizarStatusFuncionamento,
      renderizarFiltrosProdutos,
      renderizarFiltrosServicos,
      renderizarProdutos,
      renderizarServicos,
      popularSeletorRapido,
      selecionarFiltroProduto,
      selecionarFiltroServico,
      filtrarBuscaProdutos,
      filtrarBuscaServicos,
      limparBuscaServicos,
      adicionarItem,
      alterarQuantidade,
      removerItem,
      limparSacola,
      adicionarAtalhoHero,
      adicionarDoSeletorRapido,
      iniciarEncomendaPersonalizada,
      sincronizarTipoPedidoComSacola,
      calcularResumoSacola,
      renderizarSacola,
      montarTextoMensagemWhatsApp,
      atualizarPreviaMensagem,
      atualizarInterfaceCompleta,
      dispararEnvioPeloFormulario,
      enviarPedidoWhatsApp,
      reabrirWhatsAppModal,
      fecharModalPedido,
      copiarTexto,
      copiarResumoPedido,
      copyAddress,
      copiarTelefone,
      compartilharComVizinho,
      abrirWhatsAppDireto,
      abrirModalPolitica,
      fecharModalPolitica,
      abrirModalInauguracao,
      fecharModalInauguracao,
      toggleMobileMenu,
      fecharMobileMenu,
      fecharMobileMenuEAbrirPolitica,
      mostrarLogoReserva,
      iniciar
    };

    return api;
  }

  function inicializarNoNavegador(win, doc) {
    const app = criarAplicacao({
      config: win.CANTINHO_CONFIG,
      doc,
      win,
      storage: win.localStorage,
      nav: win.navigator,
      scheduleTimeout: win.setTimeout || setTimeout,
      scheduleInterval: win.setInterval || setInterval
    });

    Object.assign(win, app);
    doc.addEventListener('DOMContentLoaded', () => app.iniciar());
    return app;
  }

  const exportsApi = {
    STORAGE_KEY_SACOLA,
    STORAGE_KEY_COOKIES,
    PRAZO_EXPIRACAO_SACOLA_MS,
    EMPRESA_PADRAO,
    aplicarPrecoConfigurado,
    sanitizarTexto,
    escaparHtml,
    normalizarBusca,
    formatarMoeda,
    formatarExibicaoTelefone,
    obterHorarioBrasilia,
    estaAbertoNoHorario,
    calcularResumoItens,
    determinarTipoPedido,
    montarMensagemWhatsApp,
    criarCardCatalogoHtml,
    criarItemSacolaHtml,
    criarAplicacao,
    inicializarNoNavegador
  };

  /* node:coverage disable */
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exportsApi;
  } else if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    inicializarNoNavegador(window, document);
  }
  /* node:coverage enable */
})(globalThis);
