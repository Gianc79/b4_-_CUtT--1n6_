import React from 'react';
import { TabType } from './TopBar';
import {
  OfficeStockIcon,
  OfficeDemandIcon,
  OfficeOptimizeIcon,
  OfficeGuideIcon,
} from './OfficeIcons';

interface BottomNavProps {
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
  className?: string;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onTabChange,
  className,
}) => {
  return (
    <nav
      className={`floating-bottom-nav ${className || ''}`.trim()}
      aria-label="Navigazione principale"
    >
      <button
        type="button"
        className={`floating-nav-item ${activeTab === 'stock' ? 'active' : ''}`}
        onClick={() => onTabChange('stock')}
        aria-label="Scheda Giacenza"
      >
        <OfficeStockIcon size={22} />
        <span className="nav-item-label">Giacenza</span>
      </button>

      <button
        type="button"
        className={`floating-nav-item ${activeTab === 'demand' ? 'active' : ''}`}
        onClick={() => onTabChange('demand')}
        aria-label="Scheda Richiesta"
      >
        <OfficeDemandIcon size={22} />
        <span className="nav-item-label">Richiesta</span>
      </button>

      <button
        type="button"
        className={`floating-nav-item ${activeTab === 'results' ? 'active' : ''}`}
        onClick={() => onTabChange('results')}
        aria-label="Scheda Ottimizza"
      >
        <OfficeOptimizeIcon size={22} />
        <span className="nav-item-label">Ottimizza</span>
      </button>

      <button
        type="button"
        className={`floating-nav-item ${activeTab === 'help' ? 'active' : ''}`}
        onClick={() => onTabChange('help')}
        aria-label="Scheda Guida"
      >
        <OfficeGuideIcon size={22} />
        <span className="nav-item-label">Guida</span>
      </button>
    </nav>
  );
};
