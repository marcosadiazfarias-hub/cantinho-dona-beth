const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const config = require('../public/config.js');
const appModule = require('../public/app.js');

const {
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
} = appModule;

function createMockElement(id = '', overrides = {}) {
  const classes = new Set(overrides.initialClasses || []);
  const attributes = {};
  const listeners = {};
  const children = [];

  const el = {
    id,
    value: overrides.value ?? '',
    textContent: overrides.textContent ?? '',
    innerHTML: overrides.innerHTML ?? '',
    placeholder: overrides.placeholder ?? '',
    checked: Boolean(overrides.checked),
    style: {},
    className: '',
    focused: false,
    scrolled: false,
    selected: false,
    removed: false,
    submitted: false,
    dispatchedEvents: [],
    children,
    attributes,
    listeners,
    classList: {
      add: (...list) => list.forEach((c) => classes.add(c)),
      remove: (...list) => list.forEach((c) => classes.delete(c)),
      toggle: (c, force) => {
        if (force === undefined) {
          if (classes.has(c)) classes.delete(c);
          else classes.add(c);
          return classes.has(c);
        }
        if (force) classes.add(c);
        else classes.delete(c);
        return force;
      },
      contains: (c) => classes.has(c)
    },
    setAttribute(name, val) {
      attributes[name] = val;
    },
    getAttribute(name) {
      return attributes[name] ?? null;
    },
    addEventListener(type, fn) {
      listeners[type] = listeners[type] || [];
      listeners[type].push(fn);
    },
    appendChild(child) {
      children.push(child);
    },
    removeChild(child) {
      const idx = children.indexOf(child);
      if (idx !== -1) children.splice(idx, 1);
    },
    remove() {
      el.removed = true;
    },
    focus() {
      el.focused = true;
    },
    select() {
      el.selected = true;
    },
    scrollIntoView() {
      el.scrolled = true;
    },
    dispatchEvent(ev) {
      el.dispatchedEvents.push(ev);
      return true;
    },
    ...overrides
  };

  return el;
}

function createMockEnv({
  withDom = true,
  execCommandResult = true,
  clipboard = null,
  isSecureContext = false,
  storageThrows = false,
  formHasRequestSubmit = true,
  customConfig = config,
  now = new Date('2026-11-26T14:00:00Z'),
  DateTimeFormatCtor = Intl.DateTimeFormat
} = {}) {
  const elements = new Map();
  const radios = [
    createMockElement('radio-avi', { value: 'Pedido de Aviamentos / Armarinho', checked: true }),
    createMockElement('radio-la', { value: 'Confecção / Encomenda em Lã', checked: false }),
    createMockElement('radio-rep', { value: 'Orçamento de Reparos / Costura', checked: false }),
    createMockElement('radio-misto', { value: 'Pedido Misto (Aviamentos e Serviços)', checked: false })
  ];

  const ids = [
    'toast-container',
    'footer-phone-display',
    'contact-phone-display',
    'footer-copyright',
    'policy-company-info',
    'policy-address-info',
    'status-dot-topo',
    'status-loja-hero',
    'status-loja-localizacao',
    'produtos-filtros',
    'servicos-filtros',
    'busca-servicos',
    'produtos-grid',
    'servicos-grid',
    'floating-whatsapp-button',
    'quick-add-select',
    'header-cart-count',
    'floating-cart-pill',
    'floating-cart-text',
    'cart-summary-subtitle',
    'btn-limpar-sacola',
    'cart-items-container',
    'cart-total-estimado',
    'cart-total-nota',
    'cliente-nome',
    'cliente-bairro',
    'pedido-atendimento',
    'pedido-prazo',
    'pedido-pagamento',
    'pedido-observacoes',
    'whatsapp-preview-text',
    'orcamento',
    'orcamento-form',
    'order-modal',
    'modal-order-summary',
    'policy-modal',
    'inauguracao-modal',
    'cookie-banner',
    'btn-copy-address',
    'mobile-menu',
    'btn-mobile-menu',
    'icon-menu-open',
    'icon-menu-close'
  ];

  if (withDom) {
    ids.forEach((id) => {
      const extra = {};
      if (id === 'mobile-menu' || id === 'order-modal' || id === 'policy-modal' || id === 'inauguracao-modal' || id === 'cookie-banner' || id === 'icon-menu-close') {
        extra.initialClasses = ['hidden'];
      }
      if (id === 'btn-copy-address') {
        extra.innerHTML = '📋 Copiar Endereço';
      }
      if (id === 'orcamento-form' && formHasRequestSubmit) {
        extra.requestSubmit = function () {
          this.submitted = true;
        };
      }
      elements.set(id, createMockElement(id, extra));
    });
  }

  const docListeners = {};
  const body = createMockElement('body');
  const createdElements = [];
  const companyFields = [
    createMockElement('cf-endereco'),
    createMockElement('cf-semana'),
    createMockElement('cf-sabado'),
    createMockElement('cf-desconhecido')
  ];
  companyFields[0].setAttribute('data-company-field', 'endereco');
  companyFields[1].setAttribute('data-company-field', 'horario-semana');
  companyFields[2].setAttribute('data-company-field', 'horario-sabado');
  companyFields[3].setAttribute('data-company-field', 'desconhecido');

  const doc = {
    body,
    getElementById: (id) => (elements.has(id) ? elements.get(id) : null),
    querySelectorAll: (selector) => (selector === '[data-company-field]' ? companyFields : []),
    querySelector: (selector) => {
      if (selector === 'input[name="tipo-pedido"]:checked') {
        return radios.find((r) => r.checked) || null;
      }
      const match = selector.match(/value="([^"]+)"/);
      if (match) {
        return radios.find((r) => r.value === match[1]) || null;
      }
      return null;
    },
    createElement: (tag) => {
      const el = createMockElement(tag);
      createdElements.push(el);
      return el;
    },
    execCommand: () => execCommandResult,
    addEventListener: (type, fn) => {
      docListeners[type] = docListeners[type] || [];
      docListeners[type].push(fn);
    }
  };

  const storeData = {};
  const storage = {
    getItem(k) {
      if (storageThrows) throw new Error('Storage disabled');
      return Object.prototype.hasOwnProperty.call(storeData, k) ? storeData[k] : null;
    },
    setItem(k, v) {
      if (storageThrows) throw new Error('Quota exceeded');
      storeData[k] = String(v);
    },
    removeItem(k) {
      if (storageThrows) throw new Error('Storage disabled');
      delete storeData[k];
    }
  };

  const timeouts = [];
  const intervals = [];
  const scheduleTimeout = (fn, ms) => {
    timeouts.push({ fn, ms });
    return timeouts.length;
  };
  const scheduleInterval = (fn, ms) => {
    intervals.push({ fn, ms });
    return intervals.length;
  };

  const openedUrls = [];
  const win = {
    isSecureContext,
    CANTINHO_CONFIG: customConfig,
    localStorage: storage,
    navigator: clipboard ? { clipboard } : {},
    location: { href: 'https://cantinhodadonabeth.web.app/' },
    setTimeout: scheduleTimeout,
    setInterval: scheduleInterval,
    open(url, target, features) {
      openedUrls.push({ url, target, features });
    }
  };

  const app = criarAplicacao({
    config: customConfig,
    doc,
    win,
    storage,
    nav: win.navigator,
    scheduleTimeout,
    scheduleInterval,
    nowProvider: () => now,
    DateTimeFormatCtor
  });

  return {
    app,
    doc,
    win,
    body,
    elements,
    radios,
    storeData,
    openedUrls,
    timeouts,
    intervals,
    docListeners,
    createdElements,
    companyFields
  };
}

// ---------------------------------------------------------------------------
// 1. TESTES DAS FUNÇÕES PURAS DE DOMÍNIO
// ---------------------------------------------------------------------------

describe('app: funções puras de domínio', () => {

it('aplicarPrecoConfigurado prioriza tabela, aceita 0, rejeita inválidos e aplica fallback', () => {
  assert.equal(aplicarPrecoConfigurado({ id: 'a' }, { a: 25 }).precoRef, 25);
  assert.equal(aplicarPrecoConfigurado({ id: 'a' }, { a: 0 }).precoRef, 0);
  assert.equal(aplicarPrecoConfigurado({ id: 'a' }, { a: null }).precoRef, null);
  assert.equal(aplicarPrecoConfigurado({ id: 'a' }, { a: -5 }).precoRef, null);
  assert.equal(aplicarPrecoConfigurado({ id: 'a' }, { a: Number.NaN }).precoRef, null);
  assert.equal(aplicarPrecoConfigurado({ id: 'a' }, { a: '25' }).precoRef, null);
  assert.equal(aplicarPrecoConfigurado({ id: 'b', precoRef: 19.5 }).precoRef, 19.5);
  assert.equal(aplicarPrecoConfigurado({ id: 'c' }).precoRef, null);
});

it('sanitizarTexto, escaparHtml, normalizarBusca, formatarMoeda e formatarExibicaoTelefone', () => {
  assert.equal(sanitizarTexto(''), '');
  assert.equal(sanitizarTexto(null), '');
  assert.equal(sanitizarTexto('  <script>Ana</script>  ', 10), 'scriptAna/');

  assert.equal(escaparHtml(null), '');
  assert.equal(escaparHtml(`&<>"'`), '&amp;&lt;&gt;&quot;&#39;');

  assert.equal(normalizarBusca('  Zíper & Lãs!  '), 'ziper & las!');
  assert.equal(normalizarBusca(''), '');

  assert.match(formatarMoeda(45), /45,00/);

  assert.equal(formatarExibicaoTelefone('5548988044370'), '+55 (48) 98804-4370');
  assert.equal(formatarExibicaoTelefone('48988044370'), '+48988044370');
});

it('obterHorarioBrasilia usa Intl.DateTimeFormat, trata weekday desconhecido e fallback em erro', () => {
  const data = new Date('2026-11-26T15:30:00Z'); // Quinta-feira 12:30 BRT
  const res = obterHorarioBrasilia(data);
  assert.equal(res.diaSemana, 4);
  assert.equal(res.horaAtual, 12);
  assert.equal(res.minutoAtual, 30);

  // Testa defaults de obterHorarioBrasilia()
  const atual = obterHorarioBrasilia();
  assert.equal(typeof atual.diaSemana, 'number');

  // Testa weekday não mapeado (cai no agora.getDay())
  function FakeFmtSemDia() {
    this.formatToParts = () => [
      { type: 'weekday', value: 'Unknown' },
      { type: 'hour', value: '09' },
      { type: 'minute', value: '15' }
    ];
  }
  const semDia = obterHorarioBrasilia(data, FakeFmtSemDia);
  assert.equal(semDia.diaSemana, data.getDay());
  assert.equal(semDia.horaAtual, 9);
  assert.equal(semDia.minutoAtual, 15);

  // Testa fallback quando Intl lança erro
  function ThrowingFmt() {
    throw new Error('Timezone unsupported');
  }
  const fallback = obterHorarioBrasilia(data, ThrowingFmt);
  assert.equal(fallback.diaSemana, data.getDay());
  assert.equal(fallback.horaAtual, data.getHours());
  assert.equal(fallback.minutoAtual, data.getMinutes());
});

it('estaAbertoNoHorario valida semana, sábado, domingo e fallback de horários parciais', () => {
  assert.equal(estaAbertoNoHorario({ diaSemana: 1, horaAtual: 8, minutoAtual: 30 }), true);
  assert.equal(estaAbertoNoHorario({ diaSemana: 5, horaAtual: 17, minutoAtual: 59 }), true);
  assert.equal(estaAbertoNoHorario({ diaSemana: 5, horaAtual: 18, minutoAtual: 0 }), false);
  assert.equal(estaAbertoNoHorario({ diaSemana: 1, horaAtual: 8, minutoAtual: 29 }), false);
  assert.equal(estaAbertoNoHorario({ diaSemana: 6, horaAtual: 10, minutoAtual: 0 }), true);
  assert.equal(estaAbertoNoHorario({ diaSemana: 6, horaAtual: 13, minutoAtual: 0 }), false);
  assert.equal(estaAbertoNoHorario({ diaSemana: 0, horaAtual: 10, minutoAtual: 0 }), false);
  assert.equal(estaAbertoNoHorario({ diaSemana: 2, horaAtual: 10, minutoAtual: 0 }, {}), true);
});

it('calcularResumoItens e determinarTipoPedido cobrem todas as combinações e ignoram IDs inexistentes', () => {
  const itens = [
    { id: 'avi', tipo: 'produto', categoria: 'Armarinho & Aviamentos', precoRef: null },
    { id: 'la', tipo: 'produto', categoria: 'Confecção em Lã & Tricô', precoRef: 50 },
    { id: 'srv', tipo: 'servico', categoria: 'Barras', precoRef: 25 }
  ];

  const resumo = calcularResumoItens(
    [
      { id: 'avi', quantidade: 2 },
      { id: 'la', quantidade: 1 },
      { id: 'inexistente', quantidade: 3 }
    ],
    itens
  );
  assert.equal(resumo.totalUnidades, 3);
  assert.equal(resumo.subtotalEstimado, 50);
  assert.equal(resumo.temItemSobConsulta, true);
  assert.equal(resumo.itensDetalhados.length, 2);

  assert.equal(determinarTipoPedido([{ id: 'avi', quantidade: 1 }, { id: 'x', quantidade: 1 }], itens), 'Pedido de Aviamentos / Armarinho');
  assert.equal(determinarTipoPedido([{ id: 'la', quantidade: 1 }], itens), 'Confecção / Encomenda em Lã');
  assert.equal(determinarTipoPedido([{ id: 'srv', quantidade: 1 }], itens), 'Orçamento de Reparos / Costura');
  assert.equal(determinarTipoPedido([{ id: 'avi', quantidade: 1 }, { id: 'srv', quantidade: 1 }], itens), 'Pedido Misto (Aviamentos e Serviços)');
});

it('montarMensagemWhatsApp formata cenários com/sem itens, com/sem preço, bairro e observações', () => {
  const msgCompleta = montarMensagemWhatsApp({
    tipo: 'Pedido Misto',
    nome: 'Ana',
    bairro: 'Nova Palhoça',
    atendimento: 'Edícula',
    prazo: 'Normal',
    pagamento: 'Pix',
    observacoes: 'Linha preta',
    resumo: {
      itensDetalhados: [
        { nome: 'Barra', quantidade: 2, precoRef: 25 },
        { nome: 'Linha', quantidade: 1, precoRef: null }
      ],
      subtotalEstimado: 50,
      temItemSobConsulta: true
    }
  });
  assert.ok(msgCompleta.includes('👤 *Nome:* Ana'));
  assert.ok(msgCompleta.includes('🏡 *Bairro:* Nova Palhoça'));
  assert.ok(msgCompleta.includes('2x Barra'));
  assert.ok(msgCompleta.includes('1x Linha (sob consulta)'));
  assert.ok(msgCompleta.includes('+ itens sob consulta'));
  assert.ok(msgCompleta.includes('Linha preta'));

  const msgMinima = montarMensagemWhatsApp({
    tipo: 'Aviamentos',
    nome: '',
    bairro: '',
    atendimento: 'WhatsApp',
    prazo: 'Hoje',
    pagamento: 'Dinheiro',
    observacoes: '',
    resumo: {
      itensDetalhados: [{ nome: 'Linha', quantidade: 1, precoRef: null }],
      subtotalEstimado: 0,
      temItemSobConsulta: true
    }
  });
  assert.ok(msgMinima.includes('(informar nome)'));
  assert.equal(msgMinima.includes('Bairro:'), false);
  assert.equal(msgMinima.includes('Estimativa inicial:'), false);
  assert.equal(msgMinima.includes('Detalhes / Lista:'), false);

  const msgSemSobConsulta = montarMensagemWhatsApp({
    tipo: 'Reparos',
    nome: 'João',
    bairro: '',
    atendimento: 'Edícula',
    prazo: 'Normal',
    pagamento: 'Pix',
    observacoes: '',
    resumo: {
      itensDetalhados: [{ nome: 'Barra', quantidade: 1, precoRef: 25 }],
      subtotalEstimado: 25,
      temItemSobConsulta: false
    }
  });
  assert.ok(msgSemSobConsulta.includes('Estimativa inicial:'));
  assert.equal(msgSemSobConsulta.includes('+ itens sob consulta'), false);

  const msgSemItens = montarMensagemWhatsApp({
    tipo: 'Aviamentos',
    nome: 'Carla',
    bairro: '',
    atendimento: 'Edícula',
    prazo: 'Normal',
    pagamento: 'Pix',
    observacoes: 'Elástico 2cm',
    resumo: { itensDetalhados: [], subtotalEstimado: 0, temItemSobConsulta: false }
  });
  assert.equal(msgSemItens.includes('Itens selecionados:'), false);
});

it('criarCardCatalogoHtml e criarItemSacolaHtml renderizam estado vazio, com quantidade, produto e serviço', () => {
  const srv = { id: 's1', tipo: 'servico', categoria: 'Barras', icone: '👖', nome: 'Barra', descricao: 'Desc', prazo: '1d', precoRef: 25 };
  const prd = { id: 'p1', tipo: 'produto', categoria: 'Armarinho', icone: '🧵', nome: 'Linha', descricao: 'Desc', prazo: 'Loja', precoRef: null };

  assert.ok(criarCardCatalogoHtml(srv, 0).includes('Adicionar ao Orçamento'));
  assert.ok(criarCardCatalogoHtml(prd, 0).includes('Adicionar ao Pedido'));
  assert.ok(criarCardCatalogoHtml(prd, 0).includes('Sob consulta'));
  assert.ok(criarCardCatalogoHtml(srv, 3).includes('3 na sacola'));

  assert.ok(criarItemSacolaHtml({ ...srv, quantidade: 2 }).includes('50,00'));
  assert.ok(criarItemSacolaHtml({ ...prd, quantidade: 1 }).includes('Sob consulta'));
});

});

// ---------------------------------------------------------------------------
// 2. TESTES DO CONTROLADOR DE APLICAÇÃO (criarAplicacao)
// ---------------------------------------------------------------------------

describe('app: controlador criarAplicacao e inicialização', () => {

it('iniciar carrega sacola salva, sincroniza textos, status, filtros, seletor e eventos', () => {
  const env = createMockEnv({ now: new Date('2026-11-26T14:00:00Z') }); // Quinta 11h BRT -> aberto
  env.storeData[STORAGE_KEY_SACOLA] = JSON.stringify({
    itens: [
      { id: 'prd-linhas', quantidade: 2 },
      { id: 'invalido', quantidade: 1 },
      { id: 'srv-barra-jeans', quantidade: 0 }
    ],
    salvoEm: new Date('2026-11-26T14:00:00Z').getTime()
  });

  env.app.iniciar();

  assert.deepEqual(env.app.obterSacola(), [{ id: 'prd-linhas', quantidade: 2 }]);
  assert.ok(env.elements.get('footer-copyright').textContent.includes('70.242.643/0001-27'));
  assert.ok(env.elements.get('policy-company-info').textContent.includes('ELIZABETH DIAZ GONCALVES'));
  assert.ok(env.companyFields[0].textContent.includes('Nova Palhoça'));
  assert.equal(env.companyFields[1].textContent, '08h30 às 18h00');
  assert.ok(env.elements.get('status-loja-hero').textContent.includes('Aberto agora'));
  assert.ok(env.elements.get('produtos-filtros').innerHTML.includes('Armarinho &amp; Aviamentos'));
  assert.ok(env.elements.get('servicos-filtros').innerHTML.includes('Barras'));
  assert.ok(env.elements.get('quick-add-select').innerHTML.includes('Aviamentos & Armarinho'));
  assert.equal(env.intervals.length, 1);

  // Testa listeners de clique no backdrop dos modais e tecla Escape
  const orderModal = env.elements.get('order-modal');
  orderModal.classList.remove('hidden');
  orderModal.listeners.click[0]({ target: {} }); // clique interno não fecha
  assert.equal(orderModal.classList.contains('hidden'), false);
  orderModal.listeners.click[0]({ target: orderModal }); // clique no backdrop fecha
  assert.equal(orderModal.classList.contains('hidden'), true);

  const policyModal = env.elements.get('policy-modal');
  env.app.abrirModalPolitica();
  assert.equal(policyModal.classList.contains('hidden'), false);
  assert.equal(env.body.classList.contains('overflow-hidden'), true);
  policyModal.listeners.click[0]({ target: {} });
  assert.equal(policyModal.classList.contains('hidden'), false);
  policyModal.listeners.click[0]({ target: policyModal });
  assert.equal(policyModal.classList.contains('hidden'), true);

  // Tecla que não é Escape não fecha
  env.app.abrirModalPolitica();
  env.docListeners.keydown[0]({ key: 'Enter' });
  assert.equal(policyModal.classList.contains('hidden'), false);

  // Tecla Escape fecha modais e menu mobile
  env.app.toggleMobileMenu();
  env.docListeners.keydown[0]({ key: 'Escape' });
  assert.equal(policyModal.classList.contains('hidden'), true);
  assert.equal(env.elements.get('mobile-menu').classList.contains('hidden'), true);
});

it('abre o aviso de inauguração até 19/12 e não o exibe a partir de 20/12', () => {
  const env = createMockEnv({ now: new Date('2026-12-19T15:00:00Z') });
  env.app.iniciar();

  const modal = env.elements.get('inauguracao-modal');
  assert.equal(modal.classList.contains('hidden'), false);
  assert.equal(env.body.classList.contains('overflow-hidden'), true);

  modal.listeners.click[0]({ target: modal });
  assert.equal(modal.classList.contains('hidden'), true);
  env.app.abrirModalInauguracao();
  assert.equal(modal.classList.contains('hidden'), false);

  const depoisDaInauguracao = createMockEnv({ now: new Date('2026-12-20T00:00:00-03:00') });
  depoisDaInauguracao.app.iniciar();
  assert.equal(depoisDaInauguracao.elements.get('inauguracao-modal').classList.contains('hidden'), true);
});

it('oculta o WhatsApp flutuante enquanto a seção de orçamento está visível', () => {
  const env = createMockEnv();
  let callbackObserver;
  let alvoObservado;

  env.win.IntersectionObserver = class {
    constructor(callback) {
      callbackObserver = callback;
    }

    observe(target) {
      alvoObservado = target;
    }
  };
  env.app.iniciar();

  const secaoOrcamento = env.elements.get('orcamento');
  const botaoWhatsApp = env.elements.get('floating-whatsapp-button');
  assert.equal(alvoObservado, secaoOrcamento);

  callbackObserver([{ target: secaoOrcamento, isIntersecting: true }]);
  assert.equal(botaoWhatsApp.classList.contains('hidden'), true);

  callbackObserver([{ target: secaoOrcamento, isIntersecting: false }]);
  assert.equal(botaoWhatsApp.classList.contains('hidden'), false);
});

it('status de funcionamento fora do horário exibe recados no WhatsApp', () => {
  const env = createMockEnv({ now: new Date('2026-11-29T15:00:00Z') }); // Domingo
  env.app.atualizarStatusFuncionamento();
  assert.equal(env.elements.get('status-loja-localizacao').textContent, 'Recados no WhatsApp');
  assert.equal(env.elements.get('status-dot-topo').classList.contains('bg-dourado'), true);
});

it('carregarSacolaSalva trata ausência de dados, formato inválido, expiração de 12h e erro de storage', () => {
  const agora = new Date('2026-11-26T14:00:00Z');
  const env = createMockEnv({ now: agora });
  env.app.carregarSacolaSalva();
  assert.deepEqual(env.app.obterSacola(), []);

  env.storeData[STORAGE_KEY_SACOLA] = JSON.stringify({ invalido: true });
  env.app.carregarSacolaSalva();
  assert.deepEqual(env.app.obterSacola(), []);

  env.storeData[STORAGE_KEY_SACOLA] = JSON.stringify([{ id: 'prd-linhas', quantidade: 1 }]);
  env.app.carregarSacolaSalva();
  assert.deepEqual(env.app.obterSacola(), []);

  env.storeData[STORAGE_KEY_SACOLA] = JSON.stringify({
    itens: [{ id: 'prd-linhas', quantidade: 1 }],
    salvoEm: agora.getTime() - PRAZO_EXPIRACAO_SACOLA_MS - 1
  });
  env.app.carregarSacolaSalva();
  assert.deepEqual(env.app.obterSacola(), []);
  assert.equal(env.storeData[STORAGE_KEY_SACOLA], undefined);

  env.storeData[STORAGE_KEY_SACOLA] = JSON.stringify({
    itens: [{ id: 'prd-linhas', quantidade: 1 }],
    salvoEm: 'invalido'
  });
  env.app.carregarSacolaSalva();
  assert.deepEqual(env.app.obterSacola(), []);

  env.storeData[STORAGE_KEY_SACOLA] = '{json quebrado';
  env.app.carregarSacolaSalva();
  assert.deepEqual(env.app.obterSacola(), []);

  const appSemRemove = criarAplicacao({
    config,
    doc: env.doc,
    win: env.win,
    storage: {
      getItem: () => JSON.stringify({
        itens: [{ id: 'prd-linhas', quantidade: 1 }],
        salvoEm: agora.getTime() - PRAZO_EXPIRACAO_SACOLA_MS - 10
      }),
      setItem: () => {}
    },
    nowProvider: () => agora
  });
  appSemRemove.carregarSacolaSalva();
  assert.deepEqual(appSemRemove.obterSacola(), []);

  const envErr = createMockEnv({ storageThrows: true });
  envErr.app.adicionarItem('prd-linhas', true); // salvarSacola captura erro sem quebrar
  envErr.app.carregarSacolaSalva();
  assert.deepEqual(envErr.app.obterSacola(), []);
});

it('verificarAvisoCookies, aceitarCookies e recusarCookies controlam exibição e consentimento LGPD', () => {
  const env = createMockEnv();
  const banner = env.elements.get('cookie-banner');

  env.app.verificarAvisoCookies();
  assert.equal(banner.classList.contains('hidden'), false);

  env.app.adicionarItem('prd-linhas', true);
  env.app.aceitarCookies();
  assert.equal(banner.classList.contains('hidden'), true);
  assert.equal(env.storeData[STORAGE_KEY_COOKIES], '1');
  assert.ok(env.storeData[STORAGE_KEY_SACOLA]);

  env.app.verificarAvisoCookies();
  assert.equal(banner.classList.contains('hidden'), true);

  env.app.recusarCookies();
  assert.equal(banner.classList.contains('hidden'), true);
  assert.equal(env.storeData[STORAGE_KEY_COOKIES], '0');
  assert.equal(env.storeData[STORAGE_KEY_SACOLA], undefined);

  env.app.verificarAvisoCookies();
  assert.equal(banner.classList.contains('hidden'), true);

  // Com recusa ativa, não salva nem carrega sacola do localStorage
  env.app.adicionarItem('prd-linhas', true);
  assert.equal(env.storeData[STORAGE_KEY_SACOLA], undefined);
  env.app.carregarSacolaSalva();
  assert.deepEqual(env.app.obterSacola(), []);

  // Aceitar com sacola vazia não grava STORAGE_KEY_SACOLA
  env.app.aceitarCookies();
  assert.equal(env.storeData[STORAGE_KEY_SACOLA], undefined);

  const envErr = createMockEnv({ storageThrows: true });
  envErr.app.verificarAvisoCookies();
  assert.equal(envErr.elements.get('cookie-banner').classList.contains('hidden'), false);
  envErr.app.aceitarCookies();
  assert.equal(envErr.elements.get('cookie-banner').classList.contains('hidden'), true);
  envErr.app.recusarCookies();
  assert.equal(envErr.elements.get('cookie-banner').classList.contains('hidden'), true);

  const appSemRemove = criarAplicacao({
    config,
    doc: env.doc,
    win: env.win,
    storage: { getItem: () => null, setItem: () => {} }
  });
  appSemRemove.recusarCookies();
});

it('filtros, busca de produtos e estado vazio funcionam corretamente', () => {
  const env = createMockEnv();
  env.app.selecionarFiltroProduto('Armarinho & Aviamentos');
  assert.ok(env.elements.get('produtos-grid').innerHTML.includes('Linhas de Costura'));
  assert.equal(env.elements.get('produtos-grid').innerHTML.includes('Toucas e Gorros'), false);

  env.app.selecionarFiltroProduto('Todos');
  env.app.filtrarBuscaProdutos('touca');
  assert.ok(env.elements.get('produtos-grid').innerHTML.includes('Toucas e Gorros'));

  env.app.filtrarBuscaProdutos('termo-inexistente-xyz');
  assert.ok(env.elements.get('produtos-grid').innerHTML.includes('Nenhum produto encontrado'));

  env.app.filtrarBuscaProdutos('');
  env.app.selecionarFiltroServico('Barras');
  assert.ok(env.elements.get('servicos-grid').innerHTML.includes('Barra Simples de Calça'));
});

it('busca serviços por nome ou categoria a partir de 3 caracteres e limpa os filtros', () => {
  const env = createMockEnv();
  const grid = env.elements.get('servicos-grid');

  env.app.filtrarBuscaServicos('ba');
  assert.ok(grid.innerHTML.includes('Troca de Zíper de Saia / Vestido'));

  env.app.filtrarBuscaServicos('barra');
  assert.ok(grid.innerHTML.includes('Barra Simples de Calça'));
  assert.equal(grid.innerHTML.includes('Ajuste de Cintura / Cós'), false);

  env.app.filtrarBuscaServicos('zíperes');
  assert.ok(grid.innerHTML.includes('Troca de Zíper de Saia / Vestido'));
  assert.equal(grid.innerHTML.includes('Barra Simples de Calça'), false);

  env.app.filtrarBuscaServicos('servico-inexistente');
  assert.ok(grid.innerHTML.includes('Não existe serviço com esse nome ou categoria.'));

  env.app.selecionarFiltroServico('Barras');
  env.elements.get('busca-servicos').value = 'barra';
  env.app.limparBuscaServicos();
  assert.equal(env.elements.get('busca-servicos').value, '');
  assert.ok(grid.innerHTML.includes('Barra Simples de Calça'));
  assert.ok(grid.innerHTML.includes('Ajuste de Cintura / Cós'));
  assert.ok(env.elements.get('servicos-filtros').innerHTML.includes('Todos'));
});

it('operações da sacola (adicionar, incrementar, decrementar, remover, limpar, totais e toasts)', () => {
  const env = createMockEnv();

  // Ignora item inexistente e alterarQuantidade em item não presente
  env.app.adicionarItem('nao-existe');
  env.app.alterarQuantidade('nao-existe', 1);
  env.app.limparSacola(); // sacola vazia: no-op
  assert.equal(env.app.obterSacola().length, 0);

  // 1 item sob consulta -> plural singular ("1 item") + total "Sob consulta"
  env.app.adicionarItem('prd-linhas');
  assert.equal(env.elements.get('floating-cart-text').textContent, '1 item no pedido');
  assert.equal(env.elements.get('cart-summary-subtitle').textContent, '1 item selecionado para o pedido');
  assert.equal(env.elements.get('cart-total-estimado').textContent, 'Sob consulta');
  assert.equal(env.timeouts.length, 1);

  // Executa callbacks do toast (fade + remove)
  env.timeouts[0].fn();
  assert.equal(env.timeouts.length, 2);
  assert.equal(env.createdElements[0].classList.contains('toast-fade-out'), true);
  env.timeouts[1].fn();
  assert.equal(env.createdElements[0].removed, true);

  // Incrementar mesmo item e adicionar item precificado (misto com consulta)
  env.app.adicionarItem('prd-linhas', true);
  assert.equal(env.app.obterQuantidadeNaSacola('prd-linhas'), 2);

  env.app.adicionarItem('srv-barra-jeans', true);
  assert.equal(env.elements.get('floating-cart-text').textContent, '3 itens no pedido');
  assert.ok(env.elements.get('cart-total-estimado').textContent.includes('+ consulta'));

  // Remover item sob consulta -> apenas itens com valor base
  env.app.removerItem('prd-linhas');
  assert.equal(env.elements.get('cart-total-estimado').textContent.includes('+ consulta'), false);
  assert.ok(env.elements.get('cart-total-estimado').textContent.includes('15,00'));

  // Alterar quantidade (+1, depois -2 até remover)
  env.app.alterarQuantidade('srv-barra-jeans', 1);
  assert.equal(env.app.obterQuantidadeNaSacola('srv-barra-jeans'), 2);
  env.app.alterarQuantidade('srv-barra-jeans', -2);
  assert.equal(env.app.obterQuantidadeNaSacola('srv-barra-jeans'), 0);

  // Adicionar e limpar sacola
  env.app.adicionarItem('prd-touca-la', true);
  env.app.limparSacola();
  assert.equal(env.app.obterSacola().length, 0);
  assert.equal(env.elements.get('floating-cart-pill').classList.contains('hidden'), true);
});

it('atalho do hero, seletor rápido, encomenda personalizada e envio do formulário', () => {
  const env = createMockEnv();

  env.app.adicionarAtalhoHero('prd-linhas');
  assert.equal(env.elements.get('orcamento').scrolled, true);

  env.elements.get('quick-add-select').value = '';
  env.app.adicionarDoSeletorRapido(); // sem valor: no-op
  env.elements.get('quick-add-select').value = 'prd-touca-la';
  env.app.adicionarDoSeletorRapido();
  assert.equal(env.app.obterQuantidadeNaSacola('prd-touca-la'), 1);

  // Encomenda personalizada (obs vazia e obs já preenchida)
  env.app.iniciarEncomendaPersonalizada();
  assert.equal(env.radios[1].checked, true);
  env.timeouts.at(-1).fn();
  assert.equal(env.elements.get('pedido-observacoes').focused, true);
  assert.ok(env.elements.get('pedido-observacoes').placeholder.includes('casaquinho'));

  env.elements.get('pedido-observacoes').value = 'Já preenchido';
  env.elements.get('pedido-observacoes').placeholder = 'original';
  env.app.iniciarEncomendaPersonalizada();
  env.timeouts.at(-1).fn();
  assert.equal(env.elements.get('pedido-observacoes').placeholder, 'original');

  // dispararEnvioPeloFormulario com requestSubmit
  env.app.dispararEnvioPeloFormulario();
  assert.equal(env.elements.get('orcamento-form').submitted, true);

  // dispararEnvioPeloFormulario sem requestSubmit (fallback dispatchEvent)
  const envFallbackForm = createMockEnv({ formHasRequestSubmit: false });
  envFallbackForm.app.dispararEnvioPeloFormulario();
  assert.equal(envFallbackForm.elements.get('orcamento-form').dispatchedEvents.length, 1);
});

it('enviarPedidoWhatsApp valida campos, abre WhatsApp/modal, reabre e limpa sacola ao fechar', () => {
  const env = createMockEnv();
  const fakeEvent = { preventDefault() {} };

  // Sem nome -> foca campo nome
  env.app.enviarPedidoWhatsApp(fakeEvent);
  assert.equal(env.elements.get('cliente-nome').focused, true);
  assert.equal(env.openedUrls.length, 0);

  // Com nome mas sem sacola e sem observações -> foca observações
  env.elements.get('cliente-nome').value = 'Maria';
  env.app.enviarPedidoWhatsApp(fakeEvent);
  assert.equal(env.elements.get('pedido-observacoes').focused, true);
  assert.equal(env.openedUrls.length, 0);

  // reabrirWhatsAppModal sem URL gerada ainda -> no-op
  env.app.reabrirWhatsAppModal();
  assert.equal(env.openedUrls.length, 0);

  // Envio válido
  env.app.adicionarItem('srv-barra-jeans', true);
  env.elements.get('pedido-observacoes').value = 'Calça azul';
  env.app.enviarPedidoWhatsApp(fakeEvent);

  assert.equal(env.openedUrls.length, 1);
  assert.ok(env.openedUrls[0].url.startsWith('https://wa.me/5548988044370?text='));
  assert.equal(env.elements.get('order-modal').classList.contains('hidden'), false);
  assert.ok(env.elements.get('modal-order-summary').textContent.includes('Maria'));

  // Reabrir WhatsApp pelo modal
  env.app.reabrirWhatsAppModal();
  assert.equal(env.openedUrls.length, 2);

  // Fechar mantendo sacola
  env.app.fecharModalPedido(false);
  assert.equal(env.elements.get('order-modal').classList.contains('hidden'), true);
  assert.equal(env.app.obterSacola().length, 1);

  // Fechar limpando sacola e observações
  env.app.fecharModalPedido(true);
  assert.equal(env.app.obterSacola().length, 0);
  assert.equal(env.elements.get('pedido-observacoes').value, '');
});

it('copiarTexto, copiarResumoPedido, copyAddress, copiarTelefone, compartilhar e abrirWhatsAppDireto', async () => {
  // 1. Via Clipboard API em contexto seguro
  const copied = [];
  const envSecure = createMockEnv({
    isSecureContext: true,
    clipboard: {
      writeText: async (text) => {
        copied.push(text);
      }
    }
  });
  envSecure.elements.get('cliente-nome').value = 'João';
  envSecure.elements.get('pedido-observacoes').value = 'Zíper 20cm';
  envSecure.app.enviarPedidoWhatsApp({ preventDefault() {} });

  // Copiar resumo usando último enviado (modal) vs resumo atual (formulário)
  await envSecure.app.copiarResumoPedido(true);
  envSecure.elements.get('pedido-observacoes').value = 'Novo detalhe';
  await envSecure.app.copiarResumoPedido(false);
  assert.ok(copied[0].includes('Zíper 20cm'));
  assert.ok(copied[1].includes('Novo detalhe'));

  await envSecure.app.copyAddress();
  assert.equal(envSecure.elements.get('btn-copy-address').innerHTML, '✅ Endereço Copiado!');
  envSecure.timeouts.forEach((t) => t.fn()); // restaura label do botão e fecha toasts
  assert.equal(envSecure.elements.get('btn-copy-address').innerHTML, '📋 Copiar Endereço');

  await envSecure.app.copiarTelefone();
  assert.equal(copied.at(-1), '+55 (48) 98804-4370');

  envSecure.app.compartilharComVizinho();
  assert.ok(envSecure.openedUrls.at(-1).url.startsWith('https://wa.me/?text='));

  envSecure.app.abrirWhatsAppDireto();
  assert.ok(envSecure.openedUrls.at(-1).url.includes('d%C3%BAvida'));

  envSecure.app.abrirWhatsAppDireto('Mensagem personalizada');
  assert.ok(envSecure.openedUrls.at(-1).url.includes('Mensagem%20personalizada'));

  // 2. Fallback execCommand com sucesso
  const envFallbackOk = createMockEnv({ isSecureContext: false, execCommandResult: true });
  await envFallbackOk.app.copiarTexto('teste');

  // 3. Fallback execCommand com falha (cobre blocos .catch)
  const envFallbackFail = createMockEnv({ isSecureContext: false, execCommandResult: false });
  await envFallbackFail.app.copiarResumoPedido();
  await envFallbackFail.app.copyAddress();
  await envFallbackFail.app.copiarTelefone();
  assert.ok(envFallbackFail.createdElements.some((el) => el.textContent.includes('Não foi possível copiar')));
});

it('toggleMobileMenu e fecharMobileMenu alternam classes e atributos ARIA', () => {
  const env = createMockEnv();
  const menu = env.elements.get('mobile-menu');
  const btn = env.elements.get('btn-mobile-menu');

  assert.equal(menu.classList.contains('hidden'), true);
  env.app.toggleMobileMenu();
  assert.equal(menu.classList.contains('hidden'), false);
  assert.equal(btn.attributes['aria-expanded'], 'true');

  env.app.toggleMobileMenu();
  assert.equal(menu.classList.contains('hidden'), true);
  assert.equal(btn.attributes['aria-expanded'], 'false');

  env.app.toggleMobileMenu();
  env.app.fecharMobileMenu();
  assert.equal(menu.classList.contains('hidden'), true);
});

it('despacha ações declarativas com argumentos, valores e eventos correspondentes', () => {
  const env = createMockEnv();
  env.app.iniciar();

  function dispatch(type, actionName, { args, message, value, target } = {}) {
    const attributes = { [`data-action-${type}`]: actionName };
    if (args !== undefined) attributes['data-action-args'] = JSON.stringify(args);
    if (message !== undefined) attributes['data-action-message'] = message;
    const control = {
      value,
      getAttribute: (name) => attributes[name] ?? null,
      hasAttribute: (name) => Object.prototype.hasOwnProperty.call(attributes, name)
    };
    const eventTarget = target || {
      closest: (selector) => selector === `[data-action-${type}]` ? control : null
    };
    let prevented = false;
    const event = {
      type,
      target: eventTarget,
      preventDefault() {
        prevented = true;
      }
    };

    env.docListeners[type][0](event);
    return { event, wasPrevented: () => prevented };
  }

  dispatch('click', 'adicionarAtalhoHero', { args: ['prd-linhas'] });
  assert.equal(env.app.obterQuantidadeNaSacola('prd-linhas'), 1);

  dispatch('click', 'abrirWhatsAppDireto', { message: 'Mensagem do atalho' });
  assert.ok(decodeURIComponent(env.openedUrls.at(-1).url).includes('Mensagem do atalho'));

  dispatch('input', 'filtrarBuscaProdutos', { value: 'zíper' });
  assert.ok(env.elements.get('produtos-grid').innerHTML.includes('Zíperes'));

  const submit = dispatch('submit', 'enviarPedidoWhatsApp');
  assert.equal(submit.wasPrevented(), true);
  assert.equal(env.elements.get('cliente-nome').focused, true);

  const image = createMockElement('logo', { nextElementSibling: createMockElement('fallback') });
  const imageTarget = {
    closest: (selector) => selector === '[data-action-error]' ? imageTarget : null,
    classList: image.classList,
    nextElementSibling: image.nextElementSibling,
    getAttribute: (name) => name === 'data-action-error' ? 'mostrarLogoReserva' : null,
    hasAttribute: (name) => name === 'data-action-error'
  };
  imageTarget.classList.add('hidden');
  env.docListeners.error[0]({ type: 'error', target: imageTarget });
  assert.equal(imageTarget.classList.contains('hidden'), true);
  assert.equal(imageTarget.nextElementSibling.classList.contains('hidden'), false);

  env.app.mostrarLogoReserva({ target: { classList: imageTarget.classList } });
  assert.equal(imageTarget.classList.contains('hidden'), true);
  env.app.fecharMobileMenuEAbrirPolitica();
  assert.equal(env.elements.get('policy-modal').classList.contains('hidden'), false);

  dispatch('input', 'atualizarPreviaMensagem');
  env.docListeners.click[0]({ type: 'click', target: null });
  env.docListeners.click[0]({ type: 'click', target: {} });
  env.docListeners.click[0]({ type: 'click', target: { closest: () => null } });
  env.docListeners.click[0]({
    type: 'click',
    target: {
      closest: () => ({
        getAttribute: () => 'acaoInexistente',
        hasAttribute: () => false
      })
    }
  });
});

it('aplicação tolera DOM incompleto/ausente e configuração vazia sem lançar erros', async () => {
  const envEmpty = createMockEnv({
    withDom: false,
    customConfig: {},
    isSecureContext: true,
    clipboard: { writeText: async () => {} }
  });
  // Simula radios inexistentes e doc.body ausente
  envEmpty.radios.length = 0;
  envEmpty.doc.body = null;

  envEmpty.app.iniciar();
  envEmpty.app.mostrarToast('oi');
  envEmpty.app.atualizarTextosTelefone();
  envEmpty.app.atualizarStatusFuncionamento();
  envEmpty.app.renderizarFiltrosProdutos();
  envEmpty.app.renderizarFiltrosServicos();
  envEmpty.app.renderizarProdutos();
  envEmpty.app.renderizarServicos();
  envEmpty.app.popularSeletorRapido();
  envEmpty.app.renderizarSacola();
  envEmpty.app.atualizarPreviaMensagem();
  envEmpty.app.adicionarAtalhoHero('inexistente');
  envEmpty.app.adicionarDoSeletorRapido();
  envEmpty.app.iniciarEncomendaPersonalizada();
  envEmpty.timeouts.forEach((t) => t.fn());
  envEmpty.app.dispararEnvioPeloFormulario();
  envEmpty.app.enviarPedidoWhatsApp({ preventDefault() {} });
  envEmpty.app.fecharModalPedido(true);
  envEmpty.app.abrirModalPolitica();
  envEmpty.app.fecharModalPolitica();
  envEmpty.app.toggleMobileMenu();
  envEmpty.app.fecharMobileMenu();
  await envEmpty.app.copyAddress();

  // Testa enviarPedidoWhatsApp quando campos existem mas modal/summary não
  const envParcial = createMockEnv({ withDom: false });
  envParcial.radios.length = 0;
  envParcial.elements.set('cliente-nome', createMockElement('cliente-nome', { value: 'Bia' }));
  envParcial.elements.set('pedido-observacoes', createMockElement('pedido-observacoes', { value: '' }));
  envParcial.app.enviarPedidoWhatsApp({ preventDefault() {} }); // cai em sacola vazia + sem obs
  envParcial.elements.set('pedido-observacoes', createMockElement('pedido-observacoes', { value: 'Agulha' }));
  envParcial.app.enviarPedidoWhatsApp({ preventDefault() {} }); // envia mesmo sem modal no DOM
  assert.equal(envParcial.openedUrls.length, 1);

  // Testa radio ausente em sincronizarTipoPedidoComSacola com item na sacola
  envParcial.app.adicionarItem('prd-linhas', true);
  assert.equal(envParcial.app.obterSacola().length, 1);

  // Testa menu-mobile sem btn/icons
  envParcial.elements.set('mobile-menu', createMockElement('mobile-menu', { initialClasses: ['hidden'] }));
  envParcial.app.toggleMobileMenu();
  assert.equal(envParcial.elements.get('mobile-menu').classList.contains('hidden'), false);
});

it('criarAplicacao usa defaults sem argumentos e inicializarNoNavegador vincula globais e DOMContentLoaded', (t) => {
  // Testa criarAplicacao com objeto vazio usando globais temporários (com e sem CANTINHO_CONFIG)
  const env = createMockEnv();
  const prevDoc = globalThis.document;
  const prevStorage = globalThis.localStorage;
  const prevConfig = globalThis.CANTINHO_CONFIG;
  t.after(() => {
    if (prevDoc === undefined) delete globalThis.document;
    else globalThis.document = prevDoc;
    if (prevStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = prevStorage;
    globalThis.CANTINHO_CONFIG = prevConfig;
  });

  globalThis.document = env.doc;
  globalThis.localStorage = env.win.localStorage;

  const appDefault = criarAplicacao();
  appDefault.atualizarStatusFuncionamento();
  assert.equal(typeof appDefault.iniciar, 'function');

  delete globalThis.CANTINHO_CONFIG;
  const appSemConfig = criarAplicacao();
  assert.equal(appSemConfig.obterSacola().length, 0);

  // Testa inicializarNoNavegador com timers no win e fallback para timers globais
  const envNav = createMockEnv();
  const browserApp = inicializarNoNavegador(envNav.win, envNav.doc);
  assert.equal(envNav.win.adicionarItem, browserApp.adicionarItem);
  assert.equal(envNav.win.abrirModalPolitica, browserApp.abrirModalPolitica);
  assert.equal(envNav.docListeners.DOMContentLoaded.length, 1);

  envNav.docListeners.DOMContentLoaded[0]();
  assert.ok(envNav.elements.get('produtos-grid').innerHTML.includes('Linhas de Costura'));

  const envSemTimers = createMockEnv();
  delete envSemTimers.win.setTimeout;
  delete envSemTimers.win.setInterval;
  const appFallbackTimers = inicializarNoNavegador(envSemTimers.win, envSemTimers.doc);
  assert.equal(typeof appFallbackTimers.iniciar, 'function');

  assert.equal(EMPRESA_PADRAO.cnpj, '70.242.643/0001-27');
});
});
