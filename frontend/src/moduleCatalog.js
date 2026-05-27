const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const number = new Intl.NumberFormat('pt-BR');

function formatCurrency(value) {
  const numeric = Number(value);
  return Number.isNaN(numeric) ? '--' : currency.format(numeric);
}

function formatDate(value) {
  if (!value) return '--';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? '--'
    : new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(date);
}

function formatPlate(value) {
  const plate = String(value || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 7);
  return plate || '--';
}

export const moduleCatalog = {
  vehicles: {
    activeHref: '/veiculos.html',
    kicker: 'Cadastro',
    title: 'Veículos',
    subtitle: 'Placas, modelos e cores vinculados ao histórico dos clientes.',
    endpoint: '/api/vehicles',
    fallback: [
      { id: 1, customer_id: 1, plate: 'ABC1D23', model: 'SUV', color: 'Preto', created_at: '2026-05-27T09:30:00' }
    ],
    cards: (items) => [
      { label: 'Veículos cadastrados', value: number.format(items.length), note: 'base ativa', tone: 'blue' },
      { label: 'Último cadastro', value: items[0] ? formatPlate(items[0].plate) : '--', note: items[0] ? items[0].model : 'sem dados', tone: 'cyan' },
      { label: 'Com cliente vinculado', value: number.format(items.filter((item) => item.customer_id).length), note: 'relacionados', tone: 'green' }
    ],
    columns: [
      { label: 'Placa', key: 'plate', render: (item) => formatPlate(item.plate) },
      { label: 'Modelo', key: 'model' },
      { label: 'Cor', key: 'color' },
      { label: 'Cliente', key: 'customer_id', render: (item) => (item.customer_id ? `ID ${item.customer_id}` : '--') },
      { label: 'Criado em', key: 'created_at', render: (item) => formatDate(item.created_at) }
    ]
  },
  services: {
    activeHref: '/servicos.html',
    kicker: 'Operação',
    title: 'Serviços',
    subtitle: 'Tabela de preços, duração e ativação dos pacotes de lavagem.',
    endpoint: '/api/services',
    fallback: [
      { id: 1, name: 'Lavagem Completa', price: 89, duration_minutes: 45, active: true, description: 'Limpeza completa' }
    ],
    cards: (items) => [
      { label: 'Serviços ativos', value: number.format(items.filter((item) => item.active !== false).length), note: 'catálogo atual', tone: 'blue' },
      { label: 'Preço médio', value: formatCurrency(items.reduce((acc, item) => acc + Number(item.price || 0), 0) / (items.length || 1)), note: 'ticket base', tone: 'purple' },
      { label: 'Duração média', value: `${Math.round(items.reduce((acc, item) => acc + Number(item.duration_minutes || 0), 0) / (items.length || 1)) || 0} min`, note: 'tempo estimado', tone: 'orange' }
    ],
    columns: [
      { label: 'Serviço', key: 'name' },
      { label: 'Descrição', key: 'description' },
      { label: 'Preço', key: 'price', render: (item) => formatCurrency(item.price) },
      { label: 'Duração', key: 'duration_minutes', render: (item) => `${item.duration_minutes} min` },
      { label: 'Status', key: 'active', render: (item) => (item.active === false ? 'Inativo' : 'Ativo') }
    ]
  },
  checklist: {
    activeHref: '/checklist.html',
    kicker: 'Controle',
    title: 'Checklist Operacional',
    subtitle: 'Registro de avarias, itens do veículo e conferência antes da lavagem.',
    endpoint: '/api/checklists',
    fallback: [
      {
        id: 1,
        vehicle: 'ABC1D23',
        customer: 'Carlos Mendes',
        inspector_name: 'Equipe',
        fuel_level: '3/4',
        notes: 'Sem avarias'
      }
    ],
    cards: (items) => [
      { label: 'Checklists', value: number.format(items.length), note: 'conferências', tone: 'blue' },
      { label: 'Com avaria', value: number.format(items.filter((item) => item.exterior_damage).length), note: 'itens críticos', tone: 'orange' },
      { label: 'Com observações', value: number.format(items.filter((item) => item.notes).length), note: 'anotações', tone: 'cyan' }
    ],
    columns: [
      { label: 'Veículo', key: 'vehicle' },
      { label: 'Cliente', key: 'customer' },
      { label: 'Responsável', key: 'inspector_name' },
      { label: 'Combustível', key: 'fuel_level' },
      { label: 'Observações', key: 'notes' }
    ]
  },
  flow: {
    activeHref: '/fluxo.html',
    kicker: 'Fluxo',
    title: 'Controle de Fluxo',
    subtitle: 'Status operacional do carro, da fila ao pronto.',
    endpoint: '/api/work-orders',
    fallback: [
      { id: 1, customer: 'Carlos Mendes', vehicle: 'ABC1D23', service: 'Lavagem Completa', assigned_to: 'João', status: 'open', priority: 'alta' }
    ],
    cards: (items) => [
      { label: 'Ordens abertas', value: number.format(items.filter((item) => item.status !== 'done').length), note: 'em execução', tone: 'blue' },
      { label: 'Alta prioridade', value: number.format(items.filter((item) => item.priority === 'alta').length), note: 'atenção', tone: 'orange' },
      { label: 'Concluídas', value: number.format(items.filter((item) => item.status === 'done').length), note: 'finalizadas', tone: 'green' }
    ],
    columns: [
      { label: 'Cliente', key: 'customer' },
      { label: 'Veículo', key: 'vehicle' },
      { label: 'Serviço', key: 'service' },
      { label: 'Lavador', key: 'assigned_to' },
      { label: 'Status', key: 'status' }
    ]
  },
  comandas: {
    activeHref: '/comandas.html',
    kicker: 'Comanda',
    title: 'Comanda Digital',
    subtitle: 'Ordens de serviço enviadas para o celular da equipe.',
    endpoint: '/api/work-orders',
    fallback: [
      { id: 1, customer: 'Marina Souza', vehicle: 'DEF2G45', service: 'Higienização Interna', assigned_to: 'Equipe 1', status: 'open', priority: 'normal' }
    ],
    cards: (items) => [
      { label: 'Comandas emitidas', value: number.format(items.length), note: 'ordens', tone: 'blue' },
      { label: 'Enviadas', value: number.format(items.filter((item) => item.status === 'sent').length), note: 'celular', tone: 'cyan' },
      { label: 'Pendentes', value: number.format(items.filter((item) => item.status !== 'done' && item.status !== 'sent').length), note: 'fila', tone: 'orange' }
    ],
    columns: [
      { label: 'Cliente', key: 'customer' },
      { label: 'Veículo', key: 'vehicle' },
      { label: 'Lavador', key: 'assigned_to' },
      { label: 'Prioridade', key: 'priority' },
      { label: 'Status', key: 'status' }
    ]
  },
  whatsapp: {
    activeHref: '/whatsapp.html',
    kicker: 'Comunicação',
    title: 'Avisos por WhatsApp',
    subtitle: 'Notificações automáticas quando o carro fica pronto.',
    endpoint: '/api/notifications',
    fallback: [
      { id: 1, customer: 'Carlos Mendes', channel: 'WhatsApp', status: 'sent', message: 'Seu carro está pronto', sent_at: '2026-05-27T12:10:00' }
    ],
    cards: (items) => [
      { label: 'Notificações', value: number.format(items.length), note: 'mensagens', tone: 'blue' },
      { label: 'Enviadas', value: number.format(items.filter((item) => item.status === 'sent').length), note: 'entregues', tone: 'green' },
      { label: 'Na fila', value: number.format(items.filter((item) => item.status === 'queued').length), note: 'aguardando', tone: 'orange' }
    ],
    columns: [
      { label: 'Cliente', key: 'customer' },
      { label: 'Canal', key: 'channel' },
      { label: 'Status', key: 'status' },
      { label: 'Mensagem', key: 'message' },
      { label: 'Enviado em', key: 'sent_at', render: (item) => formatDate(item.sent_at) }
    ]
  },
  fidelidade: {
    activeHref: '/fidelidade.html',
    kicker: 'Relacionamento',
    title: 'Fidelidade e Cashback',
    subtitle: 'Controle de visitas, lavagem grátis e saldo acumulado.',
    endpoint: '/api/loyalty-accounts',
    fallback: [
      { id: 1, customer: 'Carlos Mendes', visits_count: 9, free_washes: 1, cashback_balance: 18.5 }
    ],
    cards: (items) => [
      { label: 'Clientes fidelizados', value: number.format(items.length), note: 'contas ativas', tone: 'blue' },
      { label: 'Lavagens grátis', value: number.format(items.reduce((acc, item) => acc + Number(item.free_washes || 0), 0)), note: 'a resgatar', tone: 'green' },
      { label: 'Cashback total', value: formatCurrency(items.reduce((acc, item) => acc + Number(item.cashback_balance || 0), 0)), note: 'saldo', tone: 'purple' }
    ],
    columns: [
      { label: 'Cliente', key: 'customer' },
      { label: 'Visitas', key: 'visits_count' },
      { label: 'Grátis', key: 'free_washes' },
      { label: 'Cashback', key: 'cashback_balance', render: (item) => formatCurrency(item.cashback_balance) },
      { label: 'Atualizado', key: 'updated_at', render: (item) => formatDate(item.updated_at) }
    ]
  },
  caixa: {
    activeHref: '/caixa.html',
    kicker: 'Financeiro',
    title: 'Controle de Caixa',
    subtitle: 'Entradas, saídas, gorjetas e comissões em um só lugar.',
    endpoint: '/api/cash-transactions',
    fallback: [
      { id: 1, kind: 'entry', amount: 240, category: 'Lavagem', employee_name: 'João', notes: 'Pagamento no balcão' }
    ],
    cards: (items) => [
      { label: 'Lançamentos', value: number.format(items.length), note: 'movimentos', tone: 'blue' },
      { label: 'Entradas', value: formatCurrency(items.filter((item) => item.kind === 'entry').reduce((acc, item) => acc + Number(item.amount || 0), 0)), note: 'recebido', tone: 'green' },
      { label: 'Saídas', value: formatCurrency(items.filter((item) => item.kind === 'exit').reduce((acc, item) => acc + Number(item.amount || 0), 0)), note: 'despesas', tone: 'orange' }
    ],
    columns: [
      { label: 'Tipo', key: 'kind' },
      { label: 'Valor', key: 'amount', render: (item) => formatCurrency(item.amount) },
      { label: 'Categoria', key: 'category' },
      { label: 'Funcionário', key: 'employee_name' },
      { label: 'Observação', key: 'notes' }
    ]
  },
  estoque: {
    activeHref: '/estoque.html',
    kicker: 'Insumos',
    title: 'Estoque',
    subtitle: 'Monitora shampoo, cera, panos e limite mínimo de reposição.',
    endpoint: '/api/stock-items',
    fallback: [
      { id: 1, name: 'Shampoo Automotivo', unit: 'L', quantity: 12, minimum_quantity: 5, active: true }
    ],
    cards: (items) => [
      { label: 'Itens cadastrados', value: number.format(items.length), note: 'controle', tone: 'blue' },
      { label: 'Abaixo do mínimo', value: number.format(items.filter((item) => Number(item.quantity) <= Number(item.minimum_quantity)).length), note: 'reposição', tone: 'orange' },
      { label: 'Ativos', value: number.format(items.filter((item) => item.active !== false).length), note: 'em uso', tone: 'green' }
    ],
    columns: [
      { label: 'Produto', key: 'name' },
      { label: 'Qtd.', key: 'quantity' },
      { label: 'Mínimo', key: 'minimum_quantity' },
      { label: 'Unidade', key: 'unit' },
      { label: 'Status', key: 'active', render: (item) => (item.active === false ? 'Inativo' : 'Ativo') }
    ]
  },
  relatorios: {
    activeHref: '/relatorios.html',
    kicker: 'Indicadores',
    title: 'Relatórios de Produtividade',
    subtitle: 'Resumo diário de faturamento, operação e produtividade da equipe.',
    endpoint: '/api/reports/summary',
    fallback: {
      metrics: {
        total_revenue: 5240,
        low_stock: 1,
        open_work_orders: 3,
        active_loyalty: 12
      }
    },
    kind: 'summary',
    cards: (data) => [
      { label: 'Faturamento', value: formatCurrency(data.metrics?.total_revenue || 0), note: 'hoje', tone: 'blue' },
      { label: 'Estoque crítico', value: number.format(data.metrics?.low_stock || 0), note: 'itens', tone: 'orange' },
      { label: 'Ordens abertas', value: number.format(data.metrics?.open_work_orders || 0), note: 'fila', tone: 'cyan' },
      { label: 'Fidelidade', value: number.format(data.metrics?.active_loyalty || 0), note: 'contas', tone: 'green' }
    ],
    summarySections: [
      {
        title: 'Leitura rápida',
        items: [
          { label: 'Operação', value: 'Fluxo do dia pronto para escalar' },
          { label: 'Financeiro', value: 'Caixa consolidado e lançado' },
          { label: 'Estoque', value: 'Reposição em tempo real' }
        ]
      }
    ]
  }
};
