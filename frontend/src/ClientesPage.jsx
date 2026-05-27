import {
  CalendarDays,
  ChevronDown,
  Menu,
  Search,
  Pencil,
  Trash2,
  Users,
  Wallet,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { sidebarItems } from './navigation';

const customerFallback = [
  {
    id: 1,
    name: 'Carlos Mendes',
    phone: '11999991234',
    plate: 'ABC1D23',
    created_at: '2026-05-27T09:15:00'
  },
  {
    id: 2,
    name: 'Marina Souza',
    phone: '11988884455',
    plate: 'DEF2G45',
    created_at: '2026-05-27T09:40:00'
  }
];

export default function ClientesPage() {
  const [mounted, setMounted] = useState(false);
  const activeHref = '/clientes.html';
  const [customers, setCustomers] = useState(customerFallback);
  const [query, setQuery] = useState('');
  const [newCustomerDraft, setNewCustomerDraft] = useState({ name: '', phone: '' });
  const [createStatus, setCreateStatus] = useState('idle');
  const [selectedCustomerId, setSelectedCustomerId] = useState(null);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [selectedCustomerStatus, setSelectedCustomerStatus] = useState('idle');
  const [customerDraft, setCustomerDraft] = useState({ name: '', phone: '' });
  const [actionStatus, setActionStatus] = useState('idle');

  useEffect(() => {
    const frame = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const apiBase = import.meta.env.VITE_API_URL ?? 'http://localhost:5000/api';

    async function loadCustomers() {
      try {
        const response = await fetch(`${apiBase}/customers`, { signal: controller.signal });
        if (response.ok) {
          const data = await response.json();
          setCustomers(Array.isArray(data) ? data : customerFallback);
        }
      } catch (error) {
        if (error.name !== 'AbortError') {
          setCustomers(customerFallback);
        }
      }
    }

    loadCustomers();
    return () => controller.abort();
  }, []);

  async function refreshCustomers() {
    const apiBase = import.meta.env.VITE_API_URL ?? 'http://localhost:5000/api';
    try {
      const response = await fetch(`${apiBase}/customers`);
      if (!response.ok) {
        throw new Error('load failed');
      }

      const data = await response.json();
      setCustomers(Array.isArray(data) ? data : customerFallback);
    } catch {
      setCustomers(customerFallback);
    }
  }

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        closeCustomerModal();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    if (!selectedCustomerId) {
      setSelectedCustomer(null);
      setCustomerDraft({ name: '', phone: '' });
      setSelectedCustomerStatus('idle');
      setActionStatus('idle');
      return;
    }

    const controller = new AbortController();
    const apiBase = import.meta.env.VITE_API_URL ?? 'http://localhost:5000/api';

    async function loadCustomerDetail() {
      try {
        setSelectedCustomerStatus('loading');
        const response = await fetch(`${apiBase}/customers/${selectedCustomerId}`, { signal: controller.signal });
        if (!response.ok) {
          throw new Error('load failed');
        }

        const data = await response.json();
        setSelectedCustomer(data);
        setCustomerDraft({
          name: data.name || '',
          phone: formatPhone(data.phone)
        });
        setSelectedCustomerStatus('ready');
      } catch (error) {
        if (error.name !== 'AbortError') {
          setSelectedCustomerStatus('error');
        }
      }
    }

    loadCustomerDetail();
    return () => controller.abort();
  }, [selectedCustomerId]);

  const filteredCustomers = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) {
      return customers;
    }

    return customers.filter((customer) => {
      const vehiclePlate = customer.latest_vehicle_plate || customer.plate;
      return (
        customer.name?.toLowerCase().includes(term) ||
        formatPhone(customer.phone).includes(term) ||
        formatPlate(vehiclePlate).toLowerCase().includes(term)
      );
    });
  }, [customers, query]);

  function openCustomer(customerId) {
    setSelectedCustomerId(customerId);
  }

  function closeCustomerModal() {
    setSelectedCustomerId(null);
  }

  async function handleCustomerCreate(event) {
    event.preventDefault();

    const apiBase = import.meta.env.VITE_API_URL ?? 'http://localhost:5000/api';

    try {
      setCreateStatus('saving');
      const response = await fetch(`${apiBase}/customers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newCustomerDraft.name.trim(),
          phone: newCustomerDraft.phone
        })
      });

      if (!response.ok) {
        throw new Error('create failed');
      }

      setNewCustomerDraft({ name: '', phone: '' });
      setCreateStatus('saved');
      await refreshCustomers();
    } catch {
      setCreateStatus('error');
    }
  }

  async function handleCustomerSave(event) {
    event.preventDefault();
    if (!selectedCustomerId) {
      return;
    }

    const apiBase = import.meta.env.VITE_API_URL ?? 'http://localhost:5000/api';

    try {
      setActionStatus('saving');
      const response = await fetch(`${apiBase}/customers/${selectedCustomerId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: customerDraft.name.trim(),
          phone: customerDraft.phone
        })
      });

      if (!response.ok) {
        throw new Error('save failed');
      }

      const updated = await response.json();
      setSelectedCustomer(updated);
      setCustomers((current) =>
        current.map((customer) =>
          customer.id === updated.id
            ? {
                ...customer,
                name: updated.name,
                phone: updated.phone,
                plate: updated.plate,
                vehicle_count: updated.vehicle_count,
                latest_vehicle_plate: updated.latest_vehicle_plate,
                created_at: updated.created_at
              }
            : customer
        )
      );
      setActionStatus('saved');
    } catch {
      setActionStatus('error');
    }
  }

  async function handleCustomerDelete() {
    if (!selectedCustomerId) {
      return;
    }

    const shouldDelete = window.confirm('Excluir este cliente também remove os veículos e atendimentos vinculados. Continuar?');
    if (!shouldDelete) {
      return;
    }

    const apiBase = import.meta.env.VITE_API_URL ?? 'http://localhost:5000/api';

    try {
      setActionStatus('deleting');
      const response = await fetch(`${apiBase}/customers/${selectedCustomerId}`, {
        method: 'DELETE'
      });

      if (!response.ok) {
        throw new Error('delete failed');
      }

      setCustomers((current) => current.filter((customer) => customer.id !== selectedCustomerId));
      closeCustomerModal();
    } catch {
      setActionStatus('error');
    }
  }

  const stats = useMemo(() => {
    const total = customers.length;
    const withPlate = customers.filter((customer) => Boolean(customer.latest_vehicle_plate || customer.plate)).length;
    const recent = customers.filter((customer) => isFromToday(customer.created_at)).length;

    return { total, withPlate, recent };
  }, [customers]);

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
              <a key={item.label} className={`nav-item ${item.href === activeHref ? 'active' : ''}`} href={item.href}>
                <Icon size={18} strokeWidth={2} />
                <span>{item.label}</span>
              </a>
            );
          })}
        </nav>

        <section className="promo-card">
          <p className="promo-title">Clientes organizados e acessíveis.</p>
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
              <span>Clientes</span>
              <ChevronDown size={16} />
            </button>
            <button className="pill-button">
              <Wallet size={16} />
              <span>Cadastro</span>
            </button>
          </div>
        </header>

        <section className="clientes-section">
          <section className="module-hero-panel panel-card">
            <div className="module-hero-copy">
              <p className="attendance-kicker">Clientes</p>
              <h2>Base de clientes cadastrados</h2>
              <p>Lista vinda direto do banco de dados, com telefone, placa e data de criação.</p>
              <div className="module-hero-tags">
                <span>Cadastro vivo</span>
                <span>{stats.total} clientes</span>
                <span>{stats.withPlate} com veículo</span>
              </div>
            </div>
            <div className="module-hero-spotlight clients-hero-spotlight">
              <span className="module-spotlight-label">Clientes</span>
              <strong>{stats.total}</strong>
              <p>clientes ativos na base</p>
              <div className="module-spotlight-bars" aria-hidden="true">
                <span />
                <span />
                <span />
              </div>
            </div>
          </section>

          <section className="clientes-stats-grid">
            <article className="clientes-stat-card">
              <span>Total de clientes</span>
              <strong>{stats.total}</strong>
            </article>
            <article className="clientes-stat-card">
              <span>Com placa cadastrada</span>
              <strong>{stats.withPlate}</strong>
            </article>
            <article className="clientes-stat-card">
              <span>Novos hoje</span>
              <strong>{stats.recent}</strong>
            </article>
          </section>

          <div className="module-workspace clientes-workspace">
            <article className="panel-card clientes-list-card">
              <div className="panel-head">
                <div>
                  <h2>Clientes do banco</h2>
                  <span className="panel-subtitle">Clique em qualquer linha para ver detalhes, editar ou excluir.</span>
                </div>
                <div className="clientes-search">
                  <Search size={16} />
                  <input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Buscar por nome, telefone ou placa"
                  />
                </div>
              </div>

              <div className="clientes-table-head">
                <span>Cliente</span>
                <span>Telefone</span>
                <span>Placa</span>
                <span>Criado em</span>
              </div>

              <div className="clientes-list">
                {filteredCustomers.map((customer) => (
                  <button type="button" className="clientes-row clientes-row-button" key={customer.id} onClick={() => openCustomer(customer.id)}>
                    <div className="clientes-name">
                      <div className="clientes-avatar">{getInitials(customer.name)}</div>
                      <div>
                        <strong>{customer.name}</strong>
                        <span>ID {customer.id}</span>
                      </div>
                    </div>
                    <span>{formatPhone(customer.phone)}</span>
                    <span>{formatPlate(customer.latest_vehicle_plate || customer.plate)}</span>
                    <span>{formatDate(customer.created_at)}</span>
                  </button>
                ))}

                {filteredCustomers.length === 0 ? (
                  <div className="clientes-empty">
                    Nenhum cliente encontrado para essa busca.
                  </div>
                ) : null}
              </div>
            </article>

            <aside className="module-side-stack">
              <article className="panel-card module-rail-card">
                <div className="panel-head">
                  <h2>Novo cliente</h2>
                </div>
                <form className="module-quick-form" onSubmit={handleCustomerCreate}>
                  <label>
                    Nome
                    <input
                      value={newCustomerDraft.name}
                      onChange={(event) => setNewCustomerDraft((current) => ({ ...current, name: event.target.value }))}
                      placeholder="Nome do cliente"
                    />
                  </label>
                  <label>
                    Telefone
                  <input
                    value={newCustomerDraft.phone}
                    onChange={(event) => setNewCustomerDraft((current) => ({ ...current, phone: maskPhoneInput(event.target.value) }))}
                    placeholder="(11) 99999-9999"
                    inputMode="numeric"
                  />
                  </label>
                  <button className="primary-cta module-quick-cta" type="submit" disabled={createStatus === 'saving'}>
                    {createStatus === 'saving' ? 'Salvando...' : 'Adicionar cliente'}
                  </button>
                  {createStatus === 'saved' ? <p className="form-feedback success">Cliente criado com sucesso.</p> : null}
                  {createStatus === 'error' ? <p className="form-feedback error">Não foi possível criar o cliente.</p> : null}
                </form>
              </article>

              <article className="panel-card module-rail-card">
                <div className="panel-head">
                  <h2>Resumo da base</h2>
                </div>
                <div className="module-rail-points">
                  <div className="module-rail-point">
                    <span>Hoje</span>
                    <strong>{stats.recent}</strong>
                    <small>clientes novos cadastrados</small>
                  </div>
                  <div className="module-rail-point">
                    <span>Veículos</span>
                    <strong>{stats.withPlate}</strong>
                    <small>cadastros com placa vinculada</small>
                  </div>
                  <div className="module-rail-point">
                    <span>Busca</span>
                    <strong>{filteredCustomers.length}</strong>
                    <small>resultado(s) exibidos agora</small>
                  </div>
                </div>
              </article>

              <article className="panel-card module-rail-card module-accent-card">
                <div className="panel-head">
                  <h2>Fluxo do cadastro</h2>
                </div>
                <p className="module-accent-copy">
                  Abra um cliente para editar dados, conferir veículos vinculados e revisar os últimos atendimentos.
                </p>
                <div className="module-accent-chip">
                  <span />
                  Cadastro unificado
                </div>
              </article>
            </aside>
          </div>
        </section>

        {selectedCustomerId ? (
          <CustomerDetailsModal
            customer={selectedCustomer}
            status={selectedCustomerStatus}
            draft={customerDraft}
            setDraft={setCustomerDraft}
            onClose={closeCustomerModal}
            onSave={handleCustomerSave}
            onDelete={handleCustomerDelete}
            actionStatus={actionStatus}
          />
        ) : null}
      </main>
    </div>
  );
}

function CustomerDetailsModal({
  customer,
  status,
  draft,
  setDraft,
  onClose,
  onSave,
  onDelete,
  actionStatus
}) {
  const isLoading = status === 'loading';

  return (
    <div className="modal-overlay" role="presentation" onClick={onClose}>
      <div className="agenda-modal clientes-modal" role="dialog" aria-modal="true" onClick={(event) => event.stopPropagation()}>
        <div className="agenda-modal-header">
          <div>
            <p className="agenda-modal-kicker">Detalhes do cliente</p>
            <h3>{customer?.name || 'Carregando...'}</h3>
            <span className="clientes-modal-subtitle">
              {customer ? `ID ${customer.id} · ${customer.vehicle_count || 0} veículo(s)` : 'Buscando dados do banco'}
            </span>
          </div>
          <button className="modal-close" type="button" onClick={onClose} aria-label="Fechar detalhes">
            ×
          </button>
        </div>

        {isLoading ? (
          <div className="clientes-modal-loading">Carregando informações do cliente...</div>
        ) : customer ? (
          <>
            <form className="clientes-edit-form" onSubmit={onSave}>
              <div className="form-grid two">
                <label>
                  Nome
                  <input
                    value={draft.name}
                    onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))}
                    placeholder="Nome do cliente"
                  />
                </label>
                <label>
                  Telefone
                  <input
                    value={draft.phone}
                    onChange={(event) => setDraft((current) => ({ ...current, phone: maskPhoneInput(event.target.value) }))}
                    placeholder="(11) 99999-9999"
                    inputMode="numeric"
                  />
                </label>
              </div>

              <div className="clientes-modal-actions">
                <button className="modal-secondary" type="submit" disabled={actionStatus === 'saving'}>
                  <Pencil size={16} />
                  {actionStatus === 'saving' ? 'Salvando...' : 'Salvar alterações'}
                </button>
                <button className="modal-danger" type="button" onClick={onDelete} disabled={actionStatus === 'deleting'}>
                  <Trash2 size={16} />
                  {actionStatus === 'deleting' ? 'Excluindo...' : 'Excluir cliente'}
                </button>
              </div>
            </form>

            <div className="agenda-modal-grid">
              <section className="agenda-modal-card">
                <p className="agenda-modal-label">Veículos</p>
                {customer.vehicles?.length ? (
                  <div className="clientes-vehicle-list">
                    {customer.vehicles.map((vehicle) => (
                      <div className="clientes-vehicle-item" key={vehicle.id}>
                        <strong>{vehicle.plate}</strong>
                        <span>
                          {vehicle.model}
                          {vehicle.color ? ` · ${vehicle.color}` : ''}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <span>Sem veículos cadastrados.</span>
                )}
              </section>

              <section className="agenda-modal-card">
                <p className="agenda-modal-label">Últimos atendimentos</p>
                {customer.bookings?.length ? (
                  <div className="clientes-booking-list">
                    {customer.bookings.map((booking) => (
                      <div className="clientes-booking-item" key={booking.id}>
                        <strong>{booking.service || 'Sem serviço'}</strong>
                        <span>
                          {formatDate(booking.scheduled_at)} · {getStatusLabel(booking.status)}
                        </span>
                        <small>{booking.vehicle_plate || 'Sem placa'}</small>
                      </div>
                    ))}
                  </div>
                ) : (
                  <span>Sem atendimentos vinculados.</span>
                )}
              </section>
            </div>

            {actionStatus === 'error' ? <p className="form-feedback error">Não foi possível concluir a ação.</p> : null}
            <div className="agenda-modal-actions end">
              <button className="modal-secondary" type="button" onClick={onClose}>
                Fechar
              </button>
            </div>
          </>
        ) : (
          <div className="clientes-modal-loading">Não foi possível carregar este cliente.</div>
        )}
      </div>
    </div>
  );
}

function getInitials(name) {
  if (!name) return 'LV';
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('')
    .slice(0, 2);
}

function formatPhone(value) {
  const digits = String(value || '').replace(/\D/g, '').slice(0, 11);

  if (!digits) return '--';
  if (digits.length <= 2) return `(${digits}`;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

function maskPhoneInput(value) {
  const digits = String(value || '').replace(/\D/g, '').slice(0, 11);

  if (!digits) return '';
  if (digits.length <= 2) return `(${digits}`;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

function formatPlate(value) {
  const plate = String(value || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 7);
  return plate || '--';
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

function getStatusLabel(status) {
  if (status === 'in_progress') {
    return 'Em andamento';
  }

  if (status === 'scheduled') {
    return 'Agendado';
  }

  if (status === 'completed') {
    return 'Finalizado';
  }

  return 'Aguardando';
}

function isFromToday(value) {
  if (!value) return false;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return false;

  const today = new Date();
  return (
    date.getFullYear() === today.getFullYear() &&
    date.getMonth() === today.getMonth() &&
    date.getDate() === today.getDate()
  );
}
