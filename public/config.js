/**
 * ============================================================================
 * ARQUIVO CENTRAL DE CONFIGURAÇÃO E PRECIFICAÇÃO — CANTINHO DA DONA BETH
 * ============================================================================
 * Edite apenas este arquivo para atualizar:
 *  1. Tabela de preços de referência (seção `precos`)
 *  2. Telefone do WhatsApp, endereço e horários (seção `empresa`)
 *  3. Itens do catálogo de aviamentos, peças em lã e reparos (`produtos` e `servicos`)
 *
 * Dica: Use `null` em qualquer preço para exibir "Sob consulta".
 *       Para valores em reais, use número (ex: 25 ou 29.90).
 */
const CANTINHO_CONFIG = {
  empresa: {
    razaoSocial: '70.242.643 ELIZABETH DIAZ GONCALVES',
    cnpj: '70.242.643/0001-27',
    whatsapp: '5548988044370',
    endereco: 'R. Adelina Vargas Petzold, 118 Casa 2 - Bairro Nova Palhoça, Palhoça/SC',
    horarios: {
      semana: { inicioHora: 8, inicioMinuto: 30, fimHora: 18, fimMinuto: 0, texto: '08h30 às 18h00' },
      sabado: { inicioHora: 8, inicioMinuto: 30, fimHora: 13, fimMinuto: 0, texto: '08h30 às 13h00' }
    }
  },

  /**
   * TABELA CENTRAL DE PRECIFICAÇÃO (Valores de referência em R$ ou `null` para "Sob consulta")
   */
  precos: {
    // --- Armarinho & Aviamentos ---
    'prd-linhas': null,
    'prd-ziperes-botoes': null,
    'prd-elasticos-fitas': null,
    'prd-novelos-la': null,
    'prd-agulhas-kit': null,
    'prd-colas-acessorios': null,

    // --- Confecção em Lã & Tricô ---
    'prd-touca-la': 45,
    'prd-cachecol-gola': 65,
    'prd-casaquinho-bebe': 85,
    'prd-manta-xale': null,

    // --- Reparos e Ajustes de Costura ---
    'srv-barra-jeans': 25,
    'srv-barra-social': 30,
    'srv-ziper': 30,
    'srv-botoes-elastico': 15,
    'srv-ajuste-cintura': 35,
    'srv-ajuste-mangas': 30,
    'srv-pequenos-reparos': 18,
    'srv-roupa-festa': null
  },

  // Catálogo Principal: Aviamentos, Armarinho & Confecção em Lã
  produtos: [
    {
      id: 'prd-linhas',
      tipo: 'produto',
      categoria: 'Armarinho & Aviamentos',
      icone: '🧵',
      nome: 'Linhas de Costura e Pesponto',
      descricao: 'Retrós de linha comum, linha para jeans, pesponto e fios em diversas cores para costura à mão ou máquina.',
      prazo: 'Pronta entrega na loja',
      unidade: 'item'
    },
    {
      id: 'prd-ziperes-botoes',
      tipo: 'produto',
      categoria: 'Armarinho & Aviamentos',
      icone: '🧷',
      nome: 'Zíperes, Botões e Colchetes',
      descricao: 'Zíperes comuns, invisíveis e reforçados, botões de diversos modelos, colchetes e alfinetes de segurança.',
      prazo: 'Pronta entrega na loja',
      unidade: 'item'
    },
    {
      id: 'prd-elasticos-fitas',
      tipo: 'produto',
      categoria: 'Armarinho & Aviamentos',
      icone: '🎀',
      nome: 'Elásticos, Fitas de Cetim e Viés',
      descricao: 'Elásticos por metro (várias larguras), fitas de cetim, viés, cordões e rendas para acabamento e artesanato.',
      prazo: 'Pronta entrega na loja',
      unidade: 'metro/item'
    },
    {
      id: 'prd-novelos-la',
      tipo: 'produto',
      categoria: 'Armarinho & Aviamentos',
      icone: '🪅',
      nome: 'Novelos de Lã e Fios de Algodão',
      descricao: 'Lãs macias, fios de algodão e barbantes para tricô e crochê — consulte as cores disponíveis no momento.',
      prazo: 'Pronta entrega na loja',
      unidade: 'novelo'
    },
    {
      id: 'prd-agulhas-kit',
      tipo: 'produto',
      categoria: 'Armarinho & Aviamentos',
      icone: '🪡',
      nome: 'Agulhas, Alfinetes e Kit Costura',
      descricao: 'Agulhas de mão, máquina, tricô e crochê, alfinetes, fita métrica, passador de linha e abridor de casas.',
      prazo: 'Pronta entrega na loja',
      unidade: 'item'
    },
    {
      id: 'prd-colas-acessorios',
      tipo: 'produto',
      categoria: 'Armarinho & Aviamentos',
      icone: '🧴',
      nome: 'Colas para Tecido, Velcro e Entretela',
      descricao: 'Cola pano, cola universal, velcro por metro, entretelas e pequenos acessórios para costura e artesanato.',
      prazo: 'Pronta entrega na loja',
      unidade: 'item'
    },
    {
      id: 'prd-touca-la',
      tipo: 'produto',
      categoria: 'Confecção em Lã & Tricô',
      icone: '🧶',
      nome: 'Toucas e Gorros em Tricô',
      descricao: 'Peças artesanais feitas à mão em lã macia, adulto ou infantil. Pronta entrega ou sob encomenda na sua cor.',
      prazo: 'Pronta entrega / Encomenda',
      unidade: 'unidade'
    },
    {
      id: 'prd-cachecol-gola',
      tipo: 'produto',
      categoria: 'Confecção em Lã & Tricô',
      icone: '🧣',
      nome: 'Cachecóis e Golas Artesanais',
      descricao: 'Quentinhos e confortáveis para os dias frios, confeccionados à mão em diversos pontos e cores.',
      prazo: 'Pronta entrega / Encomenda',
      unidade: 'unidade'
    },
    {
      id: 'prd-casaquinho-bebe',
      tipo: 'produto',
      categoria: 'Confecção em Lã & Tricô',
      icone: '👶',
      nome: 'Casaquinho e Sapatinho de Bebê',
      descricao: 'Confecção delicada em lã antialérgica, ideal para saída de maternidade e presentes especiais.',
      prazo: 'Sob encomenda',
      unidade: 'peça'
    },
    {
      id: 'prd-manta-xale',
      tipo: 'produto',
      categoria: 'Confecção em Lã & Tricô',
      icone: '🛋️',
      nome: 'Mantas e Xales em Lã',
      descricao: 'Mantas de bebê, xales e peças artesanais em tricô feitas sob medida com acabamento caprichado.',
      prazo: 'Sob encomenda',
      unidade: 'peça'
    }
  ],

  // Atividade Complementar: Reparos e Ajustes de Costura
  servicos: [
    {
      id: 'srv-barra-jeans',
      tipo: 'servico',
      categoria: 'Barras',
      icone: '👖',
      nome: 'Barra de Calça Jeans',
      descricao: 'Barra simples ou mantendo a barra original desfiada/pespontada do jeans.',
      prazo: '1 a 2 dias úteis',
      unidade: 'peça'
    },
    {
      id: 'srv-barra-social',
      tipo: 'servico',
      categoria: 'Barras',
      icone: '👗',
      nome: 'Barra Social / Vestido / Tecido Fino',
      descricao: 'Barra invisível à mão ou na máquina para calças sociais, saias e vestidos.',
      prazo: '1 a 3 dias úteis',
      unidade: 'peça'
    },
    {
      id: 'srv-ziper',
      tipo: 'servico',
      categoria: 'Zíperes & Botões',
      icone: '🧥',
      nome: 'Troca de Zíper',
      descricao: 'Substituição de zíper em calças, saias, shorts, bermudas, uniformes ou jaquetas.',
      prazo: '2 a 3 dias úteis',
      unidade: 'peça'
    },
    {
      id: 'srv-botoes-elastico',
      tipo: 'servico',
      categoria: 'Zíperes & Botões',
      icone: '🪡',
      nome: 'Botões, Colchetes e Elásticos',
      descricao: 'Pregação de botões, troca de elástico em calças, shorts, saias e pijamas.',
      prazo: '1 a 2 dias úteis',
      unidade: 'serviço'
    },
    {
      id: 'srv-ajuste-cintura',
      tipo: 'servico',
      categoria: 'Ajustes & Reformas',
      icone: '📏',
      nome: 'Ajuste de Cintura ou Afunilar Pernas',
      descricao: 'Ajuste sob medida no corpo no nosso provador com espelho para caimento perfeito.',
      prazo: '2 a 4 dias úteis',
      unidade: 'peça'
    },
    {
      id: 'srv-ajuste-mangas',
      tipo: 'servico',
      categoria: 'Ajustes & Reformas',
      icone: '👔',
      nome: 'Ajuste de Mangas, Ombros e Punhos',
      descricao: 'Encurtamento de mangas de camisas, blazers, casacos e jalecos.',
      prazo: '2 a 4 dias úteis',
      unidade: 'peça'
    },
    {
      id: 'srv-pequenos-reparos',
      tipo: 'servico',
      categoria: 'Ajustes & Reformas',
      icone: '🧵',
      nome: 'Pequenos Reparos, Rasgos e Bolsos',
      descricao: 'Costuras descosturadas, cerzidos, remendos discretos e consertos de uniformes.',
      prazo: '1 a 2 dias úteis',
      unidade: 'serviço'
    },
    {
      id: 'srv-roupa-festa',
      tipo: 'servico',
      categoria: 'Sob Medida',
      icone: '✨',
      nome: 'Ajustes em Vestidos e Roupas de Festa',
      descricao: 'Ajuste delicado em tecidos nobres, alças, decotes e barras com marcação presencial.',
      prazo: 'Sob avaliação',
      unidade: 'peça'
    }
  ]
};

globalThis.CANTINHO_CONFIG = CANTINHO_CONFIG;

/* node:coverage ignore next 3 */
if (typeof module !== 'undefined' && module.exports) {
  module.exports = CANTINHO_CONFIG;
}
