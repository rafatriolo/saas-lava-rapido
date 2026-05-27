import {
  BadgeDollarSign,
  Bell,
  BarChart3,
  Box,
  CalendarDays,
  Car,
  ChevronDown,
  CircleDollarSign,
  FileText,
  Grid2X2,
  LayoutDashboard,
  Menu,
  Package,
  Settings,
  Sparkles,
  TrendingUp,
  UserRound,
  Users,
  Wallet,
  Wrench
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { sidebarItems } from './navigation';

const stats = [
  {
    label: 'Faturamento (hoje)',
    value: 'R$ 5.432,60',
    delta: '+18,6%',
    note: 'vs ontem',
    icon: CircleDollarSign,
    tone: 'blue'
  },
  {
    label: 'Atendimentos (hoje)',
    value: '48',
    delta: '+14,3%',
    note: 'vs ontem',
    icon: Car,
    tone: 'green'
  },
  {
    label: 'Ticket médio (hoje)',
    value: 'R$ 113,18',
    delta: '+7,8%',
    note: 'vs ontem',
    icon: BadgeDollarSign,
    tone: 'purple'
  },
  {
    label: 'Clientes (hoje)',
    value: '36',
    delta: '+9,1%',
    note: 'vs ontem',
    icon: Users,
    tone: 'orange'
  },
  {
    label: 'Lucro líquido (hoje)',
    value: 'R$ 2.350,40',
    delta: '+16,2%',
    note: 'vs ontem',
    icon: Wallet,
    tone: 'cyan'
  }
];

const services = [
  { name: 'Lavagem Completa', percent: 35.2, value: 'R$ 1.913,40', color: '#2e7cf8' },
  { name: 'Lavagem Simples', percent: 28.7, value: 'R$ 1.559,10', color: '#5b8fe0' },
  { name: 'Higienização Interna', percent: 17.9, value: 'R$ 973,20', color: '#9a6bd3' },
  { name: 'Polimento', percent: 9.8, value: 'R$ 532,60', color: '#ffb23f' },
  { name: 'Outros', percent: 8.4, value: 'R$ 454,30', color: '#d5d7de' }
];

const ongoingServices = [
  {
    plate: 'ABC-1234',
    vehicle: 'Carro - Preto',
    service: 'Lavagem Completa',
    status: 'Em andamento',
    tone: 'blue',
    icon: Car
  },
  {
    plate: 'DEF-5678',
    vehicle: 'SUV - Branco',
    service: 'Higienização Interna',
    status: 'Em andamento',
    tone: 'blue',
    icon: Car
  },
  {
    plate: 'GHI-9101',
    vehicle: 'Moto - Vermelha',
    service: 'Lavagem Simples',
    status: 'Aguardando',
    tone: 'orange',
    icon: Car
  }
];

const paymentMethods = [
  { name: 'Dinheiro', percent: 45.2, value: 'R$ 2.456,50', color: '#55b95f' },
  { name: 'Cartão Débito', percent: 23.4, value: 'R$ 1.271,20', color: '#2b7de3' },
  { name: 'Cartão Crédito', percent: 27.8, value: 'R$ 1.510,90', color: '#a06ad3' },
  { name: 'PIX', percent: 3.6, value: 'R$ 193,90', color: '#2abcc2' }
];

const bestProducts = [
  { name: 'Cera Líquida', qty: 18, revenue: 'R$ 360,00' },
  { name: 'Shampoo Automotivo', qty: 15, revenue: 'R$ 285,00' },
  { name: 'Pretinho', qty: 12, revenue: 'R$ 216,00' },
  { name: 'Desengraxante', qty: 8, revenue: 'R$ 152,00' },
  { name: 'Perfumador', qty: 7, revenue: 'R$ 133,00' }
];

const monthSummary = [
  { label: 'Faturamento', value: 'R$ 98.750,30', delta: '+12,5%', icon: CircleDollarSign, tone: 'blue' },
  { label: 'Atendimentos', value: '872', delta: '+8,3%', icon: Car, tone: 'cyan' },
  { label: 'Ticket médio', value: 'R$ 113,22', delta: '+3,7%', icon: Wallet, tone: 'purple' },
  { label: 'Novos clientes', value: '124', delta: '+15,9%', icon: Users, tone: 'orange' }
];

const chartToday = [0, 0.1, 0.2, 0.35, 0.45, 0.65, 0.95, 1.2, 1.9, 2.7, 3.1, 3.6, 4.0, 4.25, 4.4, 4.5, 4.65, 4.9, 5.05, 5.2, 5.15, 5.3, 5.35, 5.45];
const chartYesterday = [0, 0.0, 0.08, 0.14, 0.2, 0.3, 0.48, 0.65, 0.8, 1.0, 1.25, 1.6, 2.0, 2.35, 2.7, 3.0, 3.35, 3.7, 4.0, 4.15, 4.25, 4.35, 4.45, 4.55];

function App() {
  const [mounted, setMounted] = useState(false);
  const activeHref = '/';

  useEffect(() => {
    const frame = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  const linePaths = useMemo(() => {
    const width = 640;
    const height = 260;

    const buildPath = (values) => {
      const max = Math.max(...values);
      const min = 0;
      const xStep = width / (values.length - 1);

      return values
        .map((value, index) => {
          const x = index * xStep;
          const normalized = (value - min) / (max - min || 1);
          const y = height - normalized * (height - 20) - 10;
          return `${index === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`;
        })
        .join(' ');
    };

    return {
      today: buildPath(chartToday),
      yesterday: buildPath(chartYesterday)
    };
  }, []);

  return (
    <div className={`dashboard-page ${mounted ? 'is-mounted' : ''}`}>
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-logo">
            <div className="brand-drop" />
            <div className="brand-car" />
          </div>
          <div>
            <h1>LAVA RÁPIDO</h1>
          </div>
        </div>

        <nav className="sidebar-nav">
          {sidebarItems.map((item) => {
            const Icon = item.icon;
            return (
              <a key={item.label} className={`nav-item ${item.href === activeHref ? 'active' : ''}`} href={item.href ?? '#'}>
                <Icon size={18} strokeWidth={2} />
                <span>{item.label}</span>
              </a>
            );
          })}
        </nav>

        <section className="promo-card">
          <p className="promo-title">Seu negócio sempre brilhando!</p>
          <div className="promo-visual" />
        </section>
      </aside>

      <main className="main">
        <header className="topbar">
          <button className="icon-button" aria-label="Abrir menu">
            <Menu size={22} />
          </button>

          <div className="topbar-actions">
            <button className="pill-button">
              <CalendarDays size={16} />
              <span>18/05/2024</span>
              <ChevronDown size={16} />
            </button>
            <button className="pill-button">
              <BarChart3 size={16} />
              <span>Comparar com</span>
            </button>
            <button className="notification-button" aria-label="Notificações">
              <Bell size={18} />
              <span className="notification-badge">3</span>
            </button>
            <button className="avatar-button" aria-label="Perfil">
              <span className="avatar-face">RT</span>
              <ChevronDown size={14} />
            </button>
          </div>
        </header>

        <section className="hero">
          <p className="hero-title">Bom dia, Administrador! 👋</p>
          <p className="hero-subtitle">Aqui está o resumo do seu lava rápido hoje.</p>
        </section>

        <section className="stats-grid">
          {stats.map((stat, index) => (
            <StatCard key={stat.label} stat={stat} delay={index * 70} />
          ))}
        </section>

        <section className="grid-three">
          <Panel className="panel-chart" title="Faturamento" action="Hoje">
            <LineChartCard paths={linePaths} />
          </Panel>

          <Panel className="panel-donut" title="Faturamento por serviço (Hoje)">
            <DonutSection items={services} />
          </Panel>

          <Panel className="panel-list" title="Serviços mais realizados (Hoje)">
            <RankingList />
          </Panel>
        </section>

        <section className="grid-three lower">
          <Panel className="panel-list" title="Atendimentos em andamento">
            <OngoingList />
          </Panel>

          <Panel className="panel-donut" title="Faturamento por forma de pagamento (Hoje)">
            <DonutSection items={paymentMethods} />
          </Panel>

          <Panel className="panel-table" title="Produtos mais vendidos (Hoje)">
            <ProductTable />
          </Panel>
        </section>

        <section className="bottom-grid">
          <Panel className="panel-summary" title="Resumo do mês">
            <SummaryRow />
          </Panel>

          <section className="tip-card">
            <div className="tip-copy">
              <p className="tip-title">Dica do dia</p>
              <p className="tip-text">A qualidade do seu serviço é o que faz seu cliente sempre voltar!</p>
            </div>
            <div className="tip-visual" />
          </section>
        </section>

      </main>
    </div>
  );
}

function StatCard({ stat, delay }) {
  const Icon = stat.icon;

  return (
    <article className={`stat-card tone-${stat.tone}`} style={{ '--delay': `${delay}ms` }}>
      <div className="stat-icon">
        <Icon size={28} strokeWidth={1.9} />
      </div>
      <div className="stat-copy">
        <p>{stat.label}</p>
        <strong>{stat.value}</strong>
        <span>
          <em>{stat.delta}</em> {stat.note}
        </span>
      </div>
    </article>
  );
}

function Panel({ title, action, children, className = '' }) {
  return (
    <article className={`panel-card ${className}`}>
      <div className="panel-head">
        <h2>{title}</h2>
        {action ? (
          <button className="select-button">
            <span>{action}</span>
            <ChevronDown size={16} />
          </button>
        ) : null}
      </div>
      {children}
    </article>
  );
}

function LineChartCard({ paths }) {
  return (
    <div className="line-chart-card">
      <div className="chart-legend">
        <span>
          <i className="legend-line today" />
          Hoje
        </span>
        <span>
          <i className="legend-line yesterday" />
          Ontem
        </span>
      </div>

      <svg viewBox="0 0 640 260" className="line-chart" role="img" aria-label="Faturamento por hora">
        <g className="grid-lines">
          {[0, 1, 2, 3, 4, 5, 6].map((line) => (
            <line key={line} x1="0" x2="640" y1={230 - line * 35} y2={230 - line * 35} />
          ))}
        </g>

        <path className="line yesterday" d={paths.yesterday} />
        <path className="line today" d={paths.today} />

        <g className="axis-labels">
          {['00h', '03h', '06h', '09h', '12h', '15h', '18h', '21h', '23h'].map((label, index) => (
            <text key={label} x={index * 80} y="252">
              {label}
            </text>
          ))}
        </g>
      </svg>
    </div>
  );
}

function DonutSection({ items }) {
  const total = items.reduce((acc, item) => acc + item.percent, 0);
  const size = 182;
  const stroke = 28;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;

  let offset = 0;

  return (
    <div className="donut-layout">
      <svg viewBox={`0 0 ${size} ${size}`} className="donut-chart" role="img" aria-label="Distribuição">
        <circle className="donut-base" cx={size / 2} cy={size / 2} r={radius} />
        {items.map((item) => {
          const dash = (item.percent / total) * circumference;
          const circle = (
            <circle
              key={item.name}
              className="donut-segment"
              cx={size / 2}
              cy={size / 2}
              r={radius}
              stroke={item.color}
              strokeDasharray={`${dash} ${circumference - dash}`}
              strokeDashoffset={-offset}
            />
          );
          offset += dash;
          return circle;
        })}
        <circle className="donut-hole" cx={size / 2} cy={size / 2} r={radius - 24} />
      </svg>

      <div className="donut-legend">
        {items.map((item) => (
          <div className="legend-row" key={item.name}>
            <div className="legend-name">
              <span className="legend-swatch" style={{ backgroundColor: item.color }} />
              <strong>{item.name}</strong>
            </div>
            <div className="legend-value">
              <b>{item.percent.toFixed(1)}%</b>
              <span>{item.value}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function RankingList() {
  const rows = [
    ['Lavagem Completa', 22, 'car-blue'],
    ['Lavagem Simples', 15, 'car-green'],
    ['Higienização Interna', 6, 'car-purple'],
    ['Polimento', 3, 'car-amber'],
    ['Cristalização', 2, 'car-gray']
  ];

  return (
    <div className="ranking-list">
      {rows.map(([label, count], index) => (
        <div key={label} className="ranking-row">
          <span className="ranking-index">{index + 1}</span>
          <div className={`ranking-icon ${index % 5 === 0 ? 'blue' : index % 5 === 1 ? 'cyan' : index % 5 === 2 ? 'purple' : index % 5 === 3 ? 'amber' : 'gray'}`}>
            <Car size={18} />
          </div>
          <strong>{label}</strong>
          <span className="ranking-count">{count}</span>
        </div>
      ))}

      <a className="more-link" href="#">
        Ver todos os serviços
        <TrendingUp size={16} />
      </a>
    </div>
  );
}

function OngoingList() {
  return (
    <div className="ongoing-list">
      {ongoingServices.map((item) => {
        const Icon = item.icon;
        return (
          <div className="ongoing-row" key={item.plate}>
            <div className="ongoing-main">
              <div className="ongoing-icon">
                <Icon size={18} />
              </div>
              <div>
                <div className="ongoing-plate">{item.plate}</div>
                <div className="ongoing-vehicle">{item.vehicle}</div>
                <div className="ongoing-service">{item.service}</div>
              </div>
            </div>
            <span className={`status-badge ${item.tone}`}>{item.status}</span>
          </div>
        );
      })}

      <a className="more-link" href="#">
        Ver todos os atendimentos
        <TrendingUp size={16} />
      </a>
    </div>
  );
}

function ProductTable() {
  return (
    <div className="product-table">
      <div className="table-head">
        <span>PRODUTO</span>
        <span>QTD</span>
        <span>FATURAMENTO</span>
      </div>
      {bestProducts.map((row) => (
        <div className="table-row" key={row.name}>
          <strong>{row.name}</strong>
          <span>{row.qty}</span>
          <span>{row.revenue}</span>
        </div>
      ))}
      <a className="more-link" href="#">
        Ver todos os produtos
        <TrendingUp size={16} />
      </a>
    </div>
  );
}

function SummaryRow() {
  return (
    <div className="summary-grid">
      {monthSummary.map((item) => {
        const Icon = item.icon;
        return (
          <div className="summary-item" key={item.label}>
            <div className={`summary-icon tone-${item.tone}`}>
              <Icon size={20} />
            </div>
            <div>
              <span>{item.label.toUpperCase()}</span>
              <strong>{item.value}</strong>
              <p>
                <em>{item.delta}</em> vs mês passado
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default App;
