import React from 'react';

export interface OfficeIconProps {
  size?: number;
  className?: string;
}

const svgProps = (size: number, className?: string) => ({
  viewBox: '0 0 24 24',
  width: size,
  height: size,
  fill: 'none',
  className,
  'aria-hidden': true as const,
  style: { display: 'block', flexShrink: 0 },
});

export const MenuDotsIcon: React.FC<OfficeIconProps> = ({ size = 20, className }) => (
  <svg {...svgProps(size, className)}>
    <circle cx="12" cy="5.5" r="2" fill="currentColor" />
    <circle cx="12" cy="12" r="2" fill="currentColor" />
    <circle cx="12" cy="18.5" r="2" fill="currentColor" />
  </svg>
);

export const ChevronDownIcon: React.FC<OfficeIconProps> = ({ size = 16, className }) => (
  <svg {...svgProps(size, className)}>
    <path
      d="M6.5 9.5L12 15l5.5-5.5"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const SunIcon: React.FC<OfficeIconProps> = ({ size = 18, className }) => (
  <svg {...svgProps(size, className)}>
    <circle cx="12" cy="12" r="4.6" fill="#F59E0B" />
    <circle cx="11.2" cy="11.2" r="2.2" fill="#FDE68A" opacity="0.7" />
    <path
      d="M12 2.5v2.2M12 19.3v2.2M5.28 5.28l1.56 1.56M17.16 17.16l1.56 1.56M2.5 12h2.2M19.3 12h2.2M5.28 18.72l1.56-1.56M17.16 6.84l1.56-1.56"
      stroke="#F59E0B"
      strokeWidth="2"
      strokeLinecap="round"
    />
  </svg>
);

export const MoonIcon: React.FC<OfficeIconProps> = ({ size = 18, className }) => (
  <svg {...svgProps(size, className)}>
    <path
      d="M20.4 14.2A8.6 8.6 0 0 1 9.8 3.6a8.6 8.6 0 1 0 10.6 10.6z"
      fill="#6366F1"
      stroke="#4338CA"
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
    <path d="M16.5 4.5l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6.6-1.4z" fill="#FBBF24" />
  </svg>
);

export const BuildingIcon: React.FC<OfficeIconProps> = ({ size = 16, className }) => (
  <svg {...svgProps(size, className)}>
    <rect x="4" y="3" width="16" height="18" rx="2" fill="#2B7CD3" />
    <rect x="4" y="3" width="16" height="4" rx="1.5" fill="#185ABD" />
    <rect x="7" y="8.5" width="2.5" height="2.2" rx="0.5" fill="#DBEAFE" />
    <rect x="10.75" y="8.5" width="2.5" height="2.2" rx="0.5" fill="#DBEAFE" />
    <rect x="14.5" y="8.5" width="2.5" height="2.2" rx="0.5" fill="#DBEAFE" />
    <rect x="7" y="12.2" width="2.5" height="2.2" rx="0.5" fill="#DBEAFE" />
    <rect x="10.75" y="12.2" width="2.5" height="2.2" rx="0.5" fill="#DBEAFE" />
    <rect x="14.5" y="12.2" width="2.5" height="2.2" rx="0.5" fill="#DBEAFE" />
    <rect x="9.5" y="16.2" width="5" height="4.8" rx="0.8" fill="#F8FAFC" />
  </svg>
);

export const SteelWeightIcon: React.FC<OfficeIconProps> = ({ size = 16, className }) => (
  <svg {...svgProps(size, className)}>
    <circle cx="12" cy="6.2" r="2.6" stroke="#2563EB" strokeWidth="1.9" fill="#DBEAFE" />
    <path
      d="M6.4 9.5h11.2l1.8 9.2a1.6 1.6 0 0 1-1.57 1.9H6.17A1.6 1.6 0 0 1 4.6 18.7l1.8-9.2z"
      fill="#2B7CD3"
    />
    <path
      d="M7.6 11.4h8.8l1.2 6.8H6.4l1.2-6.8z"
      fill="#185ABD"
      opacity="0.45"
    />
    <path d="M9.4 15.2h5.2" stroke="#EFF6FF" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

export const ClipboardPasteIcon: React.FC<OfficeIconProps> = ({ size = 18, className }) => (
  <svg {...svgProps(size, className)}>
    <rect x="4" y="4" width="13.5" height="17" rx="2.2" fill="#D97706" />
    <rect x="5.6" y="6" width="10.3" height="13.2" rx="1.2" fill="#FEF3C7" />
    <rect x="7.8" y="2.2" width="6" height="3.2" rx="1.1" fill="#92400E" />
    <rect x="10.5" y="9" width="9.5" height="12" rx="1.8" fill="#FFFFFF" stroke="#2563EB" strokeWidth="1.4" />
    <path d="M12.8 12.6h4.9M12.8 15.4h4.9M12.8 18.2h3.1" stroke="#2563EB" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

export const CheckIcon: React.FC<OfficeIconProps> = ({ size = 16, className }) => (
  <svg {...svgProps(size, className)}>
    <path
      d="M5 12.5l4.4 4.4L19 7.3"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const SearchIcon: React.FC<OfficeIconProps> = ({ size = 16, className }) => (
  <svg {...svgProps(size, className)}>
    <circle cx="10.5" cy="10.5" r="6.2" fill="#DBEAFE" stroke="#2563EB" strokeWidth="1.9" />
    <path d="M15.3 15.3L20.2 20.2" stroke="#1D4ED8" strokeWidth="2.3" strokeLinecap="round" />
  </svg>
);

export const PrinterIcon: React.FC<OfficeIconProps> = ({ size = 20, className }) => (
  <svg {...svgProps(size, className)}>
    <rect x="6" y="2.5" width="12" height="6.5" rx="1" fill="#E2E8F0" stroke="#64748B" strokeWidth="1.2" />
    <rect x="2.5" y="8" width="19" height="9.5" rx="2.2" fill="#3B82F6" />
    <rect x="2.5" y="8" width="19" height="4.2" rx="2" fill="#2563EB" />
    <circle cx="18" cy="11.2" r="1.1" fill="#A7F3D0" />
    <rect x="6.2" y="13.5" width="11.6" height="8" rx="1.2" fill="#FFFFFF" stroke="#1D4ED8" strokeWidth="1.2" />
    <path d="M8.5 16.5h7M8.5 19h5" stroke="#64748B" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);

export const OfficeSaveIcon: React.FC<OfficeIconProps> = ({ size = 20, className }) => (
  <svg {...svgProps(size, className)}>
    <path
      d="M4.5 3h11.8L21 7.7V19.5A1.5 1.5 0 0 1 19.5 21h-15A1.5 1.5 0 0 1 3 19.5v-15A1.5 1.5 0 0 1 4.5 3z"
      fill="#2563EB"
    />
    <path d="M6.5 3h9v5.4a.8.8 0 0 1-.8.8H7.3a.8.8 0 0 1-.8-.8V3z" fill="#E2E8F0" />
    <rect x="12.2" y="4.2" width="1.9" height="3.8" rx="0.5" fill="#1E40AF" />
    <rect x="6" y="12.5" width="12" height="8.5" rx="1.2" fill="#F8FAFC" />
    <path d="M8.5 15.5h7M8.5 18h5" stroke="#60A5FA" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);

export const OfficeSaveAsIcon: React.FC<OfficeIconProps> = ({ size = 20, className }) => (
  <svg {...svgProps(size, className)}>
    <path
      d="M4.3 3h10.8L19 6.9V18.8A1.2 1.2 0 0 1 17.8 20H4.3A1.3 1.3 0 0 1 3 18.7V4.3A1.3 1.3 0 0 1 4.3 3z"
      fill="#1D4ED8"
    />
    <rect x="6.2" y="3" width="7.8" height="5" rx="0.6" fill="#E2E8F0" />
    <rect x="11" y="4" width="1.6" height="3" rx="0.4" fill="#1E3A8A" />
    <rect x="5.8" y="12" width="10.2" height="8" rx="1" fill="#EFF6FF" />
    <path
      d="M19.9 11.4a1.7 1.7 0 0 1 2.4 2.4l-6.1 6.1-3.3.9.9-3.3 6.1-6.1z"
      fill="#F59E0B"
      stroke="#FFFFFF"
      strokeWidth="1"
      strokeLinejoin="round"
    />
  </svg>
);

export const OfficeOpenFolderIcon: React.FC<OfficeIconProps> = ({ size = 20, className }) => (
  <svg {...svgProps(size, className)}>
    <path
      d="M3 6.2A2.2 2.2 0 0 1 5.2 4h4.4l2 2.2h7.2A2.2 2.2 0 0 1 21 8.4v9.4a2.2 2.2 0 0 1-2.2 2.2H5.2A2.2 2.2 0 0 1 3 17.8V6.2z"
      fill="#D97706"
    />
    <path
      d="M2.6 10.2A1.8 1.8 0 0 1 4.4 8.5h15.2a1.8 1.8 0 0 1 1.8 2l-.8 7.6a2 2 0 0 1-2 1.9H5.4a2 2 0 0 1-2-1.9l-.8-7.9z"
      fill="#FBBF24"
    />
    <path d="M5 10.5h14" stroke="#FEF3C7" strokeWidth="1.3" strokeLinecap="round" opacity="0.85" />
  </svg>
);

export const OfficeExitIcon: React.FC<OfficeIconProps> = ({ size = 20, className }) => (
  <svg {...svgProps(size, className)}>
    <rect x="3" y="3" width="10.5" height="18" rx="2" fill="#FCA5A5" opacity="0.3" />
    <path
      d="M12 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h6"
      stroke="#FCA5A5"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M15.5 8l4.5 4-4.5 4M20 12H9.5"
      stroke="#EF4444"
      strokeWidth="2.3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const OfficeStockIcon: React.FC<OfficeIconProps> = ({ size = 20, className }) => (
  <svg {...svgProps(size, className)}>
    <polygon points="12,2.5 21,7.2 12,11.9 3,7.2" fill="#FCD34D" />
    <polygon points="3,7.2 12,11.9 12,21.5 3,16.8" fill="#F59E0B" />
    <polygon points="21,7.2 12,11.9 12,21.5 21,16.8" fill="#D97706" />
    <path d="M7.5 4.85L16.5 9.55" stroke="#92400E" strokeWidth="1.5" strokeLinecap="round" opacity="0.7" />
    <path d="M12 11.9v9.6" stroke="#FEF3C7" strokeWidth="0.9" opacity="0.65" />
  </svg>
);

export const OfficeDemandIcon: React.FC<OfficeIconProps> = ({ size = 20, className }) => (
  <svg {...svgProps(size, className)}>
    <rect x="4" y="4" width="16" height="17.5" rx="2.4" fill="#3B82F6" />
    <rect x="6" y="6.6" width="12" height="12.8" rx="1.2" fill="#FFFFFF" />
    <rect x="8.2" y="2.2" width="7.6" height="3.6" rx="1.3" fill="#93C5FD" stroke="#1D4ED8" strokeWidth="1" />
    <path d="M8.3 10.6l1.3 1.3 2.5-2.6" stroke="#10B981" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M13.5 10.6h2.7M8.3 14.3h7.9M8.3 17h5.6" stroke="#2563EB" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

export const OfficeSplitViewIcon: React.FC<OfficeIconProps> = ({ size = 20, className }) => (
  <svg {...svgProps(size, className)}>
    <rect x="2.5" y="4" width="19" height="16" rx="2.4" fill="#0EA5E9" />
    <rect x="4.3" y="6.5" width="6.8" height="11.5" rx="1.1" fill="#F8FAFC" />
    <rect x="12.9" y="6.5" width="6.8" height="11.5" rx="1.1" fill="#DBEAFE" />
    <path d="M5.9 9.5h3.6M5.9 12.2h3.6M14.5 9.5h3.6M14.5 12.2h2.4" stroke="#0284C7" strokeWidth="1.3" strokeLinecap="round" />
  </svg>
);

export const OfficeOptimizeIcon: React.FC<OfficeIconProps> = ({ size = 20, className }) => (
  <svg {...svgProps(size, className)}>
    <rect x="2.5" y="10.2" width="19" height="3.8" rx="1.2" fill="#34D399" opacity="0.28" />
    <path d="M19.5 4.8L8.4 15.9" stroke="#E2E8F0" strokeWidth="2.5" strokeLinecap="round" />
    <path d="M19.5 4.8L8.4 15.9" stroke="#10B981" strokeWidth="1.7" strokeLinecap="round" />
    <path d="M8.4 8.1L19.5 19.2" stroke="#CBD5E1" strokeWidth="2.1" strokeLinecap="round" />
    <circle cx="6.2" cy="6.6" r="2.7" fill="#10B981" stroke="#ECFDF5" strokeWidth="1.2" />
    <circle cx="6.2" cy="17.4" r="2.7" fill="#059669" stroke="#ECFDF5" strokeWidth="1.2" />
    <circle cx="12.2" cy="12" r="1.2" fill="#FBBF24" />
  </svg>
);

export const OfficeGuideIcon: React.FC<OfficeIconProps> = ({ size = 20, className }) => (
  <svg {...svgProps(size, className)}>
    <path
      d="M5.2 3h13.3A1.5 1.5 0 0 1 20 4.5v15a1.5 1.5 0 0 1-1.5 1.5H6.2A2.7 2.7 0 0 1 3.5 18.3V5.2A2.2 2.2 0 0 1 5.2 3z"
      fill="#2563EB"
    />
    <path d="M5.5 17.2H18.5v2.3H6.2a1.2 1.2 0 0 1 0-2.3z" fill="#EFF6FF" />
    <rect x="8" y="6.4" width="8.2" height="1.9" rx="0.9" fill="#DBEAFE" />
    <rect x="8" y="10" width="6.2" height="1.6" rx="0.8" fill="#93C5FD" />
    <rect x="5" y="3" width="2" height="14.2" fill="#1D4ED8" />
  </svg>
);

export const OfficeExcelImportIcon: React.FC<OfficeIconProps> = ({ size = 20, className }) => (
  <svg {...svgProps(size, className)}>
    <path d="M7 2.5h9l4 4V19a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4.5a2 2 0 0 1 2-2z" fill="#33C481" />
    <path d="M16 2.5v4h4l-4-4z" fill="#107C41" />
    <rect x="2" y="7.5" width="10.5" height="10.5" rx="2" fill="#107C41" />
    <path d="M5.2 10.3l4.1 4.9M9.3 10.3l-4.1 4.9" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M16 10.5v6m0 0l-2.3-2.3M16 16.5l2.3-2.3" stroke="#FFFFFF" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const OfficeExcelExportIcon: React.FC<OfficeIconProps> = ({ size = 20, className }) => (
  <svg {...svgProps(size, className)}>
    <path d="M7 2.5h9l4 4V19a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4.5a2 2 0 0 1 2-2z" fill="#21A366" />
    <path d="M16 2.5v4h4l-4-4z" fill="#107C41" />
    <rect x="2" y="7.5" width="10.5" height="10.5" rx="2" fill="#107C41" />
    <path d="M5.2 10.3l4.1 4.9M9.3 10.3l-4.1 4.9" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M16 16.5v-6m0 0l-2.3 2.3M16 10.5l2.3 2.3" stroke="#FFFFFF" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const OfficeFilterIcon: React.FC<OfficeIconProps> = ({ size = 18, className }) => (
  <svg {...svgProps(size, className)}>
    <path
      d="M3.2 4.5A1.3 1.3 0 0 1 4.5 3.2h15a1.3 1.3 0 0 1 1 2.1L14.8 12v6.4a1.2 1.2 0 0 1-.6 1l-3.2 1.8a1 1 0 0 1-1.5-.9V12L3.5 5.3a1.3 1.3 0 0 1-.3-.8z"
      fill="#2563EB"
    />
    <path d="M4.6 4.6h14.8l-2.2 2.6H6.8L4.6 4.6z" fill="#93C5FD" />
  </svg>
);

export const OfficeSortAZIcon: React.FC<OfficeIconProps> = ({ size = 20, className }) => (
  <svg {...svgProps(size, className)}>
    <rect x="2.8" y="4.5" width="10.5" height="2.6" rx="1.3" fill="#2563EB" />
    <rect x="2.8" y="10.4" width="7.8" height="2.6" rx="1.3" fill="#3B82F6" />
    <rect x="2.8" y="16.3" width="5" height="2.6" rx="1.3" fill="#60A5FA" />
    <path
      d="M17.2 5v13.2m0 0l-3.1-3.1m3.1 3.1l3.1-3.1"
      stroke="#0EA5E9"
      strokeWidth="2.3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const OfficeSortDirectionIcon: React.FC<OfficeIconProps & { isAsc?: boolean }> = ({
  size = 20,
  isAsc = true,
  className,
}) => (
  <svg {...svgProps(size, className)}>
    {isAsc ? (
      <>
        <rect x="3" y="16.2" width="5.2" height="2.5" rx="1.2" fill="#60A5FA" />
        <rect x="3" y="10.7" width="8.5" height="2.5" rx="1.2" fill="#3B82F6" />
        <rect x="3" y="5.2" width="11.2" height="2.5" rx="1.2" fill="#1D4ED8" />
        <path
          d="M18.2 18.5V5.8m0 0L15.4 8.6M18.2 5.8L21 8.6"
          stroke="#10B981"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </>
    ) : (
      <>
        <rect x="3" y="5.2" width="11.2" height="2.5" rx="1.2" fill="#1D4ED8" />
        <rect x="3" y="10.7" width="8.5" height="2.5" rx="1.2" fill="#3B82F6" />
        <rect x="3" y="16.2" width="5.2" height="2.5" rx="1.2" fill="#60A5FA" />
        <path
          d="M18.2 5.5v12.7m0 0l-2.8-2.8m2.8 2.8l2.8-2.8"
          stroke="#F59E0B"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </>
    )}
  </svg>
);

export const OfficeTrashIcon: React.FC<OfficeIconProps> = ({ size = 18, className }) => (
  <svg {...svgProps(size, className)}>
    <rect x="8.5" y="2.8" width="7" height="2.4" rx="1.1" fill="#B91C1C" />
    <rect x="3.5" y="4.8" width="17" height="2.5" rx="1.2" fill="#DC2626" />
    <path
      d="M5.5 7.3h13l-1 12.2a2 2 0 0 1-2 1.8h-7a2 2 0 0 1-2-1.8l-1-12.2z"
      fill="#EF4444"
    />
    <path d="M9.6 10.6v6.8M14.4 10.6v6.8" stroke="#FEE2E2" strokeWidth="1.7" strokeLinecap="round" />
  </svg>
);

export const OfficeRulerIcon: React.FC<OfficeIconProps> = ({ size = 20, className }) => (
  <svg {...svgProps(size, className)}>
    <rect x="2" y="8.2" width="20" height="7.6" rx="1.8" fill="#2563EB" />
    <rect x="2" y="13.2" width="20" height="2.6" rx="1" fill="#1D4ED8" />
    <path
      d="M5.5 8.2v2.8M8.2 8.2v1.8M10.9 8.2v2.8M13.6 8.2v1.8M16.3 8.2v2.8M19 8.2v1.8"
      stroke="#FFFFFF"
      strokeWidth="1.35"
      strokeLinecap="round"
    />
    <circle cx="19.4" cy="13.2" r="0.8" fill="#BFDBFE" />
  </svg>
);

export const OfficeWeightIcon: React.FC<OfficeIconProps> = ({ size = 20, className }) => (
  <svg {...svgProps(size, className)}>
    <path
      d="M9 7.2a3 3 0 1 1 6 0"
      stroke="#D97706"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
    <path
      d="M5.4 8.5h13.2a1.6 1.6 0 0 1 1.6 1.3l1.2 8.2a2.2 2.2 0 0 1-2.2 2.5H4.8a2.2 2.2 0 0 1-2.2-2.5l1.2-8.2a1.6 1.6 0 0 1 1.6-1.3z"
      fill="#F59E0B"
    />
    <path d="M6.4 10.5h11.2" stroke="#FEF3C7" strokeWidth="1.4" strokeLinecap="round" opacity="0.8" />
    <text
      x="12"
      y="17.2"
      textAnchor="middle"
      fill="#78350F"
      fontSize="6.4"
      fontWeight="800"
      fontFamily="system-ui, sans-serif"
    >
      kg
    </text>
  </svg>
);

export const OfficeAddCircleIcon: React.FC<OfficeIconProps> = ({ size = 18, className }) => (
  <svg {...svgProps(size, className)}>
    <circle cx="12" cy="12" r="9.5" fill="#10B981" />
    <path d="M12 7.8v8.4M7.8 12h8.4" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

export const OfficeRemoveCircleIcon: React.FC<OfficeIconProps> = ({ size = 18, className }) => (
  <svg {...svgProps(size, className)}>
    <circle cx="12" cy="12" r="9.5" fill="#EF4444" />
    <path d="M7.8 12h8.4" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

export const OfficeUndoIcon: React.FC<OfficeIconProps> = ({ size = 19, className }) => (
  <svg {...svgProps(size, className)}>
    <path
      d="M4 8.5h8.2a5.8 5.8 0 1 1 0 11.6H8.8"
      stroke="#38BDF8"
      strokeWidth="2.3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M7.8 4.6L3.6 8.5l4.2 3.9"
      stroke="#60A5FA"
      strokeWidth="2.3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const OfficeExportPrintIcon: React.FC<OfficeIconProps> = ({ size = 20, className }) => (
  <svg {...svgProps(size, className)}>
    <rect x="3.5" y="13.5" width="17" height="7" rx="2" fill="#2563EB" />
    <path d="M12 3.5v10m0 0l-3.8-3.8M12 13.5l3.8-3.8" stroke="#0EA5E9" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
    <rect x="7.5" y="16.2" width="9" height="1.6" rx="0.8" fill="#DBEAFE" />
  </svg>
);

export const OfficePlayOptimizeIcon: React.FC<OfficeIconProps> = ({ size = 18, className }) => (
  <svg {...svgProps(size, className)}>
    <polygon
      points="6.2,4.2 19.8,12 6.2,19.8"
      fill="currentColor"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
  </svg>
);

export const OfficeStatusSuccessIcon: React.FC<OfficeIconProps> = ({ size = 20, className }) => (
  <svg {...svgProps(size, className)}>
    <circle cx="12" cy="12" r="9.5" fill="#10B981" />
    <path
      d="M7.8 12.4l2.8 2.8 5.6-6.2"
      stroke="#FFFFFF"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const OfficeStatusWarningIcon: React.FC<OfficeIconProps> = ({ size = 20, className }) => (
  <svg {...svgProps(size, className)}>
    <path
      d="M10.4 3.7L2.1 18.2A1.8 1.8 0 0 0 3.7 21h16.6a1.8 1.8 0 0 0 1.6-2.8L13.6 3.7a1.8 1.8 0 0 0-3.2 0z"
      fill="#F59E0B"
    />
    <path d="M12 9v4.6" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
    <circle cx="12" cy="16.9" r="1.2" fill="#FFFFFF" />
  </svg>
);

export const OfficeTableViewIcon: React.FC<OfficeIconProps> = ({ size = 17, className }) => (
  <svg {...svgProps(size, className)}>
    <rect x="2.5" y="4" width="19" height="16" rx="2.2" fill="#EFF6FF" stroke="#2563EB" strokeWidth="1.4" />
    <rect x="2.5" y="4" width="19" height="4.8" rx="1.8" fill="#2563EB" />
    <path d="M9 8.8V20M15 8.8V20M2.5 14.3h19" stroke="#60A5FA" strokeWidth="1.3" />
  </svg>
);

export const OfficeDiagramViewIcon: React.FC<OfficeIconProps> = ({ size = 17, className }) => (
  <svg {...svgProps(size, className)}>
    <rect x="2.5" y="4.2" width="11" height="5.5" rx="1.2" fill="#16A34A" />
    <rect x="14.5" y="4.2" width="7" height="5.5" rx="1.2" fill="#2563EB" />
    <rect x="2.5" y="13.2" width="13.5" height="5.5" rx="1.2" fill="#16A34A" />
    <rect x="17" y="13.2" width="4.5" height="5.5" rx="1.2" fill="#DC2626" />
  </svg>
);

export const OfficeInfoIcon: React.FC<OfficeIconProps> = ({ size = 18, className }) => (
  <svg {...svgProps(size, className)}>
    <circle cx="12" cy="12" r="9.5" fill="#2563EB" />
    <circle cx="12" cy="7.8" r="1.25" fill="#FFFFFF" />
    <path d="M12 11v5.2" stroke="#FFFFFF" strokeWidth="2.1" strokeLinecap="round" />
  </svg>
);

export const OfficeScrollUpIcon: React.FC<OfficeIconProps> = ({ size = 20, className }) => (
  <svg {...svgProps(size, className)}>
    <path
      d="M6 14.5L12 8.5l6 6"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const OfficeScissorsVerticalIcon: React.FC<OfficeIconProps> = ({ size = 16, className }) => (
  <svg {...svgProps(size, className)}>
    <path d="M9.2 15.8L15 4.8" stroke="#475569" strokeWidth="1.9" strokeLinecap="round" />
    <path d="M14.8 15.8L9 4.8" stroke="#64748B" strokeWidth="1.9" strokeLinecap="round" />
    <circle cx="8" cy="17.8" r="2.4" fill="#EF4444" />
    <circle cx="16" cy="17.8" r="2.4" fill="#DC2626" />
  </svg>
);

export const OfficePdfExportIcon: React.FC<OfficeIconProps> = ({ size = 24, className }) => (
  <svg {...svgProps(size, className)}>
    <path d="M5.5 2.5h9.5l4.5 4.5v13a1.8 1.8 0 0 1-1.8 1.8H5.5a1.8 1.8 0 0 1-1.8-1.8V4.3a1.8 1.8 0 0 1 1.8-1.8z" fill="#FEE2E2" stroke="#DC2626" strokeWidth="1.3" />
    <path d="M15 2.5V7h4.5L15 2.5z" fill="#FCA5A5" />
    <rect x="2.2" y="11.5" width="14.2" height="6.8" rx="1.6" fill="#DC2626" />
    <text
      x="9.3"
      y="16.7"
      textAnchor="middle"
      fill="#FFFFFF"
      fontSize="5.4"
      fontWeight="800"
      fontFamily="system-ui, sans-serif"
    >
      PDF
    </text>
  </svg>
);

export const OfficePngExportIcon: React.FC<OfficeIconProps> = ({ size = 24, className }) => (
  <svg {...svgProps(size, className)}>
    <rect x="3" y="3.5" width="18" height="17" rx="2.6" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.4" />
    <circle cx="8.6" cy="8.8" r="2" fill="#F59E0B" />
    <path d="M4.2 18.8l5.2-5.4 3.4 3.4 2.7-2.7 4.3 4.7H4.2z" fill="#0EA5E9" />
    <path d="M12.2 18.8l3.3-3.6 4.3 3.6h-7.6z" fill="#0369A1" />
  </svg>
);

export const OfficeExcelFileIcon: React.FC<OfficeIconProps> = ({ size = 24, className }) => (
  <svg {...svgProps(size, className)}>
    <path d="M7.5 2.5h9l4 4v13a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2v-15a2 2 0 0 1 2-2z" fill="#21A366" />
    <path d="M16.5 2.5v4h4l-4-4z" fill="#107C41" />
    <path d="M12 10h6M12 13.5h6M12 17h4.5" stroke="#A7F3D0" strokeWidth="1.5" strokeLinecap="round" />
    <rect x="2.2" y="7.5" width="10.8" height="10.8" rx="2" fill="#107C41" />
    <path d="M5.5 10.4l4.2 5M9.7 10.4l-4.2 5" stroke="#FFFFFF" strokeWidth="1.9" strokeLinecap="round" />
  </svg>
);
