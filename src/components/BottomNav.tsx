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
    <nav className={`floating-bottom-nav ${className || ''}`.trim()} aria-label="Navigazione principale">
      {/* 1) Giacenza */}
      <button
        type="button"
        className={`floating-nav-item ${activeTab === 'stock' ? 'active' : ''}`}
        onClick={() => onTabChange('stock')}
        aria-label="Scheda Giacenza"
      >
        <div className="nav-item-icon-wrap">
          <OfficeStockIcon size={24} />
        </div>
        <span className="nav-item-label">Giacenza</span>
      </button>

      {/* 2) Richiesta */}
      <button
        type="button"
        className={`floating-nav-item ${activeTab === 'demand' ? 'active' : ''}`}
        onClick={() => onTabChange('demand')}
        aria-label="Scheda Richiesta"
      >
        <div className="nav-item-icon-wrap">
          <OfficeDemandIcon size={24} />
        </div>
        <span className="nav-item-label">Richiesta</span>
      </button>

      {/* 3) Ottimizza */}
      <button
        type="button"
        className={`floating-nav-item ${activeTab === 'results' ? 'active' : ''}`}
        onClick={() => onTabChange('results')}
        aria-label="Scheda Ottimizza"
      >
        <div className="nav-item-icon-wrap">
          <OfficeOptimizeIcon size={24} />
        </div>
        <span className="nav-item-label">Ottimizza</span>
      </button>

      {/* 4) Guida */}
      <button
        type="button"
        className={`floating-nav-item ${activeTab === 'help' ? 'active' : ''}`}
        onClick={() => onTabChange('help')}
        aria-label="Scheda Guida"
      >
        <div className="nav-item-icon-wrap">
          <OfficeGuideIcon size={24} />
        </div>
        <span className="nav-item-label">Guida</span>
      </button>
    </nav>
  );
};
