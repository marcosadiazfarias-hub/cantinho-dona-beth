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
    'srv-barra-jeans': 15,
    'srv-barra-jeans-original': 25,
    'srv-barra-social': 20,
    'srv-barra-vestido': 20,
    'srv-barra-saia': 15,
    'srv-ajuste-cintura': 25,
    'srv-ajuste-lateral-calca': 20,
    'srv-ajuste-lateral-blusa': 15,
    'srv-ajuste-vestido': 35,
    'srv-ajuste-saia': 20,
    'srv-ajuste-mangas': 20,
    'srv-encurtar-manga': 25,
    'srv-ziper': 15,
    'srv-ziper-saia-vestido': 15,
    'srv-pregar-botao': 5,
    'srv-casa-botao': 3,
    'srv-apertar-cintura-vestido': 25,
    'srv-ajuste-alca': 10,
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
      nome: 'Barra Simples de Calça',
      descricao: 'Barra simples em calças de diferentes tecidos.',
      prazo: '1 a 2 dias úteis',
      unidade: 'peça'
    },
    {
      id: 'srv-barra-jeans-original',
      tipo: 'servico',
      categoria: 'Barras',
      icone: '👖',
      nome: 'Barra Original de Jeans',
      descricao: 'Barra de jeans preservando o acabamento original da peça.',
      prazo: '1 a 2 dias úteis',
      unidade: 'peça'
    },
    {
      id: 'srv-barra-social',
      tipo: 'servico',
      categoria: 'Barras',
      icone: '👗',
      nome: 'Barra de Calça Social / Alfaiataria',
      descricao: 'Acabamento de barra para calças sociais e peças de alfaiataria.',
      prazo: '1 a 3 dias úteis',
      unidade: 'peça'
    },
    {
      id: 'srv-barra-vestido',
      tipo: 'servico',
      categoria: 'Barras',
      icone: '👗',
      nome: 'Barra de Vestido',
      descricao: 'Ajuste de comprimento em vestidos. Faixa de preço: R$ 20,00 a R$ 35,00, conforme tecido e modelo.',
      prazo: '1 a 3 dias úteis',
      unidade: 'peça'
    },
    {
      id: 'srv-barra-saia',
      tipo: 'servico',
      categoria: 'Barras',
      icone: '👗',
      nome: 'Barra de Saia',
      descricao: 'Ajuste de comprimento em saias. Faixa de preço: R$ 15,00 a R$ 25,00, conforme tecido e modelo.',
      prazo: '1 a 3 dias úteis',
      unidade: 'peça'
    },
    {
      id: 'srv-ajuste-cintura',
      tipo: 'servico',
      categoria: 'Ajustes & Reformas',
      icone: '📏',
      nome: 'Ajuste de Cintura / Cós',
      descricao: 'Ajuste de cintura ou cós da peça. Faixa de preço: R$ 25,00 a R$ 45,00, conforme o serviço.',
      prazo: '2 a 4 dias úteis',
      unidade: 'peça'
    },
    {
      id: 'srv-ajuste-lateral-calca',
      tipo: 'servico',
      categoria: 'Ajustes & Reformas',
      icone: '👖',
      nome: 'Ajuste Lateral de Calça',
      descricao: 'Ajuste lateral para melhorar o caimento da calça. Faixa de preço: R$ 20,00 a R$ 40,00.',
      prazo: '2 a 4 dias úteis',
      unidade: 'peça'
    },
    {
      id: 'srv-ajuste-lateral-blusa',
      tipo: 'servico',
      categoria: 'Ajustes & Reformas',
      icone: '👚',
      nome: 'Ajuste Lateral de Blusa',
      descricao: 'Ajuste lateral para melhorar o caimento da blusa. Faixa de preço: R$ 15,00 a R$ 30,00.',
      prazo: '2 a 4 dias úteis',
      unidade: 'peça'
    },
    {
      id: 'srv-ajuste-vestido',
      tipo: 'servico',
      categoria: 'Ajustes & Reformas',
      icone: '👗',
      nome: 'Ajuste de Vestido',
      descricao: 'Ajuste sob medida em vestidos. Faixa de preço: R$ 35,00 a R$ 55,00, conforme o modelo.',
      prazo: '2 a 4 dias úteis',
      unidade: 'peça'
    },
    {
      id: 'srv-ajuste-saia',
      tipo: 'servico',
      categoria: 'Ajustes & Reformas',
      icone: '👗',
      nome: 'Ajuste de Saia',
      descricao: 'Ajuste para melhorar o caimento da saia. Faixa de preço: R$ 20,00 a R$ 30,00.',
      prazo: '2 a 4 dias úteis',
      unidade: 'peça'
    },
    {
      id: 'srv-ajuste-mangas',
      tipo: 'servico',
      categoria: 'Ajustes & Reformas',
      icone: '👔',
      nome: 'Ajuste de Manga',
      descricao: 'Ajuste de manga em camisas, blusas e outras peças. Faixa de preço: R$ 20,00 a R$ 30,00.',
      prazo: '2 a 4 dias úteis',
      unidade: 'peça'
    },
    {
      id: 'srv-encurtar-manga',
      tipo: 'servico',
      categoria: 'Ajustes & Reformas',
      icone: '👔',
      nome: 'Encurtar Manga',
      descricao: 'Encurtamento de mangas. Faixa de preço: R$ 25,00 a R$ 40,00, conforme a peça.',
      prazo: '2 a 4 dias úteis',
      unidade: 'peça'
    },
    {
      id: 'srv-ziper',
      tipo: 'servico',
      categoria: 'Zíperes & Botões',
      icone: '🧥',
      nome: 'Troca de Zíper de Calça',
      descricao: 'Substituição de zíper em calças. Faixa de preço: R$ 15,00 a R$ 30,00, conforme a peça.',
      prazo: '2 a 3 dias úteis',
      unidade: 'peça'
    },
    {
      id: 'srv-ziper-saia-vestido',
      tipo: 'servico',
      categoria: 'Zíperes & Botões',
      icone: '👗',
      nome: 'Troca de Zíper de Saia / Vestido',
      descricao: 'Substituição de zíper em saias e vestidos. Faixa de preço: R$ 15,00 a R$ 25,00.',
      prazo: '2 a 3 dias úteis',
      unidade: 'peça'
    },
    {
      id: 'srv-pregar-botao',
      tipo: 'servico',
      categoria: 'Zíperes & Botões',
      icone: '🪡',
      nome: 'Pregar Botão',
      descricao: 'Pregação ou substituição de botão. Faixa de preço: R$ 5,00 a R$ 10,00.',
      prazo: '1 a 2 dias úteis',
      unidade: 'serviço'
    },
    {
      id: 'srv-casa-botao',
      tipo: 'servico',
      categoria: 'Zíperes & Botões',
      icone: '🪡',
      nome: 'Fazer Casa de Botão',
      descricao: 'Confecção de casa para botão. Faixa de preço: R$ 3,00 a R$ 10,00.',
      prazo: '1 a 2 dias úteis',
      unidade: 'serviço'
    },
    {
      id: 'srv-apertar-cintura-vestido',
      tipo: 'servico',
      categoria: 'Ajustes & Reformas',
      icone: '👗',
      nome: 'Apertar Cintura de Vestido',
      descricao: 'Ajuste da cintura de vestido. Faixa de preço: R$ 25,00 a R$ 55,00, conforme o modelo.',
      prazo: '2 a 4 dias úteis',
      unidade: 'peça'
    },
    {
      id: 'srv-ajuste-alca',
      tipo: 'servico',
      categoria: 'Ajustes & Reformas',
      icone: '👗',
      nome: 'Ajuste de Alça',
      descricao: 'Ajuste do comprimento ou caimento de alças. Faixa de preço: R$ 10,00 a R$ 20,00.',
      prazo: '1 a 3 dias úteis',
      unidade: 'peça'
    },
    {
      id: 'srv-roupa-festa',
      tipo: 'servico',
      categoria: 'Sob Medida',
      icone: '📏',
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
