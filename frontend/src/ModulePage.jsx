import {
  CalendarDays,
  ChevronDown,
  Menu,
  Search,
  Wallet
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { sidebarItems } from './navigation';
import { moduleCatalog } from './moduleCatalog';

const moduleThemes = {
  vehicles: {
    accent: '#2e7cf8',
    accentSoft: 'rgba(46, 124, 248, 0.12)',
    rail: 'Cadastro'
  },
  services: {
    accent: '#9a67d6',
    accentSoft: 'rgba(154, 103, 214, 0.12)',
    rail: 'Operação'
  },
  checklist: {
    accent: '#f6a428',
    accentSoft: 'rgba(246, 164, 40, 0.14)',
    rail: 'Controle'
  },
  flow: {
    accent: '#27b4d4',
    accentSoft: 'rgba(39, 180, 212, 0.12)',
    rail: 'Fluxo'
  },
  comandas: {
    accent: '#49b358',
    accentSoft: 'rgba(73, 179, 88, 0.12)',
    rail: 'Comanda'
  },
  whatsapp: {
    accent: '#25D366',
    accentSoft: 'rgba(37, 211, 102, 0.12)',
    rail: 'Avisos'
  },
  fidelidade: {
    accent: '#9a67d6',
    accentSoft: 'rgba(154, 103, 214, 0.12)',
    rail: 'Relacionamento'
  },
  caixa: {
    accent: '#2e7cf8',
    accentSoft: 'rgba(46, 124, 248, 0.12)',
    rail: 'Financeiro'
  },
  estoque: {
    accent: '#f6a428',
    accentSoft: 'rgba(246, 164, 40, 0.14)',
    rail: 'Insumos'
  },
  relatorios: {
    accent: '#17304a',
    accentSoft: 'rgba(23, 48, 74, 0.12)',
    rail: 'Indicadores'
  }
};

export default function ModulePage({ moduleId }) {
  const config = moduleCatalog[moduleId];
  const theme = moduleThemes[moduleId] ?? moduleThemes.vehicles;
  const [mounted, setMounted] = useState(false);
  const [items, setItems] = useState(config?.fallback ?? []);
  const [query, setQuery] = useState('');

  useEffect(() => {
    const frame = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const apiBase = import.meta.env.VITE_API_URL ?? 'http://localhost:5000/api';

    async function loadData() {
      try {
        const response = await fetch(`${apiBase}${config.endpoint}`, { signal: controller.signal });
        if (!response.ok) {
          throw new Error('load failed');
        }

        const data = await response.json();
        setItems(data);
      } catch (error) {
        if (error.name !== 'AbortError') {
          setItems(config.fallback ?? []);
        }
      }
    }

    loadData();
    return () => controller.abort();
  }, [config]);

  const filteredItems = useMemo(() => {
    if (config.kind === 'summary') {
      return items;
    }

    const term = query.trim().toLowerCase();
    if (!term) {
      return items;
    }

    return items.filter((item) =>
      JSON.stringify(item).toLowerCase().includes(term)
    );
  }, [items, query, config.kind]);

  const cards = config.cards(filteredItems);
  const cardsForRail = cards.slice(0, 3);
  const activeCount = Array.isArray(filteredItems)
    ? filteredItems.length
    : Object.keys(filteredItems?.metrics ?? {}).length;
  const activeHref = config.activeHref;

  return (
    <div
      className={`dashboard-page module-page ${mounted ? 'is-mounted' : ''}`}
      style={{
        '--module-accent': theme.accent,
        '--module-accent-soft': theme.accentSoft
      }}
    >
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
              <a key={item.label} className={`nav-item ${item.href === activeHref ? 'active' : ''}`} href={item.href}>
                <Icon size={18} strokeWidth={2} />
                <span>{item.label}</span>
              </a>
            );
          })}
        </nav>

        <section className="promo-card">
          <p className="promo-title">{config.title}</p>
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
              <span>{config.title}</span>
              <ChevronDown size={16} />
            </button>
            <button className="pill-button">
              <Wallet size={16} />
              <span>{theme.rail}</span>
            </button>
          </div>
        </header>

        <section className="module-section">
          <section className="module-hero-panel panel-card">
            <div className="module-hero-copy">
              <p className="attendance-kicker">{config.kicker}</p>
              <h2>{config.title}</h2>
              <p>{config.subtitle}</p>
              <div className="module-hero-tags">
                <span>{theme.rail}</span>
                <span>{config.kind === 'summary' ? 'Resumo executivo' : `${activeCount} registros`}</span>
                <span>{config.kind === 'summary' ? 'Atualização em tempo real' : 'Busca integrada'}</span>
              </div>
            </div>
            <div className="module-hero-spotlight">
              <span className="module-spotlight-label">{theme.rail}</span>
              <strong>{cards[0]?.value ?? '--'}</strong>
              <p>{cards[0]?.label ?? config.title}</p>
              <div className="module-spotlight-bars" aria-hidden="true">
                <span />
                <span />
                <span />
              </div>
            </div>
          </section>

          <section className="stats-grid module-stats-grid">
            {cards.map((card) => (
              <article className="clientes-stat-card" key={card.label}>
                <span>{card.label}</span>
                <strong>{card.value}</strong>
                <small>{card.note}</small>
              </article>
            ))}
          </section>

          {config.kind === 'summary' ? (
            <div className="module-workspace module-summary-workspace">
              <div className="module-summary-layout">
                {config.summarySections?.map((section) => (
                  <article className="panel-card module-summary-card" key={section.title}>
                    <div className="panel-head">
                      <h2>{section.title}</h2>
                    </div>
                    <div className="module-notes">
                      {section.items.map((item) => (
                        <div className="module-note" key={item.label}>
                          <strong>{item.label}</strong>
                          <span>{item.value}</span>
                        </div>
                      ))}
                    </div>
                  </article>
                ))}
              </div>

              <aside className="module-side-stack">
                <article className="panel-card module-rail-card">
                  <div className="panel-head">
                    <h2>Leitura rápida</h2>
                  </div>
                  <div className="module-rail-points">
                    {cardsForRail.map((card) => (
                      <div className="module-rail-point" key={card.label}>
                        <span>{card.label}</span>
                        <strong>{card.value}</strong>
                        <small>{card.note}</small>
                      </div>
                    ))}
                  </div>
                </article>

                <article className="panel-card module-rail-card module-accent-card">
                  <div className="panel-head">
                    <h2>Resumo do módulo</h2>
                  </div>
                  <p className="module-accent-copy">
                    {config.subtitle}
                  </p>
                  <div className="module-accent-chip">
                    <span />
                    {theme.rail}
                  </div>
                </article>
              </aside>
            </div>
          ) : (
            <div className="module-workspace">
              <article className="panel-card module-table-card">
                <div className="panel-head">
                  <div>
                    <h2>{config.title}</h2>
                    <span className="panel-subtitle">Visual limpo para leitura rápida e operação diária.</span>
                  </div>
                  <div className="clientes-search">
                    <Search size={16} />
                    <input
                      value={query}
                      onChange={(event) => setQuery(event.target.value)}
                      placeholder={`Buscar em ${config.title.toLowerCase()}`}
                    />
                  </div>
                </div>

                <div className="module-table-head">
                  {config.columns.map((column) => (
                    <span key={column.label}>{column.label}</span>
                  ))}
                </div>

                <div className="module-table-list">
                  {filteredItems.map((item) => (
                    <div className="module-table-row" key={item.id}>
                      {config.columns.map((column) => (
                        <span key={column.label}>{column.render ? column.render(item) : item[column.key] ?? '--'}</span>
                      ))}
                    </div>
                  ))}
                </div>
              </article>

              <aside className="module-side-stack">
                <article className="panel-card module-rail-card">
                  <div className="panel-head">
                    <h2>Resumo da tela</h2>
                  </div>
                  <div className="module-rail-points">
                    {cardsForRail.map((card) => (
                      <div className="module-rail-point" key={card.label}>
                        <span>{card.label}</span>
                        <strong>{card.value}</strong>
                        <small>{card.note}</small>
                      </div>
                    ))}
                  </div>
                </article>

                <article className="panel-card module-rail-card module-accent-card">
                  <div className="panel-head">
                    <h2>Filtro ativo</h2>
                  </div>
                  <p className="module-accent-copy">
                    {query.trim() ? `Mostrando resultados para “${query.trim()}”.` : 'Sem filtro aplicado. Use a busca para localizar registros rápido.'}
                  </p>
                  <div className="module-accent-chip">
                    <span />
                    {activeCount} item(ns)
                  </div>
                </article>
              </aside>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
