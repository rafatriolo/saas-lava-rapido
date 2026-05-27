import {
  Car,
  CircleDollarSign,
  FileText,
  Grid2X2,
  LayoutDashboard,
  Package,
  Settings,
  Sparkles,
  UserRound,
  Users,
  Wallet,
  Wrench
} from 'lucide-react';

export const sidebarItems = [
  { label: 'Dashboard', icon: LayoutDashboard, href: '/' },
  { label: 'Atendimentos', icon: Car, href: '/atendimentos.html' },
  { label: 'Clientes', icon: Users, href: '/clientes.html' },
  { label: 'Veículos', icon: Car, href: '/veiculos.html' },
  { label: 'Serviços', icon: Wrench, href: '/servicos.html' },
  { label: 'Checklist', icon: FileText, href: '/checklist.html' },
  { label: 'Fluxo', icon: Grid2X2, href: '/fluxo.html' },
  { label: 'Comandas', icon: Package, href: '/comandas.html' },
  { label: 'WhatsApp', icon: Sparkles, href: '/whatsapp.html' },
  { label: 'Fidelidade', icon: UserRound, href: '/fidelidade.html' },
  { label: 'Caixa', icon: CircleDollarSign, href: '/caixa.html' },
  { label: 'Estoque', icon: Grid2X2, href: '/estoque.html' },
  { label: 'Relatórios', icon: FileText, href: '/relatorios.html' },
  { label: 'Configurações', icon: Settings, href: '#' },
  { label: 'Funcionários', icon: UserRound, href: '#' },
  { label: 'Promoções', icon: Sparkles, href: '#' },
  { label: 'Financeiro', icon: Wallet, href: '#' }
];
