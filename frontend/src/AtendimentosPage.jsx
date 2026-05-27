import {
  CalendarDays,
  Car,
  ChevronDown,
  CircleDollarSign,
  FileText,
  Grid2X2,
  LayoutDashboard,
  Menu,
  Package,
  Plus,
  Settings,
  Sparkles,
  UserRound,
  Users,
  Wallet,
  Wrench,
  TrendingUp
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

const sidebarItems = [
  { label: 'Dashboard', icon: LayoutDashboard, href: '/' },
  { label: 'Atendimentos', icon: Car, href: '/atendimentos.html', active: true },
  { label: 'Clientes', icon: Users, href: '/clientes.html' },
  { label: 'Veículos', icon: Car, href: '#' },
  { label: 'Serviços', icon: Wrench, href: '#' },
  { label: 'Pacotes e Planos', icon: Package, href: '#' },
  { label: 'Produtos', icon: Grid2X2, href: '#' },
  { label: 'Estoque', icon: Grid2X2, href: '#' },
  { label: 'Financeiro', icon: CircleDollarSign, href: '#' },
  { label: 'Relatórios', icon: FileText, href: '#' },
  { label: 'Funcionários', icon: UserRound, href: '#' },
  { label: 'Promoções', icon: Sparkles, href: '#' },
  { label: 'Configurações', icon: Settings, href: '#' }
];

const attendanceFallback = [
  {
    id: 1,
    customer: { name: 'Carlos Mendes', phone: '(11) 99999-1234' },
    vehicle: { plate: 'ABC1D23', model: 'SUV', color: 'Preto' },
    service: { name: 'Lavagem Completa' },
    scheduled_at: '09:30',
    status: 'in_progress',
    notes: 'SUV preto'
  },
  {
    id: 2,
    customer: { name: 'Marina Souza', phone: '(11) 98888-4455' },
    vehicle: { plate: 'DEF2G45', model: 'Hatch', color: 'Branco' },
    service: { name: 'Higienização Interna' },
    scheduled_at: '10:10',
    status: 'scheduled',
    notes: 'Cliente VIP'
  },
  {
    id: 3,
    customer: { name: 'João Pedro', phone: '(11) 97777-3322' },
    vehicle: { plate: 'GHI3J67', model: 'Moto', color: 'Vermelha' },
    service: { name: 'Lavagem Simples' },
    scheduled_at: '10:40',
    status: 'pending',
    notes: 'Moto vermelha'
  }
];

const statusOptions = [
  { value: 'scheduled', label: 'Agendado' },
  { value: 'pending', label: 'Aguardando' },
  { value: 'in_progress', label: 'Em andamento' },
  { value: 'completed', label: 'Finalizado' }
];

const initialForm = {
  customerName: '',
  customerPhone: '',
  vehiclePlate: '',
  vehicleModel: '',
  vehicleColor: '',
  scheduledAt: '',
  serviceId: '1',
  status: 'scheduled',
  notes: ''
};

export default function AttendantsPage() {
  const [mounted, setMounted] = useState(false);
  const [bookings, setBookings] = useState(attendanceFallback);
  const [services, setServices] = useState([
    { id: 1, name: 'Lavagem Completa' },
    { id: 2, name: 'Lavagem Simples' },
    { id: 3, name: 'Higienização Interna' }
  ]);
  const [bookingStatus, setBookingStatus] = useState('idle');
  const [form, setForm] = useState(initialForm);
  const [touched, setTouched] = useState({});
  const [selectedAgendaBooking, setSelectedAgendaBooking] = useState(null);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setSelectedAgendaBooking(null);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const apiBase = import.meta.env.VITE_API_URL ?? 'http://localhost:5000/api';

    async function loadData() {
      try {
        const [bookingsResponse, servicesResponse] = await Promise.all([
          fetch(`${apiBase}/bookings`, { signal: controller.signal }),
          fetch(`${apiBase}/services`, { signal: controller.signal })
        ]);

        if (bookingsResponse.ok) {
          setBookings(await bookingsResponse.json());
        }

        if (servicesResponse.ok) {
          const serviceData = await servicesResponse.json();
          if (Array.isArray(serviceData) && serviceData.length > 0) {
            setServices(serviceData);
            setForm((current) => ({ ...current, serviceId: String(serviceData[0].id) }));
          }
        }
      } catch (error) {
        if (error.name !== 'AbortError') {
          setBookings(attendanceFallback);
        }
      }
    }

    loadData();
    return () => controller.abort();
  }, []);

  const bookingErrors = validateBooking(form);
  const agendaBookings = useMemo(() => {
    const source = bookings.length > 0 ? bookings : attendanceFallback;
    return [...source].sort((left, right) => getBookingStartMinutes(left) - getBookingStartMinutes(right));
  }, [bookings]);
  const agendaDateLabel = useMemo(() => formatAgendaDateLabel(), []);

  function openAgendaDetails(booking) {
    setSelectedAgendaBooking(booking);
  }

  function handleChange(event) {
    const { name, value } = event.target;

    if (name === 'customerPhone') {
      setForm((current) => ({ ...current, [name]: maskPhone(value) }));
      return;
    }

    if (name === 'vehiclePlate') {
      setForm((current) => ({ ...current, [name]: maskMercosulPlate(value) }));
      return;
    }

    setForm((current) => ({ ...current, [name]: value }));
  }

  function handleBlur(event) {
    const { name } = event.target;
    setTouched((current) => ({ ...current, [name]: true }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setTouched({
      customerName: true,
      customerPhone: true,
      vehiclePlate: true,
      vehicleModel: true,
      scheduledAt: true,
      serviceId: true
    });

    if (Object.keys(bookingErrors).length > 0) {
      setBookingStatus('error');
      return;
    }

    const apiBase = import.meta.env.VITE_API_URL ?? 'http://localhost:5000/api';
    const payload = {
      customer: {
        name: form.customerName.trim(),
        phone: normalizePhone(form.customerPhone)
      },
      vehicle: {
        plate: normalizePlate(form.vehiclePlate),
        model: form.vehicleModel.trim(),
        color: form.vehicleColor.trim() || null
      },
      scheduled_at: form.scheduledAt,
      service_id: Number(form.serviceId),
      status: form.status,
      notes: form.notes.trim()
    };

    try {
      setBookingStatus('saving');
      const response = await fetch(`${apiBase}/bookings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        throw new Error('save failed');
      }

      setBookingStatus('saved');
      setTouched({});
      setForm(initialForm);

      const refreshed = await fetch(`${apiBase}/bookings`);
      if (refreshed.ok) {
        setBookings(await refreshed.json());
      }
    } catch {
      setBookingStatus('error');
    }
  }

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
              <a key={item.label} className={`nav-item ${item.active ? 'active' : ''}`} href={item.href}>
                <Icon size={18} strokeWidth={2} />
                <span>{item.label}</span>
              </a>
            );
          })}
        </nav>

        <section className="promo-card">
          <p className="promo-title">Agenda rápida e organizada.</p>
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
              <span>Atendimentos</span>
              <ChevronDown size={16} />
            </button>
            <button className="pill-button">
              <Wallet size={16} />
              <span>Operação</span>
            </button>
          </div>
        </header>

        <section className="attendance-section">
          <div className="attendance-header">
            <div>
              <p className="attendance-kicker">Atendimentos</p>
              <h2>Fila operacional do lava-rápido</h2>
              <p>Cadastre cliente, carro e serviço no mesmo fluxo. A placa segue o padrão Mercosul e é validada na entrada.</p>
            </div>
            <a className="primary-cta" href="#novo-atendimento">
              <Plus size={16} />
              Novo atendimento
            </a>
          </div>

          <div className="attendance-grid">
            <article className="panel-card attendance-list-card">
              <div className="panel-head">
                <h2>Atendimentos do dia</h2>
                <button className="select-button" type="button">
                  <span>{agendaBookings.length} na agenda</span>
                  <TrendingUp size={16} />
                </button>
              </div>

              <div className="attendance-toolbar">
                <button className="filter-chip active" type="button">Todos</button>
                <button className="filter-chip" type="button">Agendados</button>
                <button className="filter-chip" type="button">Em andamento</button>
                <button className="filter-chip" type="button">Finalizados</button>
              </div>

              <AgendaDayView
                bookings={agendaBookings}
                services={services}
                dateLabel={agendaDateLabel}
                onOpenBooking={openAgendaDetails}
              />
            </article>

            <aside className="panel-card attendance-form-card" id="novo-atendimento">
              <div className="panel-head">
                <h2>Novo atendimento</h2>
                <span className="panel-subtitle">Cliente + carro + serviço</span>
              </div>

              <form className="attendance-form" onSubmit={handleSubmit}>
                <section className="form-section">
                  <p className="form-section-title">Cliente</p>
                  <div className="form-grid two">
                    <label>
                      Nome
                      <input
                        name="customerName"
                        value={form.customerName}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        className={inputClass(Boolean(touched.customerName && bookingErrors.customerName))}
                        placeholder="Ex: Carlos Mendes"
                      />
                      {showError(touched.customerName, bookingErrors.customerName) ? <span className="field-hint">Informe o nome do cliente.</span> : null}
                    </label>

                    <label>
                      Telefone
                      <input
                        name="customerPhone"
                        value={form.customerPhone}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        className={inputClass(Boolean(touched.customerPhone && bookingErrors.customerPhone))}
                        placeholder="(11) 99999-9999"
                        inputMode="numeric"
                        autoComplete="tel"
                        maxLength={15}
                      />
                      {showError(touched.customerPhone, bookingErrors.customerPhone) ? <span className="field-hint">Use DDD e número válidos.</span> : null}
                    </label>
                  </div>
                </section>

                <section className="form-section">
                  <p className="form-section-title">Carro do cliente</p>
                  <div className="form-grid two">
                    <label>
                      Modelo
                      <input
                        name="vehicleModel"
                        value={form.vehicleModel}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        className={inputClass(Boolean(touched.vehicleModel && bookingErrors.vehicleModel))}
                        placeholder="Ex: Corolla, Civic, HB20"
                      />
                        {showError(touched.vehicleModel, bookingErrors.vehicleModel) ? <span className="field-hint">Informe o modelo do veículo.</span> : null}
                    </label>
                  </div>

                  <div className="plate-field-group plate-field-full">
                    <label>
                      Placa Mercosul
                      <input
                        name="vehiclePlate"
                        value={form.vehiclePlate}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        className={inputClass(Boolean(touched.vehiclePlate && bookingErrors.vehiclePlate))}
                        placeholder="ABC1D23"
                        maxLength={7}
                        autoCapitalize="characters"
                      />
                      {showError(touched.vehiclePlate, bookingErrors.vehiclePlate) ? <span className="field-hint">A placa precisa ter 7 caracteres.</span> : null}
                    </label>

                    <MercosulPlatePreview value={form.vehiclePlate} />
                  </div>

                  <label>
                    Cor
                    <input
                      name="vehicleColor"
                      value={form.vehicleColor}
                      onChange={handleChange}
                      placeholder="Ex: Preto"
                      className="field-control"
                    />
                  </label>
                </section>

                <section className="form-section">
                  <p className="form-section-title">Atendimento</p>
                  <div className="form-grid two">
                    <label>
                      Serviço
                      <select
                        name="serviceId"
                        value={form.serviceId}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        className={inputClass(Boolean(touched.serviceId && bookingErrors.serviceId))}
                      >
                        {services.map((service) => (
                          <option key={service.id} value={service.id}>
                            {service.name}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label>
                      Data e hora
                      <input
                        type="datetime-local"
                        name="scheduledAt"
                        value={form.scheduledAt}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        className={inputClass(Boolean(touched.scheduledAt && bookingErrors.scheduledAt))}
                      />
                      {showError(touched.scheduledAt, bookingErrors.scheduledAt) ? <span className="field-hint">Selecione a data e hora do atendimento.</span> : null}
                    </label>
                  </div>

                  <label>
                    Status
                    <select name="status" value={form.status} onChange={handleChange} className="field-control">
                      {statusOptions.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Observações
                    <textarea
                      name="notes"
                      value={form.notes}
                      onChange={handleChange}
                      placeholder="Detalhes do atendimento"
                      rows="4"
                      className="field-control"
                    />
                  </label>
                </section>

                <button className="primary-cta submit" type="submit" disabled={bookingStatus === 'saving'}>
                  {bookingStatus === 'saving' ? 'Salvando...' : 'Salvar atendimento'}
                </button>

              {bookingStatus === 'saved' ? <p className="form-feedback success">Atendimento salvo com sucesso.</p> : null}
              {bookingStatus === 'error' ? <p className="form-feedback error">Corrija os campos antes de salvar.</p> : null}
            </form>
          </aside>
        </div>
      </section>

      {selectedAgendaBooking ? (
        <AgendaDetailsModal booking={selectedAgendaBooking} onClose={() => setSelectedAgendaBooking(null)} />
      ) : null}
      </main>
    </div>
  );
}

function MercosulPlatePreview({ value }) {
  const plate = formatPlatePreview(value);

  return (
    <div className="plate-preview-card" aria-label={`Prévia da placa ${plate.display}`}>
      <svg viewBox="0 0 520 180" className="plate-preview-svg" role="img" aria-hidden="true">
        <defs>
          <linearGradient id="plateOuter" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#171717" />
            <stop offset="100%" stopColor="#050505" />
          </linearGradient>
          <linearGradient id="plateBlue" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#103f9b" />
            <stop offset="100%" stopColor="#184fb8" />
          </linearGradient>
          <linearGradient id="plateBody" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#fcfdff" />
            <stop offset="100%" stopColor="#f2f6fb" />
          </linearGradient>
          <pattern id="securityDots" width="78" height="54" patternUnits="userSpaceOnUse">
            <circle cx="18" cy="15" r="2.6" fill="#d9dde4" opacity="0.85" />
            <circle cx="52" cy="36" r="2.6" fill="#d9dde4" opacity="0.85" />
            <circle cx="30" cy="44" r="1.9" fill="#e4e7ed" opacity="0.95" />
            <circle cx="63" cy="16" r="1.8" fill="#e4e7ed" opacity="0.9" />
            <circle cx="8" cy="34" r="1.7" fill="#dfe4eb" opacity="0.85" />
            <text x="10" y="50" fill="#d6dbe3" fontSize="12" fontWeight="700" opacity="0.32" transform="rotate(-14 10 50)">
              BR
            </text>
          </pattern>
          <pattern id="diagText" width="120" height="54" patternUnits="userSpaceOnUse" patternTransform="rotate(-14)">
            <text x="0" y="38" fill="#cfd6df" fontSize="13" fontWeight="700" opacity="0.22">
              BRASIL
            </text>
          </pattern>
          <filter id="plateShadow" x="-20%" y="-20%" width="140%" height="170%">
            <feDropShadow dx="0" dy="10" stdDeviation="12" floodColor="#17304a" floodOpacity="0.18" />
          </filter>
        </defs>

        <g filter="url(#plateShadow)">
          <rect x="10" y="10" width="500" height="160" rx="18" fill="url(#plateOuter)" />
          <rect x="14" y="14" width="492" height="152" rx="14" fill="url(#plateBody)" />
          <rect x="14" y="14" width="492" height="36" rx="14" fill="url(#plateBlue)" />
          <rect x="14" y="42" width="492" height="124" rx="0" fill="url(#plateBody)" />
          <rect x="14" y="42" width="492" height="124" rx="0" fill="url(#securityDots)" opacity="0.55" />
          <rect x="14" y="42" width="492" height="124" rx="0" fill="url(#diagText)" opacity="0.48" />
          <rect x="18" y="46" width="22" height="22" fill="#e8ebef" opacity="0.8" />
          <rect x="19" y="47" width="4" height="4" fill="#cfd3da" />
          <rect x="25" y="47" width="4" height="4" fill="#cfd3da" />
          <rect x="31" y="47" width="4" height="4" fill="#cfd3da" />
          <rect x="19" y="53" width="4" height="4" fill="#cfd3da" />
          <rect x="25" y="53" width="4" height="4" fill="#cfd3da" />
          <rect x="31" y="53" width="4" height="4" fill="#cfd3da" />
          <rect x="19" y="59" width="4" height="4" fill="#cfd3da" />
          <rect x="25" y="59" width="4" height="4" fill="#cfd3da" />
          <rect x="31" y="59" width="4" height="4" fill="#cfd3da" />

          <text x="35" y="34" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="700" letterSpacing="0.8">
            MERCOSUL
          </text>
          <text x="260" y="33" textAnchor="middle" fill="#ffffff" fontSize="24" fontWeight="800" letterSpacing="3">
            BRASIL
          </text>
          <g transform="translate(460 18)">
            <rect x="0" y="0" width="36" height="28" rx="3" fill="#f4d00a" />
            <rect x="3" y="3" width="30" height="22" rx="2" fill="#19713e" />
            <path d="M18 5 L29 14 L18 23 L7 14 Z" fill="#f4d00a" />
            <circle cx="18" cy="14" r="5.2" fill="#1d5dbb" />
            <path d="M12.4 14.2 C15.6 12, 20.4 12, 23.6 14.2" fill="none" stroke="#ffffff" strokeWidth="1.2" />
          </g>
        </g>

        <text x="42" y="148" fill="#111" fontSize="34" fontWeight="800" letterSpacing="0.5">
          BR
        </text>

        {plate.chars.map((char, index) => (
          <text
            key={`${char}-${index}`}
            x={index === 0 ? 118 : 118 + index * 56}
            y="123"
            className="plate-preview-number"
            textAnchor="middle"
            fill={char === '_' ? '#c8d0da' : '#111111'}
            fontSize="64"
            fontWeight="800"
          >
            {char}
          </text>
        ))}
      </svg>
    </div>
  );
}

function AgendaDayView({ bookings, services, dateLabel, onOpenBooking }) {
  const timelineStart = 8 * 60;
  const timelineEnd = 19 * 60;
  const slotHeight = 72;
  const timelineHeight = ((timelineEnd - timelineStart) / 60) * slotHeight;

  const agendaEvents = useMemo(() => {
    const serviceDurationById = new Map(services.map((service) => [String(service.id), service.duration_minutes || 45]));
    return buildAgendaEvents(bookings, serviceDurationById, timelineStart, timelineEnd);
  }, [bookings, services]);

  return (
    <div className="agenda-view">
      <div className="agenda-meta">
        <div>
          <p className="agenda-kicker">Calendário do dia</p>
          <h3>{dateLabel}</h3>
        </div>
        <div className="agenda-summary">
          <span className="agenda-dot blue" />
          {agendaEvents.length} atendimentos
        </div>
      </div>

      <div className="agenda-legend-bar">
        <span><i className="legend-line today" /> Horário ocupado</span>
        <span><i className="legend-line yesterday" /> Horário livre</span>
      </div>

      <div className="agenda-board">
        <div className="agenda-time-rail" style={{ height: `${timelineHeight}px` }}>
          {Array.from({ length: 12 }, (_, index) => {
            const hour = 8 + index;
            return (
              <div key={hour} className="agenda-hour-label" style={{ top: `${index * slotHeight}px` }}>
                <span>{`${String(hour).padStart(2, '0')}h`}</span>
              </div>
            );
          })}
        </div>

        <div className="agenda-timeline" style={{ height: `${timelineHeight}px` }}>
          {Array.from({ length: 11 }, (_, index) => (
            <div key={index} className="agenda-slot-line" style={{ top: `${index * slotHeight}px` }} />
          ))}

          {agendaEvents.map((event) => (
            <article
              key={event.booking.id}
              className={`agenda-event tone-${event.statusClass}`}
              style={{
                top: `${event.top}px`,
                height: `${event.height}px`,
                left: `calc(12px + ${event.leftPct}%)`,
                width: `calc(${event.widthPct}% - 16px)`
              }}
            >
              <button
                type="button"
                className="agenda-event-top"
                onClick={() => onOpenBooking?.(event.booking)}
                aria-label={`Ver detalhes de ${event.booking.customer.name}`}
              >
                <div className="agenda-event-time">{formatAgendaTime(event.booking.scheduled_at)}</div>
                <div className="agenda-event-name-wrap">
                  <div className="agenda-event-avatar">{getInitials(event.booking.customer.name)}</div>
                  <strong>{event.booking.customer.name}</strong>
                </div>
                <span className={`agenda-event-status ${event.statusClass}`}>{getStatusLabel(event.booking.status)}</span>
              </button>

              <div className="agenda-event-body">
                <div className="agenda-event-chips">
                  <span className="agenda-chip">{event.booking.vehicle?.plate || 'Sem placa'}</span>
                  <span className="agenda-chip soft">{event.booking.service?.name || 'Sem serviço'}</span>
                </div>
                <p>{event.booking.notes || 'Sem observações'}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}

function buildAgendaEvents(bookings, serviceDurationById, timelineStart, timelineEnd) {
  const events = bookings
    .map((booking) => {
      const startMinutes = getBookingStartMinutes(booking);
      const duration = serviceDurationById.get(String(booking.service?.id ?? '')) || 45;
      const endMinutes = startMinutes + duration;
      const statusClass =
        booking.status === 'completed'
          ? 'green'
          : booking.status === 'pending'
            ? 'orange'
            : 'blue';

      return {
        booking,
        startMinutes,
        endMinutes,
        duration,
        statusClass,
        top: Math.max(0, ((startMinutes - timelineStart) / 60) * 72),
        height: Math.max((duration / 60) * 72, 58)
      };
    })
    .filter((event) => event.endMinutes > timelineStart && event.startMinutes < timelineEnd)
    .sort((left, right) => left.startMinutes - right.startMinutes || left.endMinutes - right.endMinutes);

  const clusters = [];
  let cluster = [];
  let clusterEnd = -1;

  events.forEach((event) => {
    if (cluster.length === 0) {
      cluster = [event];
      clusterEnd = event.endMinutes;
      return;
    }

    if (event.startMinutes < clusterEnd) {
      cluster.push(event);
      clusterEnd = Math.max(clusterEnd, event.endMinutes);
      return;
    }

    clusters.push(cluster);
    cluster = [event];
    clusterEnd = event.endMinutes;
  });

  if (cluster.length > 0) {
    clusters.push(cluster);
  }

  return clusters.flatMap((clusterEvents) => {
    const laneEnds = [];
    const assigned = clusterEvents.map((event) => {
      let laneIndex = laneEnds.findIndex((laneEnd) => laneEnd <= event.startMinutes);
      if (laneIndex === -1) {
        laneIndex = laneEnds.length;
        laneEnds.push(event.endMinutes);
      } else {
        laneEnds[laneIndex] = event.endMinutes;
      }

      return {
        ...event,
        laneIndex
      };
    });

    const laneCount = Math.max(laneEnds.length, 1);

    return assigned.map((event) => ({
      ...event,
      laneCount,
      leftPct: (event.laneIndex / laneCount) * 100,
      widthPct: 100 / laneCount
    }));
  });
}

function AgendaDetailsModal({ booking, onClose }) {
  const serviceName = booking.service?.name || 'Sem serviço';
  const servicePrice = booking.service?.price != null ? formatCurrency(booking.service.price) : 'R$ 0,00';
  const serviceDuration = booking.service?.duration_minutes ? `${booking.service.duration_minutes} min` : '--';

  return (
    <div className="modal-overlay" role="presentation" onClick={onClose}>
      <div
        className="agenda-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="agenda-modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="agenda-modal-header">
          <div>
            <p className="agenda-modal-kicker">Detalhes do agendamento</p>
            <h3 id="agenda-modal-title">{booking.customer.name}</h3>
            <span className={`agenda-event-status ${getStatusTone(booking.status)}`}>{getStatusLabel(booking.status)}</span>
          </div>
          <button className="modal-close" type="button" onClick={onClose} aria-label="Fechar detalhes">
            ×
          </button>
        </div>

        <div className="agenda-modal-grid">
          <section className="agenda-modal-card">
            <p className="agenda-modal-label">Cliente</p>
            <strong>{booking.customer.name}</strong>
            <span>{booking.customer.phone || 'Sem telefone'}</span>
          </section>

          <section className="agenda-modal-card">
            <p className="agenda-modal-label">Veículo</p>
            <strong>{booking.vehicle?.plate || 'Sem placa'}</strong>
            <span>{booking.vehicle?.model || 'Sem modelo'}{booking.vehicle?.color ? ` · ${booking.vehicle.color}` : ''}</span>
          </section>

          <section className="agenda-modal-card">
            <p className="agenda-modal-label">Serviço</p>
            <strong>{serviceName}</strong>
            <span>{serviceDuration} · {servicePrice}</span>
          </section>

          <section className="agenda-modal-card">
            <p className="agenda-modal-label">Agenda</p>
            <strong>{formatPtBrDateTime(booking.scheduled_at)}</strong>
            <span>{booking.notes || 'Sem observações'}</span>
          </section>
        </div>

        <div className="agenda-modal-actions">
          <button className="modal-secondary" type="button" onClick={onClose}>
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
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

function getStatusTone(status) {
  if (status === 'in_progress') {
    return 'blue';
  }

  if (status === 'completed') {
    return 'green';
  }

  if (status === 'pending') {
    return 'orange';
  }

  return 'blue';
}

function getInitials(name) {
  if (!name) {
    return 'LV';
  }

  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('')
    .slice(0, 2);
}

function formatPlatePreview(value) {
  const normalized = normalizePlate(value);
  const chars = normalized
    .split('')
    .slice(0, 7);

  return {
    display: normalized || '___ ____',
    chars: Array.from({ length: 7 }, (_, index) => chars[index] || '_')
  };
}

function formatCurrency(value) {
  const numeric = Number(value);
  if (Number.isNaN(numeric)) {
    return String(value);
  }

  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(numeric);
}

function maskMercosulPlate(value) {
  return normalizePlate(value);
}

function maskPhone(value) {
  const digits = value.replace(/\D/g, '').slice(0, 11);

  if (digits.length === 0) {
    return '';
  }

  if (digits.length <= 2) {
    return `(${digits}`;
  }

  if (digits.length <= 6) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  }

  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }

  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

function normalizePlate(value) {
  return value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 7);
}

function normalizePhone(value) {
  return value.replace(/\D/g, '').slice(0, 11);
}

function formatAgendaDateLabel() {
  return new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long'
  }).format(new Date());
}

function formatAgendaTime(value) {
  const parsed = parseAgendaDate(value);
  if (!parsed) {
    return '--:--';
  }

  return new Intl.DateTimeFormat('pt-BR', {
    hour: '2-digit',
    minute: '2-digit'
  }).format(parsed);
}

function parseAgendaDate(value) {
  if (!value) {
    return null;
  }

  if (/^\d{2}:\d{2}$/.test(value)) {
    const [hours, minutes] = value.split(':').map(Number);
    return new Date(2026, 4, 27, hours, minutes);
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function getBookingStartMinutes(booking) {
  const parsed = parseAgendaDate(booking.scheduled_at);
  if (!parsed) {
    return 8 * 60;
  }

  return parsed.getHours() * 60 + parsed.getMinutes();
}

function formatPtBrDateTime(value) {
  if (!value) {
    return '--';
  }

  if (/^\d{2}:\d{2}$/.test(value)) {
    return value;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short'
  }).format(date);
}

function isPlateValid(value) {
  return normalizePlate(value).length === 7;
}

function isPhoneValid(value) {
  const digits = normalizePhone(value);
  return digits.length === 10 || digits.length === 11;
}

function validateBooking(form) {
  const errors = {};

  if (!form.customerName.trim()) errors.customerName = true;
  if (!isPhoneValid(form.customerPhone)) errors.customerPhone = true;
  if (!isPlateValid(form.vehiclePlate)) errors.vehiclePlate = true;
  if (!form.vehicleModel.trim()) errors.vehicleModel = true;
  if (!form.scheduledAt) errors.scheduledAt = true;
  if (!form.serviceId) errors.serviceId = true;

  return errors;
}

function showError(touched, invalid) {
  return Boolean(touched && invalid);
}

function inputClass(invalid) {
  return `field-control ${invalid ? 'invalid' : ''}`;
}
