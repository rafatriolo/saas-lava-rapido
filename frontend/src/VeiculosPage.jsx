import {
  CalendarDays,
  ChevronDown,
  Car,
  Menu,
  Search,
  Wallet
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { sidebarItems } from './navigation';

const vehicleFallback = [
  {
    id: 1,
    customer_id: 1,
    customer: 'Carlos Mendes',
    plate: 'ABC1D23',
    model: 'SUV',
    color: 'Preto',
    created_at: '2026-05-27T09:30:00'
  }
];

export default function VeiculosPage() {
  const [mounted, setMounted] = useState(false);
  const activeHref = '/veiculos.html';
  const [vehicles, setVehicles] = useState(vehicleFallback);
  const [customers, setCustomers] = useState([]);
  const [query, setQuery] = useState('');
  const [createStatus, setCreateStatus] = useState('idle');
  const [vehicleDraft, setVehicleDraft] = useState({
    customer_id: '',
    plate: '',
    model: '',
    color: ''
  });

  useEffect(() => {
    const frame = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const apiBase = import.meta.env.VITE_API_URL ?? 'http://localhost:5000/api';

    async function loadData() {
      try {
        const [vehiclesResponse, customersResponse] = await Promise.all([
          fetch(`${apiBase}/vehicles`, { signal: controller.signal }),
          fetch(`${apiBase}/customers`, { signal: controller.signal })
        ]);

        if (vehiclesResponse.ok) {
          const data = await vehiclesResponse.json();
          setVehicles(Array.isArray(data) ? data : vehicleFallback);
        }

        if (customersResponse.ok) {
          const data = await customersResponse.json();
          setCustomers(Array.isArray(data) ? data : []);
        }
      } catch (error) {
        if (error.name !== 'AbortError') {
          setVehicles(vehicleFallback);
        }
      }
    }

    loadData();
    return () => controller.abort();
  }, []);

  async function refreshVehicles() {
    const apiBase = import.meta.env.VITE_API_URL ?? 'http://localhost:5000/api';
    try {
      const response = await fetch(`${apiBase}/vehicles`);
      if (!response.ok) {
        throw new Error('load failed');
      }

      const data = await response.json();
      setVehicles(Array.isArray(data) ? data : vehicleFallback);
    } catch {
      setVehicles(vehicleFallback);
    }
  }

  const filteredVehicles = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) {
      return vehicles;
    }

    return vehicles.filter((vehicle) => {
      const searchable = [
        vehicle.customer,
        formatPlate(vehicle.plate),
        vehicle.model,
        vehicle.color
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return searchable.includes(term);
    });
  }, [vehicles, query]);

  const stats = useMemo(() => {
    const total = vehicles.length;
    const linked = vehicles.filter((vehicle) => Boolean(vehicle.customer_id)).length;
    const colored = vehicles.filter((vehicle) => Boolean(vehicle.color)).length;

    return { total, linked, colored };
  }, [vehicles]);

  async function handleCreateVehicle(event) {
    event.preventDefault();

    if (!vehicleDraft.customer_id) {
      setCreateStatus('error');
      return;
    }

    const apiBase = import.meta.env.VITE_API_URL ?? 'http://localhost:5000/api';

    try {
      setCreateStatus('saving');
      const response = await fetch(`${apiBase}/vehicles`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_id: vehicleDraft.customer_id,
          plate: vehicleDraft.plate,
          model: vehicleDraft.model.trim(),
          color: vehicleDraft.color.trim()
        })
      });

      if (!response.ok) {
        throw new Error('create failed');
      }

      setVehicleDraft({
        customer_id: '',
        plate: '',
        model: '',
        color: ''
      });
      setCreateStatus('saved');
      await refreshVehicles();
    } catch {
      setCreateStatus('error');
    }
  }

  return (
    <div className={`dashboard-page module-page ${mounted ? 'is-mounted' : ''}`}>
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
          <p className="promo-title">Veículos vinculados ao histórico do cliente.</p>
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
              <span>Veículos</span>
              <ChevronDown size={16} />
            </button>
            <button className="pill-button">
              <Wallet size={16} />
              <span>Cadastro</span>
            </button>
          </div>
        </header>

        <section className="module-section">
          <section className="module-hero-panel panel-card">
            <div className="module-hero-copy">
              <p className="attendance-kicker">Cadastro</p>
              <h2>Veículos do cliente</h2>
              <p>Cadastre placa, modelo e cor vinculando o carro ao cliente certo.</p>
              <div className="module-hero-tags">
                <span>Cadastro automotivo</span>
                <span>{stats.total} veículos</span>
                <span>{stats.linked} com cliente</span>
              </div>
            </div>
            <div className="module-hero-spotlight">
              <span className="module-spotlight-label">Placa</span>
              <strong>{filteredVehicles[0]?.plate || '---'}</strong>
              <p>{filteredVehicles[0]?.customer || 'Nenhum veículo cadastrado'}</p>
              <div className="module-spotlight-bars" aria-hidden="true">
                <span />
                <span />
                <span />
              </div>
            </div>
          </section>

          <section className="stats-grid module-stats-grid">
            <article className="clientes-stat-card">
              <span>Total de veículos</span>
              <strong>{stats.total}</strong>
            </article>
            <article className="clientes-stat-card">
              <span>Com cliente vinculado</span>
              <strong>{stats.linked}</strong>
            </article>
            <article className="clientes-stat-card">
              <span>Com cor definida</span>
              <strong>{stats.colored}</strong>
            </article>
          </section>

          <div className="module-workspace vehicles-workspace">
            <article className="panel-card clientes-list-card">
              <div className="panel-head">
                <div>
                  <h2>Veículos cadastrados</h2>
                  <span className="panel-subtitle">Lista com vínculo ao cliente e dados básicos do carro.</span>
                </div>
                <div className="clientes-search">
                  <Search size={16} />
                  <input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Buscar por placa, modelo ou cliente"
                  />
                </div>
              </div>

              <div className="clientes-table-head vehicles-table-head">
                <span>Veículo</span>
                <span>Cliente</span>
                <span>Cor</span>
                <span>Criado em</span>
              </div>

              <div className="clientes-list">
                {filteredVehicles.map((vehicle) => (
                  <div className="clientes-row vehicles-row" key={vehicle.id}>
                    <div className="clientes-name">
                      <div className="clientes-avatar"><Car size={18} /></div>
                      <div>
                        <strong>{formatPlate(vehicle.plate)}</strong>
                        <span>{vehicle.model || '--'}</span>
                      </div>
                    </div>
                    <span>{vehicle.customer || (vehicle.customer_id ? `ID ${vehicle.customer_id}` : '--')}</span>
                    <span>{vehicle.color || '--'}</span>
                    <span>{formatDate(vehicle.created_at)}</span>
                  </div>
                ))}

                {filteredVehicles.length === 0 ? (
                  <div className="clientes-empty">
                    Nenhum veículo encontrado para essa busca.
                  </div>
                ) : null}
              </div>
            </article>

            <aside className="module-side-stack">
              <article className="panel-card module-rail-card">
                <div className="panel-head">
                  <h2>Novo veículo</h2>
                </div>
                <form className="module-quick-form" onSubmit={handleCreateVehicle}>
                  <label>
                    Cliente
                    <select
                      value={vehicleDraft.customer_id}
                      onChange={(event) => setVehicleDraft((current) => ({ ...current, customer_id: event.target.value }))}
                    >
                      <option value="">Selecione um cliente</option>
                      {customers.map((customer) => (
                        <option key={customer.id} value={customer.id}>
                          {customer.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div className="form-grid two">
                    <label>
                      Placa
                      <input
                        value={vehicleDraft.plate}
                        onChange={(event) => setVehicleDraft((current) => ({ ...current, plate: formatPlateInput(event.target.value) }))}
                        placeholder="ABC1D23"
                        maxLength={7}
                      />
                    </label>
                    <label>
                      Modelo
                      <input
                        value={vehicleDraft.model}
                        onChange={(event) => setVehicleDraft((current) => ({ ...current, model: event.target.value }))}
                        placeholder="Corolla, Civic..."
                      />
                    </label>
                  </div>
                  <label>
                    Cor
                    <input
                      value={vehicleDraft.color}
                      onChange={(event) => setVehicleDraft((current) => ({ ...current, color: event.target.value }))}
                      placeholder="Preto, Branco..."
                    />
                  </label>
                  <button className="primary-cta module-quick-cta" type="submit" disabled={createStatus === 'saving'}>
                    {createStatus === 'saving' ? 'Salvando...' : 'Adicionar veículo'}
                  </button>
                  {createStatus === 'saved' ? <p className="form-feedback success">Veículo criado com sucesso.</p> : null}
                  {createStatus === 'error' ? <p className="form-feedback error">Não foi possível criar o veículo.</p> : null}
                </form>
              </article>

              <article className="panel-card module-rail-card module-accent-card">
                <div className="panel-head">
                  <h2>Vínculo</h2>
                </div>
                <p className="module-accent-copy">
                  Cada veículo fica associado a um cliente para manter o histórico de atendimentos e checklist organizado.
                </p>
                <div className="module-accent-chip">
                  <span />
                  Histórico por placa
                </div>
              </article>
            </aside>
          </div>
        </section>
      </main>
    </div>
  );
}

function formatPlate(value) {
  const plate = String(value || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 7);
  return plate || '--';
}

function formatPlateInput(value) {
  return String(value || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 7);
}

function formatDate(value) {
  if (!value) return '--';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '--';

  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short'
  }).format(date);
}
