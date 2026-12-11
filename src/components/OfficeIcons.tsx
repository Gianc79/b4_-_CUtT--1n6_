import React from 'react';

export interface OfficeIconProps {
  size?: number;
  className?: string;
}

const baseProps = (size: number, className?: string) => ({
  viewBox: '0 0 24 24',
  width: size,
  height: size,
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.85,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  className,
  'aria-hidden': true as const,
  style: { display: 'block', flexShrink: 0 },
});

export const MenuDotsIcon: React.FC<OfficeIconProps> = ({ size = 20, className }) => (
  <svg {...baseProps(size, className)}>
    <circle cx="12" cy="5" r="1.4" fill="currentColor" stroke="none" />
    <circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" />
    <circle cx="12" cy="19" r="1.4" fill="currentColor" stroke="none" />
  </svg>
);

export const SunIcon: React.FC<OfficeIconProps> = ({ size = 18, className }) => (
  <svg {...baseProps(size, className)}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
  </svg>
);

export const MoonIcon: React.FC<OfficeIconProps> = ({ size = 18, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
  </svg>
);

export const BuildingIcon: React.FC<OfficeIconProps> = ({ size = 16, className }) => (
  <svg {...baseProps(size, className)}>
    <rect x="4" y="3" width="16" height="18" rx="2" />
    <path d="M9 21v-4h6v4M8 7h.01M12 7h.01M16 7h.01M8 11h.01M12 11h.01M16 11h.01" />
  </svg>
);

export const ClipboardPasteIcon: React.FC<OfficeIconProps> = ({ size = 18, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
    <rect x="8" y="2" width="8" height="4" rx="1" />
    <path d="M9 12h6M9 16h4" />
  </svg>
);

export const CheckIcon: React.FC<OfficeIconProps> = ({ size = 16, className }) => (
  <svg {...baseProps(size, className)}>
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

export const SearchIcon: React.FC<OfficeIconProps> = ({ size = 16, className }) => (
  <svg {...baseProps(size, className)}>
    <circle cx="11" cy="11" r="7" />
    <line x1="20" y1="20" x2="16.65" y2="16.65" />
  </svg>
);

export const PrinterIcon: React.FC<OfficeIconProps> = ({ size = 20, className }) => (
  <svg {...baseProps(size, className)}>
    <polyline points="6 9 6 2 18 2 18 9" />
    <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
    <rect x="6" y="14" width="12" height="8" />
  </svg>
);

export const OfficeSaveIcon: React.FC<OfficeIconProps> = ({ size = 20, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
    <polyline points="17 21 17 13 7 13 7 21" />
    <polyline points="7 3 7 8 15 8" />
  </svg>
);

export const OfficeSaveAsIcon: React.FC<OfficeIconProps> = ({ size = 20, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M17 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h10l4 4v4" />
    <polyline points="7 3 7 8 14 8" />
    <path d="M18.5 13.5a2.12 2.12 0 0 1 3 3L16 22l-4 1 1-4 5.5-5.5z" />
  </svg>
);

export const OfficeOpenFolderIcon: React.FC<OfficeIconProps> = ({ size = 20, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
    <path d="M2 10h20" />
  </svg>
);

export const OfficeExitIcon: React.FC<OfficeIconProps> = ({ size = 20, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
    <polyline points="16 17 21 12 16 7" />
    <line x1="21" y1="12" x2="9" y2="12" />
  </svg>
);

export const OfficeStockIcon: React.FC<OfficeIconProps> = ({ size = 20, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
    <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
    <line x1="12" y1="22.08" x2="12" y2="12" />
  </svg>
);

export const OfficeDemandIcon: React.FC<OfficeIconProps> = ({ size = 20, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
    <rect x="9" y="3" width="6" height="4" rx="1" />
    <line x1="9" y1="12" x2="15" y2="12" />
    <line x1="9" y1="16" x2="13" y2="16" />
  </svg>
);

export const OfficeSplitViewIcon: React.FC<OfficeIconProps> = ({ size = 20, className }) => (
  <svg {...baseProps(size, className)}>
    <rect x="3" y="4" width="18" height="16" rx="2" />
    <line x1="12" y1="4" x2="12" y2="20" />
  </svg>
);

export const OfficeOptimizeIcon: React.FC<OfficeIconProps> = ({ size = 20, className }) => (
  <svg {...baseProps(size, className)}>
    <circle cx="6" cy="6" r="2.5" />
    <circle cx="6" cy="18" r="2.5" />
    <line x1="20" y1="4" x2="8.12" y2="15.88" />
    <line x1="14.47" y1="14.48" x2="20" y2="20" />
    <line x1="8.12" y1="8.12" x2="12" y2="12" />
  </svg>
);

export const OfficeGuideIcon: React.FC<OfficeIconProps> = ({ size = 20, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
    <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
  </svg>
);

export const OfficeExcelImportIcon: React.FC<OfficeIconProps> = ({ size = 20, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <polyline points="14 2 14 8 20 8" />
    <path d="M12 18v-6" />
    <polyline points="9 15 12 18 15 15" />
  </svg>
);

export const OfficeExcelExportIcon: React.FC<OfficeIconProps> = ({ size = 20, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <polyline points="14 2 14 8 20 8" />
    <path d="M12 12v6" />
    <polyline points="9 15 12 12 15 15" />
  </svg>
);

export const OfficeSortAZIcon: React.FC<OfficeIconProps> = ({ size = 20, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M3 7h12M3 12h8M3 17h4" />
    <path d="M17 6v12m0 0-3-3m3 3 3-3" />
  </svg>
);

export const OfficeSortDirectionIcon: React.FC<OfficeIconProps & { isAsc?: boolean }> = ({
  size = 20,
  isAsc = true,
  className,
}) => (
  <svg {...baseProps(size, className)}>
    {isAsc ? (
      <>
        <path d="M4 17h5M4 12h9M4 7h13" />
        <path d="M19 18V6m0 0-2.5 2.5M19 6l2.5 2.5" />
      </>
    ) : (
      <>
        <path d="M4 7h13M4 12h9M4 17h5" />
        <path d="M19 6v12m0 0-2.5-2.5M19 18l2.5-2.5" />
      </>
    )}
  </svg>
);

export const OfficeTrashIcon: React.FC<OfficeIconProps> = ({ size = 18, className }) => (
  <svg {...baseProps(size, className)}>
    <polyline points="3 6 5 6 21 6" />
    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
    <path d="M10 11v6M14 11v6M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
  </svg>
);

export const OfficeAddCircleIcon: React.FC<OfficeIconProps> = ({ size = 18, className }) => (
  <svg {...baseProps(size, className)}>
    <circle cx="12" cy="12" r="9" />
    <line x1="12" y1="8" x2="12" y2="16" />
    <line x1="8" y1="12" x2="16" y2="12" />
  </svg>
);

export const OfficeRemoveCircleIcon: React.FC<OfficeIconProps> = ({ size = 18, className }) => (
  <svg {...baseProps(size, className)}>
    <circle cx="12" cy="12" r="9" />
    <line x1="8" y1="12" x2="16" y2="12" />
  </svg>
);

export const OfficeUndoIcon: React.FC<OfficeIconProps> = ({ size = 19, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M3 7v6h6" />
    <path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13" />
  </svg>
);

export const OfficeExportPrintIcon: React.FC<OfficeIconProps> = ({ size = 20, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="7 10 12 15 17 10" />
    <line x1="12" y1="15" x2="12" y2="3" />
  </svg>
);

export const OfficePlayOptimizeIcon: React.FC<OfficeIconProps> = ({ size = 18, className }) => (
  <svg {...baseProps(size, className)}>
    <polygon points="6 4 20 12 6 20 6 4" fill="currentColor" stroke="currentColor" strokeWidth="1.4" />
  </svg>
);

export const OfficeStatusSuccessIcon: React.FC<OfficeIconProps> = ({ size = 20, className }) => (
  <svg {...baseProps(size, className)}>
    <circle cx="12" cy="12" r="9" />
    <polyline points="8.5 12.5 11 15 15.5 9.5" />
  </svg>
);

export const OfficeStatusWarningIcon: React.FC<OfficeIconProps> = ({ size = 20, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
    <line x1="12" y1="9" x2="12" y2="13" />
    <line x1="12" y1="17" x2="12.01" y2="17" />
  </svg>
);

export const OfficeTableViewIcon: React.FC<OfficeIconProps> = ({ size = 17, className }) => (
  <svg {...baseProps(size, className)}>
    <rect x="3" y="4" width="18" height="16" rx="2" />
    <line x1="3" y1="10" x2="21" y2="10" />
    <line x1="9" y1="10" x2="9" y2="20" />
    <line x1="15" y1="10" x2="15" y2="20" />
  </svg>
);

export const OfficeDiagramViewIcon: React.FC<OfficeIconProps> = ({ size = 17, className }) => (
  <svg {...baseProps(size, className)}>
    <rect x="3" y="4" width="18" height="5" rx="1" />
    <line x1="11" y1="4" x2="11" y2="9" />
    <rect x="3" y="13" width="18" height="5" rx="1" />
    <line x1="15" y1="13" x2="15" y2="18" />
  </svg>
);

export const OfficeInfoIcon: React.FC<OfficeIconProps> = ({ size = 18, className }) => (
  <svg {...baseProps(size, className)}>
    <circle cx="12" cy="12" r="9" />
    <line x1="12" y1="16" x2="12" y2="12" />
    <line x1="12" y1="8" x2="12.01" y2="8" />
  </svg>
);

export const OfficeScrollUpIcon: React.FC<OfficeIconProps> = ({ size = 20, className }) => (
  <svg {...baseProps(size, className)}>
    <polyline points="18 15 12 9 6 15" />
  </svg>
);

export const OfficeScissorsVerticalIcon: React.FC<OfficeIconProps> = ({ size = 16, className }) => (
  <svg {...baseProps(size, className)}>
    <circle cx="8" cy="18" r="2.2" />
    <circle cx="16" cy="18" r="2.2" />
    <line x1="9.2" y1="16.2" x2="15" y2="5" />
    <line x1="14.8" y1="16.2" x2="9" y2="5" />
  </svg>
);

export const OfficePdfExportIcon: React.FC<OfficeIconProps> = ({ size = 24, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <polyline points="14 2 14 8 20 8" />
    <path d="M8 14h2.5a1.5 1.5 0 0 1 0 3H8v-3z" />
    <path d="M14 17v-3h2.5" />
  </svg>
);

export const OfficePngExportIcon: React.FC<OfficeIconProps> = ({ size = 24, className }) => (
  <svg {...baseProps(size, className)}>
    <rect x="3" y="3" width="18" height="18" rx="2" />
    <circle cx="8.5" cy="8.5" r="1.5" />
    <polyline points="21 15 16 10 5 21" />
  </svg>
);

export const OfficeExcelFileIcon: React.FC<OfficeIconProps> = ({ size = 24, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <polyline points="14 2 14 8 20 8" />
    <line x1="9" y1="13" x2="15" y2="19" />
    <line x1="15" y1="13" x2="9" y2="19" />
  </svg>
);
