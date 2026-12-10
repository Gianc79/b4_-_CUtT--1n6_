import React, { useId } from 'react';

export interface OfficeIconProps {
  size?: number;
  className?: string;
}

const useSvgUid = (prefix: string): string => {
  const raw = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  return `${prefix}_${raw}`;
};

/**
 * 1) Salva — Floppy disk blu Fluent Design (Office 365)
 */
export const OfficeSaveIcon: React.FC<OfficeIconProps> = ({ size = 26, className }) => {
  const uid = useSvgUid('save');
  return (
    <svg
      viewBox="0 0 28 28"
      width={size}
      height={size}
      fill="none"
      className={className}
      aria-hidden="true"
      style={{ display: 'block', flexShrink: 0 }}
    >
      <defs>
        <linearGradient id={`${uid}_body`} x1="3" y1="2" x2="25" y2="26" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="45%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#1D4ED8" />
        </linearGradient>
        <linearGradient id={`${uid}_metal`} x1="8" y1="3" x2="20" y2="11" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F8FAFC" />
          <stop offset="60%" stopColor="#CBD5E1" />
          <stop offset="100%" stopColor="#94A3B8" />
        </linearGradient>
        <linearGradient id={`${uid}_label`} x1="7" y1="14" x2="21" y2="25" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#E0F2FE" />
        </linearGradient>
      </defs>
      {/* Ombra morbida inferiore */}
      <rect x="4" y="4.5" width="20" height="21.5" rx="3.5" fill="#0F172A" opacity="0.14" />
      {/* Corpo floppy con angolo smussato */}
      <path
        d="M5.5 3h13.8a2 2 0 0 1 1.42.59l3.69 3.69A2 2 0 0 1 25 8.7V22.5A2.5 2.5 0 0 1 22.5 25h-17A2.5 2.5 0 0 1 3 22.5v-17A2.5 2.5 0 0 1 5.5 3z"
        fill={`url(#${uid}_body)`}
        stroke="#1E40AF"
        strokeWidth="1"
      />
      {/* Riflesso interno superiore Fluent */}
      <path
        d="M5.5 4h13.5l4.8 4.8"
        stroke="#FFFFFF"
        strokeOpacity="0.4"
        strokeWidth="1.1"
        strokeLinecap="round"
      />
      {/* Slitta metallica superiore */}
      <path
        d="M8 3h11v7.2a1.6 1.6 0 0 1-1.6 1.6H9.6A1.6 1.6 0 0 1 8 10.2V3z"
        fill={`url(#${uid}_metal)`}
        stroke="#64748B"
        strokeWidth="0.7"
      />
      <rect x="14.6" y="4.6" width="2.6" height="5.4" rx="0.8" fill="#1E3A8A" />
      {/* Etichetta bianca frontale */}
      <rect
        x="6.5"
        y="14.2"
        width="15"
        height="10.2"
        rx="1.8"
        fill={`url(#${uid}_label)`}
        stroke="#1E40AF"
        strokeOpacity="0.25"
        strokeWidth="0.8"
      />
      <rect x="6.5" y="14.2" width="15" height="2.4" rx="1" fill="#38BDF8" />
      <rect x="8.8" y="18.4" width="10.4" height="1.6" rx="0.8" fill="#2563EB" opacity="0.85" />
      <rect x="8.8" y="21.2" width="7.2" height="1.5" rx="0.75" fill="#94A3B8" />
    </svg>
  );
};

/**
 * 2) Salva con nome — Floppy disk blu + matita oro/corallo Fluent Design
 */
export const OfficeSaveAsIcon: React.FC<OfficeIconProps> = ({ size = 26, className }) => {
  const uid = useSvgUid('saveas');
  return (
    <svg
      viewBox="0 0 28 28"
      width={size}
      height={size}
      fill="none"
      className={className}
      aria-hidden="true"
      style={{ display: 'block', flexShrink: 0 }}
    >
      <defs>
        <linearGradient id={`${uid}_body`} x1="2" y1="2" x2="22" y2="24" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="50%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#1D4ED8" />
        </linearGradient>
        <linearGradient id={`${uid}_metal`} x1="7" y1="2.5" x2="18" y2="10" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#94A3B8" />
        </linearGradient>
        <linearGradient id={`${uid}_pencil`} x1="14" y1="14" x2="25" y2="25" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="55%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
        <linearGradient id={`${uid}_eraser`} x1="21" y1="10" x2="26" y2="15" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FB7185" />
          <stop offset="100%" stopColor="#E11D48" />
        </linearGradient>
      </defs>
      {/* Floppy di base */}
      <path
        d="M4.8 2.5h12.6a1.8 1.8 0 0 1 1.28.53l3.3 3.3a1.8 1.8 0 0 1 .52 1.27V21a2.3 2.3 0 0 1-2.3 2.3H4.8A2.3 2.3 0 0 1 2.5 21V4.8a2.3 2.3 0 0 1 2.3-2.3z"
        fill={`url(#${uid}_body)`}
        stroke="#1E40AF"
        strokeWidth="0.95"
      />
      <path d="M4.8 3.5h12.2l4.2 4.2" stroke="#FFFFFF" strokeOpacity="0.38" strokeWidth="1" strokeLinecap="round" />
      <path
        d="M7.2 2.5h9.8v6.5a1.4 1.4 0 0 1-1.4 1.4H8.6a1.4 1.4 0 0 1-1.4-1.4V2.5z"
        fill={`url(#${uid}_metal)`}
        stroke="#64748B"
        strokeWidth="0.65"
      />
      <rect x="13" y="4" width="2.3" height="4.8" rx="0.7" fill="#1E3A8A" />
      <rect x="5.8" y="13.2" width="13.4" height="9.4" rx="1.6" fill="#FFFFFF" />
      <rect x="5.8" y="13.2" width="13.4" height="2.2" rx="0.9" fill="#38BDF8" />
      <rect x="7.8" y="17.2" width="7" height="1.5" rx="0.75" fill="#2563EB" opacity="0.8" />

      {/* Ombra della matita sul floppy */}
      <path d="M13.6 25.5l1.8-5.2 7.8-7.8 3.6 3.6-7.8 7.8-5.4 1.6z" fill="#0F172A" opacity="0.22" />
      {/* Matita Fluent in primo piano */}
      <g transform="translate(0.4, 0.2)">
        <path
          d="M21.4 11.2a1.6 1.6 0 0 1 2.26 0l1.94 1.94a1.6 1.6 0 0 1 0 2.26l-1.5 1.5-4.2-4.2 1.5-1.5z"
          fill={`url(#${uid}_eraser)`}
          stroke="#9F1239"
          strokeWidth="0.7"
        />
        <path d="M19.9 12.7l4.2 4.2-1.3 1.3-4.2-4.2 1.3-1.3z" fill="#E2E8F0" stroke="#64748B" strokeWidth="0.5" />
        <path
          d="M18.6 14l4.2 4.2-6.1 6.1-4.2-4.2L18.6 14z"
          fill={`url(#${uid}_pencil)`}
          stroke="#B45309"
          strokeWidth="0.7"
          strokeLinejoin="round"
        />
        <path d="M18.9 15.2l-4.8 4.8" stroke="#FEF08A" strokeWidth="1" strokeLinecap="round" opacity="0.75" />
        <path d="M12.5 20.1l4.2 4.2-5 1.4a0.5 0.5 0 0 1-.62-.62l1.42-4.98z" fill="#FDE68A" stroke="#B45309" strokeWidth="0.65" />
        <path d="M11.6 23.4l1.8 1.8-2.3.65.5-2.45z" fill="#1E293B" />
      </g>
    </svg>
  );
};

/**
 * 3) Apri — Cartella aperta oro caldo stile Windows 11 / Office 365
 */
export const OfficeOpenFolderIcon: React.FC<OfficeIconProps> = ({ size = 26, className }) => {
  const uid = useSvgUid('folder');
  return (
    <svg
      viewBox="0 0 28 28"
      width={size}
      height={size}
      fill="none"
      className={className}
      aria-hidden="true"
      style={{ display: 'block', flexShrink: 0 }}
    >
      <defs>
        <linearGradient id={`${uid}_back`} x1="2" y1="4" x2="25" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
        <linearGradient id={`${uid}_front`} x1="3" y1="10" x2="24" y2="25" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="48%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#EA580C" />
        </linearGradient>
        <linearGradient id={`${uid}_doc`} x1="7" y1="6" x2="21" y2="16" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#E0F2FE" />
        </linearGradient>
      </defs>
      {/* Corpo posteriore cartella */}
      <path
        d="M2.5 6.8A2.3 2.3 0 0 1 4.8 4.5h5.2a2.2 2.2 0 0 1 1.65.75l1.3 1.45a1.5 1.5 0 0 0 1.12.5h9.13A2.3 2.3 0 0 1 25.5 9.5v11.7a2.3 2.3 0 0 1-2.3 2.3H4.8a2.3 2.3 0 0 1-2.3-2.3V6.8z"
        fill={`url(#${uid}_back)`}
        stroke="#92400E"
        strokeWidth="0.9"
      />
      {/* Documento interno bianco che emerge */}
      <rect x="6.2" y="6.8" width="15.6" height="10.2" rx="1.6" fill={`url(#${uid}_doc)`} stroke="#CBD5E1" strokeWidth="0.7" />
      <rect x="8.4" y="9.2" width="8.5" height="1.4" rx="0.7" fill="#38BDF8" />
      <rect x="8.4" y="11.6" width="11" height="1.3" rx="0.65" fill="#94A3B8" opacity="0.75" />
      {/* Ombra lembo frontale */}
      <path d="M3.5 12.2h21.8l-1.9 11.4a2 2 0 0 1-1.97 1.66H4.8A2.2 2.2 0 0 1 2.6 23l.9-10.8z" fill="#78350F" opacity="0.22" />
      {/* Lembo frontale inclinato caldo oro */}
      <path
        d="M4.6 11.2h19.6a1.8 1.8 0 0 1 1.76 2.18l-2 9.4A2.3 2.3 0 0 1 21.7 24.5H4.5a2 2 0 0 1-1.96-2.4l1.9-9.4A1.8 1.8 0 0 1 4.6 11.2z"
        fill={`url(#${uid}_front)`}
        stroke="#B45309"
        strokeWidth="0.95"
        strokeLinejoin="round"
      />
      {/* Riflesso luminoso sul bordo superiore del lembo */}
      <path d="M5.6 12.4h17.8" stroke="#FEF9C3" strokeWidth="1.2" strokeLinecap="round" opacity="0.85" />
    </svg>
  );
};

/**
 * 4) Esci dall'app — Porta e freccia di uscita rosso corallo pieno Fluent Design
 */
export const OfficeExitIcon: React.FC<OfficeIconProps> = ({ size = 26, className }) => {
  const uid = useSvgUid('exit');
  return (
    <svg
      viewBox="0 0 28 28"
      width={size}
      height={size}
      fill="none"
      className={className}
      aria-hidden="true"
      style={{ display: 'block', flexShrink: 0 }}
    >
      <defs>
        <linearGradient id={`${uid}_door`} x1="3" y1="3" x2="17" y2="25" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#64748B" />
          <stop offset="50%" stopColor="#334155" />
          <stop offset="100%" stopColor="#1E293B" />
        </linearGradient>
        <linearGradient id={`${uid}_panel`} x1="5" y1="5" x2="14" y2="23" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F1F5F9" />
          <stop offset="100%" stopColor="#CBD5E1" />
        </linearGradient>
        <linearGradient id={`${uid}_arrow`} x1="11" y1="8" x2="26" y2="21" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FB7185" />
          <stop offset="50%" stopColor="#EF4444" />
          <stop offset="100%" stopColor="#B91C1C" />
        </linearGradient>
      </defs>
      {/* Telaio porta solido */}
      <rect x="3" y="3" width="14.5" height="22" rx="3.2" fill={`url(#${uid}_door)`} stroke="#0F172A" strokeWidth="0.9" />
      {/* Pannello interno porta */}
      <rect x="5.4" y="5.4" width="9.7" height="17.2" rx="1.8" fill={`url(#${uid}_panel)`} />
      <path d="M6.4 6.5h7.7" stroke="#FFFFFF" strokeWidth="1" strokeLinecap="round" opacity="0.8" />
      {/* Ombra freccia */}
      <path
        d="M12.2 12.2h6.8V9.4a1 1 0 0 1 1.7-.7l5.2 5.1a1.2 1.2 0 0 1 0 1.7l-5.2 5.1a1 1 0 0 1-1.7-.7v-2.8h-6.8a1.4 1.4 0 0 1-1.4-1.4v-2.1a1.4 1.4 0 0 1 1.4-1.4z"
        fill="#0F172A"
        opacity="0.18"
        transform="translate(0, 1)"
      />
      {/* Freccia uscita rosso corallo piena con bordo bianco di stacco */}
      <path
        d="M11.8 11.6h6.9V8.8a1.1 1.1 0 0 1 1.88-.78l5.3 5.2a1.1 1.1 0 0 1 0 1.56l-5.3 5.2a1.1 1.1 0 0 1-1.88-.78v-2.8h-6.9a1.5 1.5 0 0 1-1.5-1.5v-1.8a1.5 1.5 0 0 1 1.5-1.5z"
        fill={`url(#${uid}_arrow)`}
        stroke="#FFFFFF"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
      {/* Highlight interno freccia */}
      <path d="M12.4 13.1h6.8" stroke="#FECDD3" strokeWidth="1" strokeLinecap="round" opacity="0.8" />
    </svg>
  );
};

/**
 * 5) Giacenza — Foglio inventario/magazzino blu-azzurro stratificato Fluent Design
 */
export const OfficeStockIcon: React.FC<OfficeIconProps> = ({ size = 24, className }) => {
  const uid = useSvgUid('stock');
  return (
    <svg
      viewBox="0 0 28 28"
      width={size}
      height={size}
      fill="none"
      className={className}
      aria-hidden="true"
      style={{ display: 'block', flexShrink: 0 }}
    >
      <defs>
        <linearGradient id={`${uid}_card`} x1="3" y1="4" x2="25" y2="25" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#DBEAFE" />
        </linearGradient>
        <linearGradient id={`${uid}_head`} x1="3" y1="3" x2="25" y2="10" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#0284C7" />
        </linearGradient>
        <linearGradient id={`${uid}_col`} x1="5" y1="11" x2="12" y2="23" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0EA5E9" />
          <stop offset="100%" stopColor="#0369A1" />
        </linearGradient>
      </defs>
      {/* Foglio base stratificato */}
      <rect x="2.5" y="3.5" width="23" height="21" rx="3.4" fill={`url(#${uid}_card)`} stroke="#0369A1" strokeWidth="1.1" />
      {/* Intestazione blu lucida */}
      <path
        d="M2.5 6.9A3.4 3.4 0 0 1 5.9 3.5h16.2a3.4 3.4 0 0 1 3.4 3.4V10H2.5V6.9z"
        fill={`url(#${uid}_head)`}
      />
      <path d="M5.5 5.2h17" stroke="#E0F2FE" strokeWidth="1" strokeLinecap="round" opacity="0.65" />
      {/* Celle e colonne dati vivaci */}
      <rect x="5" y="12" width="6.2" height="4.2" rx="1.1" fill={`url(#${uid}_col)`} />
      <rect x="5" y="17.8" width="6.2" height="4.2" rx="1.1" fill="#38BDF8" />
      <rect x="13" y="12" width="10" height="4.2" rx="1.1" fill="#93C5FD" />
      <rect x="13" y="17.8" width="10" height="4.2" rx="1.1" fill="#60A5FA" />
      {/* Dettagli bianchi interni */}
      <rect x="6.5" y="13.5" width="3.2" height="1.2" rx="0.6" fill="#FFFFFF" opacity="0.9" />
      <rect x="14.6" y="13.5" width="6.6" height="1.2" rx="0.6" fill="#1E3A8A" opacity="0.65" />
      <rect x="14.6" y="19.3" width="5.2" height="1.2" rx="0.6" fill="#FFFFFF" opacity="0.85" />
    </svg>
  );
};

/**
 * 6) Richiesta — Lista/distinta verde smeraldo con spunte Fluent Design
 */
export const OfficeDemandIcon: React.FC<OfficeIconProps> = ({ size = 24, className }) => {
  const uid = useSvgUid('demand');
  return (
    <svg
      viewBox="0 0 28 28"
      width={size}
      height={size}
      fill="none"
      className={className}
      aria-hidden="true"
      style={{ display: 'block', flexShrink: 0 }}
    >
      <defs>
        <linearGradient id={`${uid}_board`} x1="4" y1="3" x2="24" y2="26" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#34D399" />
          <stop offset="50%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#047857" />
        </linearGradient>
        <linearGradient id={`${uid}_clip`} x1="9" y1="2" x2="19" y2="7" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
        <linearGradient id={`${uid}_sheet`} x1="6" y1="7" x2="22" y2="24" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#ECFDF5" />
        </linearGradient>
      </defs>
      {/* Cartelletta verde smeraldo */}
      <rect x="4" y="4" width="20" height="22" rx="3.4" fill={`url(#${uid}_board)`} stroke="#065F46" strokeWidth="1" />
      {/* Foglio bianco interno */}
      <rect x="6.5" y="7.5" width="15" height="16" rx="2" fill={`url(#${uid}_sheet)`} />
      {/* Clip superiore oro */}
      <rect x="9.5" y="2" width="9" height="4.6" rx="2" fill={`url(#${uid}_clip)`} stroke="#B45309" strokeWidth="0.85" />
      <circle cx="14" cy="4.2" r="0.9" fill="#FFFFFF" />
      {/* Righe checklist con spunte smeraldo */}
      <circle cx="9.8" cy="11.6" r="1.9" fill="#10B981" />
      <path d="M8.9 11.6l.65.65 1.3-1.35" stroke="#FFFFFF" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="13" y="10.7" width="6.6" height="1.8" rx="0.9" fill="#047857" opacity="0.85" />

      <circle cx="9.8" cy="16.2" r="1.9" fill="#10B981" />
      <path d="M8.9 16.2l.65.65 1.3-1.35" stroke="#FFFFFF" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="13" y="15.3" width="6.6" height="1.8" rx="0.9" fill="#10B981" opacity="0.7" />

      <circle cx="9.8" cy="20.6" r="1.9" fill="#34D399" />
      <rect x="13" y="19.7" width="5" height="1.8" rx="0.9" fill="#6EE7B7" />
    </svg>
  );
};

/**
 * 7) Vista Affiancata — Doppio pannello blu + smeraldo Fluent Design
 */
export const OfficeSplitViewIcon: React.FC<OfficeIconProps> = ({ size = 20, className }) => {
  const uid = useSvgUid('split');
  return (
    <svg
      viewBox="0 0 28 28"
      width={size}
      height={size}
      fill="none"
      className={className}
      aria-hidden="true"
      style={{ display: 'block', flexShrink: 0 }}
    >
      <defs>
        <linearGradient id={`${uid}_left`} x1="2.5" y1="4" x2="13" y2="24" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#0284C7" />
        </linearGradient>
        <linearGradient id={`${uid}_right`} x1="15" y1="4" x2="25.5" y2="24" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#34D399" />
          <stop offset="100%" stopColor="#059669" />
        </linearGradient>
      </defs>
      <rect x="2.5" y="4" width="10.8" height="20" rx="2.6" fill={`url(#${uid}_left)`} stroke="#0369A1" strokeWidth="0.9" />
      <rect x="4.5" y="7" width="6.8" height="2" rx="1" fill="#FFFFFF" opacity="0.9" />
      <rect x="4.5" y="11" width="6.8" height="2" rx="1" fill="#BAE6FD" />
      <rect x="4.5" y="15" width="5" height="2" rx="1" fill="#BAE6FD" />

      <rect x="14.7" y="4" width="10.8" height="20" rx="2.6" fill={`url(#${uid}_right)`} stroke="#047857" strokeWidth="0.9" />
      <rect x="16.7" y="7" width="6.8" height="2" rx="1" fill="#FFFFFF" opacity="0.9" />
      <rect x="16.7" y="11" width="6.8" height="2" rx="1" fill="#A7F3D0" />
      <rect x="16.7" y="15" width="5" height="2" rx="1" fill="#A7F3D0" />
    </svg>
  );
};

/**
 * 8) Ottimizza — Forbici di precisione + barra segmentata Fluent Design
 */
export const OfficeOptimizeIcon: React.FC<OfficeIconProps> = ({ size = 24, className }) => {
  const uid = useSvgUid('opt');
  return (
    <svg
      viewBox="0 0 28 28"
      width={size}
      height={size}
      fill="none"
      className={className}
      aria-hidden="true"
      style={{ display: 'block', flexShrink: 0 }}
    >
      <defs>
        <linearGradient id={`${uid}_badge`} x1="2" y1="2" x2="26" y2="26" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#60A5FA" />
          <stop offset="55%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#1E40AF" />
        </linearGradient>
        <linearGradient id={`${uid}_blade`} x1="10" y1="6" x2="24" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#CBD5E1" />
        </linearGradient>
        <linearGradient id={`${uid}_handle`} x1="4" y1="5" x2="13" y2="23" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>
      {/* Scudo arrotondato blu intenso Fluent */}
      <rect x="2" y="2" width="24" height="24" rx="6" fill={`url(#${uid}_badge)`} stroke="#1E3A8A" strokeWidth="0.9" />
      <path d="M6.5 3.4h15" stroke="#FFFFFF" strokeOpacity="0.38" strokeWidth="1.2" strokeLinecap="round" />
      {/* Mini barra di taglio verde/corallo in basso */}
      <rect x="5" y="20.4" width="11.5" height="2.8" rx="1" fill="#34D399" />
      <rect x="17.5" y="20.4" width="5.5" height="2.8" rx="1" fill="#FB7185" />
      {/* Lame forbici metalliche */}
      <path
        d="M11.6 12.2L22.2 6.8a0.9 0.9 0 0 1 1.24 1.12l-9.2 6.4-2.64-2.12z"
        fill={`url(#${uid}_blade)`}
      />
      <path
        d="M11.6 14.4l10.6 4.8a0.9 0.9 0 0 0 1.24-1.12l-9.2-5.8-2.64 2.12z"
        fill={`url(#${uid}_blade)`}
      />
      {/* Anelli impugnatura oro caldo */}
      <circle cx="8.6" cy="9.2" r="3" fill={`url(#${uid}_handle)`} stroke="#92400E" strokeWidth="0.8" />
      <circle cx="8.6" cy="9.2" r="1.25" fill="#1E40AF" />
      <circle cx="8.6" cy="16.4" r="3" fill={`url(#${uid}_handle)`} stroke="#92400E" strokeWidth="0.8" />
      <circle cx="8.6" cy="16.4" r="1.25" fill="#1E40AF" />
      {/* Perno centrale */}
      <circle cx="14.2" cy="13.2" r="1.1" fill="#FDE047" />
    </svg>
  );
};

/**
 * 9) Guida / Info — Sfera blu-azzurra luminosa stile Office 365
 */
export const OfficeGuideIcon: React.FC<OfficeIconProps> = ({ size = 24, className }) => {
  const uid = useSvgUid('guide');
  return (
    <svg
      viewBox="0 0 28 28"
      width={size}
      height={size}
      fill="none"
      className={className}
      aria-hidden="true"
      style={{ display: 'block', flexShrink: 0 }}
    >
      <defs>
        <linearGradient id={`${uid}_sphere`} x1="4" y1="3" x2="24" y2="25" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="50%" stopColor="#0284C7" />
          <stop offset="100%" stopColor="#1D4ED8" />
        </linearGradient>
        <linearGradient id={`${uid}_sheen`} x1="7" y1="4" x2="18" y2="14" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>
      <circle cx="14" cy="14" r="11.5" fill={`url(#${uid}_sphere)`} stroke="#1E40AF" strokeWidth="1" />
      <ellipse cx="12.5" cy="8.5" rx="6.5" ry="3.8" fill={`url(#${uid}_sheen)`} />
      {/* "i" bianca ad alto contrasto */}
      <circle cx="14" cy="9.1" r="1.75" fill="#FFFFFF" />
      <rect x="12.4" y="12.4" width="3.2" height="8.6" rx="1.6" fill="#FFFFFF" />
    </svg>
  );
};

/**
 * 10) Icona Info compatta (Tooltip) — Medaglione blu/oro Fluent Design
 */
export const OfficeInfoIcon: React.FC<OfficeIconProps> = ({ size = 22, className }) => {
  const uid = useSvgUid('info');
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      className={className}
      aria-hidden="true"
      style={{ display: 'block', flexShrink: 0 }}
    >
      <defs>
        <linearGradient id={`${uid}_bg`} x1="3" y1="2" x2="21" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="55%" stopColor="#0284C7" />
          <stop offset="100%" stopColor="#1D4ED8" />
        </linearGradient>
      </defs>
      <circle cx="12" cy="12" r="10.2" fill={`url(#${uid}_bg)`} stroke="#0369A1" strokeWidth="0.9" />
      <ellipse cx="10.5" cy="6.8" rx="5.2" ry="2.8" fill="#FFFFFF" opacity="0.28" />
      <circle cx="12" cy="7.6" r="1.5" fill="#FFFFFF" />
      <rect x="10.65" y="10.6" width="2.7" height="7.4" rx="1.35" fill="#FFFFFF" />
    </svg>
  );
};

/**
 * 11) Cestino / Elimina — Rosso corallo pieno con dettagli bianchi Fluent Design
 */
export const OfficeTrashIcon: React.FC<OfficeIconProps> = ({ size = 20, className }) => {
  const uid = useSvgUid('trash');
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      className={className}
      aria-hidden="true"
      style={{ display: 'block', flexShrink: 0 }}
    >
      <defs>
        <linearGradient id={`${uid}_bin`} x1="5" y1="7" x2="19" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FB7185" />
          <stop offset="45%" stopColor="#EF4444" />
          <stop offset="100%" stopColor="#B91C1C" />
        </linearGradient>
        <linearGradient id={`${uid}_lid`} x1="4" y1="3" x2="20" y2="7" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDA4AF" />
          <stop offset="50%" stopColor="#F43F5E" />
          <stop offset="100%" stopColor="#BE123C" />
        </linearGradient>
      </defs>
      {/* Maniglia coperchio */}
      <path
        d="M9.2 4.6V3.7A1.2 1.2 0 0 1 10.4 2.5h3.2a1.2 1.2 0 0 1 1.2 1.2v.9"
        stroke="#BE123C"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      {/* Coperchio solido */}
      <rect x="3.5" y="4.5" width="17" height="3" rx="1.5" fill={`url(#${uid}_lid)`} stroke="#9F1239" strokeWidth="0.7" />
      {/* Corpo cestino rosso corallo pieno */}
      <path
        d="M5.4 8.2h13.2l-1.15 11.9a2.1 2.1 0 0 1-2.09 1.9H8.64a2.1 2.1 0 0 1-2.09-1.9L5.4 8.2z"
        fill={`url(#${uid}_bin)`}
        stroke="#991B1B"
        strokeWidth="0.8"
        strokeLinejoin="round"
      />
      {/* Dettagli bianchi verticali */}
      <rect x="8.6" y="10.8" width="1.7" height="7.8" rx="0.85" fill="#FFFFFF" opacity="0.95" />
      <rect x="11.15" y="10.8" width="1.7" height="7.8" rx="0.85" fill="#FFFFFF" opacity="0.95" />
      <rect x="13.7" y="10.8" width="1.7" height="7.8" rx="0.85" fill="#FFFFFF" opacity="0.95" />
      {/* Riflesso sul coperchio */}
      <path d="M5.5 5.4h13" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="0.85" strokeLinecap="round" />
    </svg>
  );
};

/**
 * 12) Ripristina / Annulla — Freccia circolare blu intenso Fluent Design
 */
export const OfficeUndoIcon: React.FC<OfficeIconProps> = ({ size = 24, className }) => {
  const uid = useSvgUid('undo');
  return (
    <svg
      viewBox="0 0 28 28"
      width={size}
      height={size}
      fill="none"
      className={className}
      aria-hidden="true"
      style={{ display: 'block', flexShrink: 0 }}
    >
      <defs>
        <linearGradient id={`${uid}_bg`} x1="3" y1="2" x2="25" y2="26" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="48%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#1E40AF" />
        </linearGradient>
      </defs>
      {/* Badge circolare blu pieno con sheen */}
      <circle cx="14" cy="14" r="12" fill={`url(#${uid}_bg)`} stroke="#1E3A8A" strokeWidth="0.95" />
      <ellipse cx="12.5" cy="7.5" rx="6.5" ry="3.2" fill="#FFFFFF" opacity="0.22" />
      {/* Freccia di ripristino bianca solida */}
      <path
        d="M9.5 11.4H15a5.3 5.3 0 1 1-4.1 8.65"
        stroke="#FFFFFF"
        strokeWidth="2.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M6.4 11.4l4.8-4.2v8.4l-4.8-4.2z"
        fill="#FFFFFF"
      />
    </svg>
  );
};

/**
 * 13) Aggiungi (+) — Medaglione verde smeraldo pieno Fluent Design
 */
export const OfficeAddCircleIcon: React.FC<OfficeIconProps> = ({ size = 18, className }) => {
  const uid = useSvgUid('add');
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      className={className}
      aria-hidden="true"
      style={{ display: 'block', flexShrink: 0 }}
    >
      <defs>
        <linearGradient id={`${uid}_bg`} x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#34D399" />
          <stop offset="50%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#047857" />
        </linearGradient>
      </defs>
      <circle cx="12" cy="12" r="10.2" fill={`url(#${uid}_bg)`} stroke="#065F46" strokeWidth="0.9" />
      <ellipse cx="10.8" cy="6.8" rx="5" ry="2.6" fill="#FFFFFF" opacity="0.28" />
      <rect x="10.7" y="6.6" width="2.6" height="10.8" rx="1.3" fill="#FFFFFF" />
      <rect x="6.6" y="10.7" width="10.8" height="2.6" rx="1.3" fill="#FFFFFF" />
    </svg>
  );
};

/**
 * 14) Rimuovi (-) — Medaglione rosso corallo pieno Fluent Design
 */
export const OfficeRemoveCircleIcon: React.FC<OfficeIconProps> = ({ size = 18, className }) => {
  const uid = useSvgUid('rem');
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      className={className}
      aria-hidden="true"
      style={{ display: 'block', flexShrink: 0 }}
    >
      <defs>
        <linearGradient id={`${uid}_bg`} x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FB7185" />
          <stop offset="50%" stopColor="#EF4444" />
          <stop offset="100%" stopColor="#B91C1C" />
        </linearGradient>
      </defs>
      <circle cx="12" cy="12" r="10.2" fill={`url(#${uid}_bg)`} stroke="#991B1B" strokeWidth="0.9" />
      <ellipse cx="10.8" cy="6.8" rx="5" ry="2.6" fill="#FFFFFF" opacity="0.26" />
      <rect x="6.6" y="10.7" width="10.8" height="2.6" rx="1.3" fill="#FFFFFF" />
    </svg>
  );
};

/**
 * 15) Esegui Ottimizzazione (Play) — Badge luminoso Fluent Design
 */
export const OfficePlayOptimizeIcon: React.FC<OfficeIconProps> = ({ size = 18, className }) => {
  const uid = useSvgUid('play');
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      className={className}
      aria-hidden="true"
      style={{ display: 'block', flexShrink: 0 }}
    >
      <defs>
        <linearGradient id={`${uid}_bg`} x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#D1FAE5" />
        </linearGradient>
        <linearGradient id={`${uid}_tri`} x1="9" y1="7" x2="17" y2="17" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#047857" />
        </linearGradient>
      </defs>
      <circle cx="12" cy="12" r="10.2" fill={`url(#${uid}_bg)`} stroke="#065F46" strokeOpacity="0.35" strokeWidth="0.9" />
      <path d="M9.6 7.8a0.9 0.9 0 0 1 1.38-.76l6.7 4.2a0.9 0.9 0 0 1 0 1.52l-6.7 4.2a0.9 0.9 0 0 1-1.38-.76V7.8z" fill={`url(#${uid}_tri)`} />
    </svg>
  );
};

/**
 * 16) Torna in alto — Freccia piena stratificata Fluent Design
 */
export const OfficeScrollUpIcon: React.FC<OfficeIconProps> = ({ size = 24, className }) => {
  const uid = useSvgUid('up');
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      className={className}
      aria-hidden="true"
      style={{ display: 'block', flexShrink: 0 }}
    >
      <defs>
        <linearGradient id={`${uid}_arr`} x1="12" y1="4" x2="12" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#BAE6FD" />
        </linearGradient>
      </defs>
      {/* Ombra interna morbida */}
      <path
        d="M12 5.4l7.2 7.2a1.3 1.3 0 0 1-.92 2.22H14.6v4.1a1.5 1.5 0 0 1-1.5 1.5h-2.2a1.5 1.5 0 0 1-1.5-1.5v-4.1H5.72a1.3 1.3 0 0 1-.92-2.22L12 5.4z"
        fill="#0F172A"
        opacity="0.22"
        transform="translate(0, 1)"
      />
      <path
        d="M12 4.6l7.2 7.2a1.3 1.3 0 0 1-.92 2.22H14.6v4.1a1.5 1.5 0 0 1-1.5 1.5h-2.2a1.5 1.5 0 0 1-1.5-1.5v-4.1H5.72a1.3 1.3 0 0 1-.92-2.22L12 4.6z"
        fill={`url(#${uid}_arr)`}
      />
    </svg>
  );
};

/**
 * 17) Importa da Excel — Stile Microsoft Excel Office 365 + badge blu importazione
 */
export const OfficeExcelImportIcon: React.FC<OfficeIconProps> = ({
  size = 26,
  className = 'excel-action-svg-native',
}) => {
  const uid = useSvgUid('xlsimp');
  return (
    <svg
      viewBox="0 0 28 28"
      width={size}
      height={size}
      fill="none"
      className={className}
      aria-hidden="true"
      style={{ display: 'block', flexShrink: 0 }}
    >
      <defs>
        <linearGradient id={`${uid}_sheet`} x1="5" y1="2" x2="23" y2="24" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#ECFDF5" />
        </linearGradient>
        <linearGradient id={`${uid}_tile`} x1="1" y1="6" x2="13" y2="19" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#22C55E" />
          <stop offset="45%" stopColor="#107C41" />
          <stop offset="100%" stopColor="#065F46" />
        </linearGradient>
        <linearGradient id={`${uid}_badge`} x1="15" y1="15" x2="27" y2="27" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="50%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#1D4ED8" />
        </linearGradient>
      </defs>
      {/* Foglio Excel stratificato */}
      <path
        d="M5 3.5A2 2 0 0 1 7 1.5h10.5L23 7v15.5a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-19z"
        fill={`url(#${uid}_sheet)`}
        stroke="#15803D"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
      <path d="M17.5 1.5V6a1 1 0 0 0 1 1H23" fill="#BBF7D0" stroke="#15803D" strokeWidth="1.1" strokeLinejoin="round" />
      <rect x="8.5" y="9.5" width="12" height="3.2" rx="0.8" fill="#16A34A" />
      <rect x="8.5" y="13.5" width="12" height="7.5" rx="0.8" fill="#DCFCE7" stroke="#4ADE80" strokeWidth="0.8" />
      <line x1="8.5" y1="17.2" x2="20.5" y2="17.2" stroke="#4ADE80" strokeWidth="0.8" />
      <line x1="14.5" y1="13.5" x2="14.5" y2="21" stroke="#4ADE80" strokeWidth="0.8" />

      {/* Tassello frontale Excel con ombra e gradiente */}
      <rect x="2" y="7.8" width="11.5" height="11.5" rx="2.4" fill="#064E3B" opacity="0.22" />
      <rect x="1.5" y="7" width="11.5" height="11.5" rx="2.4" fill={`url(#${uid}_tile)`} stroke="#065F46" strokeWidth="0.85" />
      <path d="M3.2 8.2h8.1" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="0.9" strokeLinecap="round" />
      <path d="M4.8 10.2l4.9 5.1M9.7 10.2l-4.9 5.1" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />

      {/* Badge circolare blu importazione */}
      <circle cx="20.8" cy="20.8" r="6" fill={`url(#${uid}_badge)`} stroke="#FFFFFF" strokeWidth="1.5" />
      <path
        d="M20.8 17.5v5.6m0 0l-2.3-2.3m2.3 2.3l2.3-2.3"
        stroke="#FFFFFF"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

/**
 * 18) Esporta in Excel — Stile Microsoft Excel Office 365 + badge ambra esportazione
 */
export const OfficeExcelExportIcon: React.FC<OfficeIconProps> = ({
  size = 26,
  className = 'excel-action-svg-native',
}) => {
  const uid = useSvgUid('xlsexp');
  return (
    <svg
      viewBox="0 0 28 28"
      width={size}
      height={size}
      fill="none"
      className={className}
      aria-hidden="true"
      style={{ display: 'block', flexShrink: 0 }}
    >
      <defs>
        <linearGradient id={`${uid}_sheet`} x1="5" y1="2" x2="23" y2="24" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#ECFDF5" />
        </linearGradient>
        <linearGradient id={`${uid}_tile`} x1="1" y1="6" x2="13" y2="19" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#22C55E" />
          <stop offset="45%" stopColor="#107C41" />
          <stop offset="100%" stopColor="#065F46" />
        </linearGradient>
        <linearGradient id={`${uid}_badge`} x1="15" y1="15" x2="27" y2="27" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FBBF24" />
          <stop offset="50%" stopColor="#F97316" />
          <stop offset="100%" stopColor="#C2410C" />
        </linearGradient>
      </defs>
      <path
        d="M5 3.5A2 2 0 0 1 7 1.5h10.5L23 7v15.5a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-19z"
        fill={`url(#${uid}_sheet)`}
        stroke="#15803D"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
      <path d="M17.5 1.5V6a1 1 0 0 0 1 1H23" fill="#BBF7D0" stroke="#15803D" strokeWidth="1.1" strokeLinejoin="round" />
      <rect x="8.5" y="9.5" width="12" height="3.2" rx="0.8" fill="#16A34A" />
      <rect x="8.5" y="13.5" width="12" height="7.5" rx="0.8" fill="#DCFCE7" stroke="#4ADE80" strokeWidth="0.8" />
      <line x1="8.5" y1="17.2" x2="20.5" y2="17.2" stroke="#4ADE80" strokeWidth="0.8" />
      <line x1="14.5" y1="13.5" x2="14.5" y2="21" stroke="#4ADE80" strokeWidth="0.8" />

      <rect x="2" y="7.8" width="11.5" height="11.5" rx="2.4" fill="#064E3B" opacity="0.22" />
      <rect x="1.5" y="7" width="11.5" height="11.5" rx="2.4" fill={`url(#${uid}_tile)`} stroke="#065F46" strokeWidth="0.85" />
      <path d="M3.2 8.2h8.1" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="0.9" strokeLinecap="round" />
      <path d="M4.8 10.2l4.9 5.1M9.7 10.2l-4.9 5.1" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />

      <circle cx="20.8" cy="20.8" r="6" fill={`url(#${uid}_badge)`} stroke="#FFFFFF" strokeWidth="1.5" />
      <path
        d="M18.6 23l4.4-4.4m0 0h-3.2m3.2 0v3.2"
        stroke="#FFFFFF"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

/**
 * 19) Esporta / Stampa — Stampante blu + diagramma + badge oro Fluent Design
 */
export const OfficeExportPrintIcon: React.FC<OfficeIconProps> = ({
  size = 26,
  className = 'export-print-svg-native',
}) => {
  const uid = useSvgUid('print');
  return (
    <svg
      viewBox="0 0 28 28"
      width={size}
      height={size}
      fill="none"
      className={className}
      aria-hidden="true"
      style={{ display: 'block', flexShrink: 0 }}
    >
      <defs>
        <linearGradient id={`${uid}_chassis`} x1="3" y1="8" x2="25" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="50%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#1E40AF" />
        </linearGradient>
        <linearGradient id={`${uid}_badge`} x1="16" y1="16" x2="27" y2="27" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="55%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
      </defs>
      {/* Foglio in ingresso */}
      <path
        d="M8 3.5A1.5 1.5 0 0 1 9.5 2h9A1.5 1.5 0 0 1 20 3.5V9H8V3.5z"
        fill="#FFFFFF"
        stroke="#1D4ED8"
        strokeWidth="1.2"
      />
      <line x1="10.5" y1="5" x2="17.5" y2="5" stroke="#60A5FA" strokeWidth="1.3" strokeLinecap="round" />

      {/* Corpo stampante blu */}
      <rect x="3" y="8.5" width="22" height="10.5" rx="2.8" fill={`url(#${uid}_chassis)`} stroke="#1E3A8A" strokeWidth="1" />
      <path d="M5.5 9.8h17" stroke="#FFFFFF" strokeOpacity="0.38" strokeWidth="1" strokeLinecap="round" />
      <rect x="6" y="11" width="11" height="1.8" rx="0.9" fill="#BAE6FD" opacity="0.7" />
      <circle cx="21" cy="11.9" r="1.3" fill="#4ADE80" />

      {/* Foglio stampato in uscita */}
      <path
        d="M7.5 15.5h13v8.5a1.5 1.5 0 0 1-1.5 1.5h-10A1.5 1.5 0 0 1 7.5 24v-8.5z"
        fill="#FFFFFF"
        stroke="#334155"
        strokeWidth="1.15"
        strokeLinejoin="round"
      />
      <rect x="9.5" y="18" width="5.5" height="2.4" rx="0.6" fill="#10B981" />
      <rect x="15.5" y="18" width="3" height="2.4" rx="0.6" fill="#EF4444" />
      <line x1="9.5" y1="22.5" x2="15.5" y2="22.5" stroke="#94A3B8" strokeWidth="1.3" strokeLinecap="round" />

      {/* Badge oro esportazione */}
      <circle cx="21.5" cy="21.5" r="5.4" fill={`url(#${uid}_badge)`} stroke="#FFFFFF" strokeWidth="1.4" />
      <path
        d="M19.5 23.5l4-4m0 0h-2.9m2.9 0v2.9"
        stroke="#FFFFFF"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

/**
 * 20) Ordina Tabella A→Z — Tasselli A/Z stratificati e freccia blu Fluent Design
 */
export const OfficeSortAZIcon: React.FC<OfficeIconProps> = ({
  size = 34,
  className = 'sort-trigger-svg-native',
}) => {
  const uid = useSvgUid('sortaz');
  return (
    <svg
      viewBox="0 0 36 36"
      width={size}
      height={size}
      fill="none"
      className={className}
      aria-hidden="true"
      style={{ display: 'block', flexShrink: 0 }}
    >
      <defs>
        <linearGradient id={`${uid}_arrow`} x1="5" y1="5" x2="14" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="55%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#1E3A8A" />
        </linearGradient>
        <linearGradient id={`${uid}_tileA`} x1="17" y1="4" x2="32" y2="17" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#0284C7" />
        </linearGradient>
        <linearGradient id={`${uid}_tileZ`} x1="17" y1="19" x2="32" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#A78BFA" />
          <stop offset="100%" stopColor="#6D28D9" />
        </linearGradient>
      </defs>
      {/* Freccia piena verticale in giù a sinistra */}
      <path
        d="M9.5 5.5a1.8 1.8 0 0 1 1.8 1.8v15.4h2.5a1 1 0 0 1 .76 1.65l-4.3 5a1 1 0 0 1-1.52 0l-4.3-5a1 1 0 0 1 .76-1.65h2.5V7.3a1.8 1.8 0 0 1 1.8-1.8z"
        fill={`url(#${uid}_arrow)`}
        stroke="#1E3A8A"
        strokeWidth="0.7"
      />
      {/* Tassello 'A' azzurro pieno */}
      <rect x="17.5" y="4.5" width="14" height="12.5" rx="3" fill={`url(#${uid}_tileA)`} stroke="#0369A1" strokeWidth="0.8" />
      <path d="M19.5 5.8h10" stroke="#FFFFFF" strokeOpacity="0.38" strokeWidth="0.9" strokeLinecap="round" />
      <text
        x="24.5"
        y="14.2"
        fill="#FFFFFF"
        fontSize="10.5"
        fontWeight="900"
        textAnchor="middle"
        fontFamily="system-ui, -apple-system, sans-serif"
      >
        A
      </text>
      {/* Tassello 'Z' viola pieno */}
      <rect x="17.5" y="19" width="14" height="12.5" rx="3" fill={`url(#${uid}_tileZ)`} stroke="#5B21B6" strokeWidth="0.8" />
      <path d="M19.5 20.3h10" stroke="#FFFFFF" strokeOpacity="0.38" strokeWidth="0.9" strokeLinecap="round" />
      <text
        x="24.5"
        y="28.7"
        fill="#FFFFFF"
        fontSize="10.5"
        fontWeight="900"
        textAnchor="middle"
        fontFamily="system-ui, -apple-system, sans-serif"
      >
        Z
      </text>
    </svg>
  );
};

/**
 * 21) Direzione ordinamento (Crescente / Decrescente) — Barre sfumate Fluent Design
 */
export const OfficeSortDirectionIcon: React.FC<{ isAsc: boolean; size?: number; className?: string }> = ({
  isAsc,
  size = 24,
  className,
}) => {
  const uid = useSvgUid('sortdir');
  return (
    <svg
      viewBox="0 0 36 32"
      width={size}
      height={Math.round((size * 32) / 36)}
      fill="none"
      className={className}
      aria-hidden="true"
      style={{ display: 'block', flexShrink: 0 }}
    >
      <defs>
        <linearGradient id={`${uid}_arr`} x1="3" y1="3" x2="12" y2="27" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#64748B" />
          <stop offset="100%" stopColor="#1E293B" />
        </linearGradient>
        <linearGradient id={`${uid}_bar`} x1="15" y1="4" x2="34" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="50%" stopColor="#0284C7" />
          <stop offset="100%" stopColor="#1D4ED8" />
        </linearGradient>
      </defs>
      <path
        d="M7.5 3.5a1.5 1.5 0 0 1 1.5 1.5v14.8h2.3a0.85 0.85 0 0 1 .64 1.4l-3.8 4.4a0.85 0.85 0 0 1-1.28 0l-3.8-4.4a0.85 0.85 0 0 1 .64-1.4H6V5a1.5 1.5 0 0 1 1.5-1.5z"
        fill={`url(#${uid}_arr)`}
      />
      {(isAsc ? [7.5, 11.5, 15.5, 19.5] : [19.5, 15.5, 11.5, 7.5]).map((w, idx) => (
        <rect
          key={idx}
          x="15"
          y={4 + idx * 6.5}
          width={w}
          height="4.4"
          rx="1.5"
          fill={`url(#${uid}_bar)`}
          stroke="#0369A1"
          strokeWidth="0.7"
        />
      ))}
    </svg>
  );
};

/**
 * 22) Icona vista "Tabella Dati" — Griglia multi-colore Fluent Design
 */
export const OfficeTableViewIcon: React.FC<OfficeIconProps> = ({ size = 18, className }) => {
  const uid = useSvgUid('tblview');
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      className={className}
      aria-hidden="true"
      style={{ display: 'block', flexShrink: 0 }}
    >
      <defs>
        <linearGradient id={`${uid}_head`} x1="3" y1="3" x2="21" y2="9" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#0284C7" />
        </linearGradient>
      </defs>
      <rect x="2.5" y="3.5" width="19" height="17" rx="2.8" fill="#FFFFFF" stroke="#0369A1" strokeWidth="1.1" />
      <path d="M2.5 6.3A2.8 2.8 0 0 1 5.3 3.5h13.4a2.8 2.8 0 0 1 2.8 2.8V8.8h-19V6.3z" fill={`url(#${uid}_head)`} />
      <rect x="4.8" y="10.8" width="4.8" height="3.2" rx="0.8" fill="#0EA5E9" />
      <rect x="11" y="10.8" width="8.2" height="3.2" rx="0.8" fill="#BAE6FD" />
      <rect x="4.8" y="15.4" width="4.8" height="3.2" rx="0.8" fill="#38BDF8" />
      <rect x="11" y="15.4" width="8.2" height="3.2" rx="0.8" fill="#E0F2FE" />
    </svg>
  );
};

/**
 * 23) Icona vista "Diagrammi Visivi" — Barra segmentata multi-colore Fluent Design
 */
export const OfficeDiagramViewIcon: React.FC<OfficeIconProps> = ({ size = 18, className }) => {
  const uid = useSvgUid('diagview');
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      className={className}
      aria-hidden="true"
      style={{ display: 'block', flexShrink: 0 }}
    >
      <defs>
        <linearGradient id={`${uid}_g`} x1="3" y1="5" x2="14" y2="12" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#34D399" />
          <stop offset="100%" stopColor="#059669" />
        </linearGradient>
        <linearGradient id={`${uid}_b`} x1="3" y1="14" x2="18" y2="19" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#2563EB" />
        </linearGradient>
      </defs>
      <rect x="2" y="3.5" width="20" height="17" rx="2.8" fill="#FFFFFF" stroke="#334155" strokeWidth="1" />
      <rect x="4.2" y="6.2" width="10.5" height="4.4" rx="1" fill={`url(#${uid}_g)`} />
      <rect x="15.6" y="6.2" width="4.2" height="4.4" rx="1" fill="#EF4444" />
      <rect x="4.2" y="12.8" width="7.5" height="4.4" rx="1" fill={`url(#${uid}_g)`} />
      <rect x="12.6" y="12.8" width="7.2" height="4.4" rx="1" fill={`url(#${uid}_b)`} />
    </svg>
  );
};

/**
 * 24) Stato Successo — Spunta verde smeraldo piena Fluent Design
 */
export const OfficeStatusSuccessIcon: React.FC<OfficeIconProps> = ({ size = 22, className }) => {
  const uid = useSvgUid('ok');
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      className={className}
      aria-hidden="true"
      style={{ display: 'block', flexShrink: 0 }}
    >
      <defs>
        <linearGradient id={`${uid}_bg`} x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#34D399" />
          <stop offset="50%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#047857" />
        </linearGradient>
      </defs>
      <circle cx="12" cy="12" r="10.5" fill={`url(#${uid}_bg)`} stroke="#065F46" strokeWidth="0.9" />
      <ellipse cx="10.6" cy="6.8" rx="5.2" ry="2.6" fill="#FFFFFF" opacity="0.26" />
      <path d="M7.4 12.2l3.1 3.2 6.3-6.5" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};

/**
 * 25) Stato Avviso — Triangolo oro/ambra pieno Fluent Design
 */
export const OfficeStatusWarningIcon: React.FC<OfficeIconProps> = ({ size = 22, className }) => {
  const uid = useSvgUid('warn');
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      className={className}
      aria-hidden="true"
      style={{ display: 'block', flexShrink: 0 }}
    >
      <defs>
        <linearGradient id={`${uid}_tri`} x1="12" y1="2" x2="12" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="55%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
      </defs>
      <path
        d="M10.42 3.85a1.85 1.85 0 0 1 3.16 0l8.02 13.7A1.85 1.85 0 0 1 20.02 20.4H3.98a1.85 1.85 0 0 1-1.58-2.85l8.02-13.7z"
        fill={`url(#${uid}_tri)`}
        stroke="#B45309"
        strokeWidth="0.95"
        strokeLinejoin="round"
      />
      <rect x="10.8" y="8.4" width="2.4" height="6.2" rx="1.2" fill="#451A03" />
      <circle cx="12" cy="17.1" r="1.35" fill="#451A03" />
    </svg>
  );
};

/**
 * 26) Esporta PDF — Documento stratificato con badge rosso PDF e stampante Fluent Design
 */
export const OfficePdfExportIcon: React.FC<OfficeIconProps> = ({ size = 38, className }) => {
  const uid = useSvgUid('pdf');
  return (
    <svg
      viewBox="0 0 36 36"
      width={size}
      height={size}
      fill="none"
      className={className}
      aria-hidden="true"
      style={{ display: 'block', flexShrink: 0 }}
    >
      <defs>
        <linearGradient id={`${uid}_doc`} x1="7" y1="2" x2="30" y2="33" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#FEF2F2" />
        </linearGradient>
        <linearGradient id={`${uid}_pdf`} x1="2" y1="19" x2="20" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FB7185" />
          <stop offset="50%" stopColor="#DC2626" />
          <stop offset="100%" stopColor="#991B1B" />
        </linearGradient>
        <linearGradient id={`${uid}_prn`} x1="22" y1="21" x2="34" y2="33" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#0F2942" />
        </linearGradient>
      </defs>
      <path
        d="M7 4a2 2 0 0 1 2-2h13l8 8v21a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V4z"
        fill={`url(#${uid}_doc)`}
        stroke="#DC2626"
        strokeWidth="1.5"
      />
      <path d="M22 2v7a1 1 0 0 0 1 1h7" fill="#FECACA" stroke="#DC2626" strokeWidth="1.3" strokeLinejoin="round" />
      <rect x="11" y="13" width="14" height="3.2" rx="1" fill="#FECACA" />
      <rect x="11" y="13" width="8.5" height="3.2" rx="1" fill="#10B981" />
      <rect x="11" y="18.2" width="14" height="2.2" rx="1" fill="#CBD5E1" />
      <rect x="11" y="22" width="10" height="2.2" rx="1" fill="#CBD5E1" />
      {/* Badge Rosso PDF con ombra */}
      <rect x="2.5" y="19.8" width="18" height="10.5" rx="2.6" fill="#7F1D1D" opacity="0.22" />
      <rect x="2" y="19" width="18" height="10.5" rx="2.6" fill={`url(#${uid}_pdf)`} stroke="#991B1B" strokeWidth="0.8" />
      <path d="M4.2 20.2h13.6" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="0.9" strokeLinecap="round" />
      <text
        x="11"
        y="26.5"
        fill="#FFFFFF"
        fontSize="6.8"
        fontWeight="900"
        textAnchor="middle"
        fontFamily="system-ui, -apple-system, sans-serif"
        letterSpacing="0.3"
      >
        PDF
      </text>
      {/* Mini badge stampante */}
      <circle cx="28" cy="27.5" r="6" fill={`url(#${uid}_prn)`} stroke="#FFFFFF" strokeWidth="1.2" />
      <rect x="25.2" y="26.2" width="5.6" height="3.2" rx="0.7" fill="#FFFFFF" />
      <rect x="26.3" y="24.5" width="3.4" height="2" rx="0.4" fill="#93C5FD" />
      <rect x="26.3" y="28.4" width="3.4" height="2.1" rx="0.3" fill="#E2E8F0" />
    </svg>
  );
};

/**
 * 27) Esporta PNG — Cornice immagine cielo/montagne + badge blu PNG Fluent Design
 */
export const OfficePngExportIcon: React.FC<OfficeIconProps> = ({ size = 38, className }) => {
  const uid = useSvgUid('png');
  return (
    <svg
      viewBox="0 0 36 36"
      width={size}
      height={size}
      fill="none"
      className={className}
      aria-hidden="true"
      style={{ display: 'block', flexShrink: 0 }}
    >
      <defs>
        <linearGradient id={`${uid}_sky`} x1="6" y1="6" x2="29" y2="23" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E0F2FE" />
          <stop offset="100%" stopColor="#7DD3FC" />
        </linearGradient>
        <linearGradient id={`${uid}_sun`} x1="21" y1="9" x2="27" y2="14" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
        <linearGradient id={`${uid}_m1`} x1="6" y1="12" x2="21" y2="23" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0284C7" />
          <stop offset="100%" stopColor="#1E3A8A" />
        </linearGradient>
        <linearGradient id={`${uid}_badge`} x1="9" y1="23" x2="27" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="55%" stopColor="#0284C7" />
          <stop offset="100%" stopColor="#1D4ED8" />
        </linearGradient>
      </defs>
      <rect x="4" y="4" width="28" height="24" rx="3.8" fill="#FFFFFF" stroke="#0284C7" strokeWidth="1.5" />
      <rect x="6.5" y="6.5" width="23" height="16.5" rx="2" fill={`url(#${uid}_sky)`} />
      <circle cx="24" cy="11.5" r="2.7" fill={`url(#${uid}_sun)`} stroke="#D97706" strokeWidth="0.6" />
      <path d="M15.5 23L21.5 14.5L29.5 23H15.5Z" fill="#0EA5E9" />
      <path d="M6.5 23L13.5 12.5L21 23H6.5Z" fill={`url(#${uid}_m1)`} />
      <path d="M13.5 12.5L15.6 15.6L13.7 14.9L11.7 15.8L13.5 12.5Z" fill="#FFFFFF" />
      {/* Badge PNG */}
      <rect x="9.4" y="24.2" width="18" height="10" rx="2.6" fill="#0F172A" opacity="0.2" />
      <rect x="9" y="23.5" width="18" height="10" rx="2.6" fill={`url(#${uid}_badge)`} stroke="#0369A1" strokeWidth="0.8" />
      <path d="M11.2 24.7h13.6" stroke="#FFFFFF" strokeOpacity="0.38" strokeWidth="0.9" strokeLinecap="round" />
      <text
        x="18"
        y="30.8"
        fill="#FFFFFF"
        fontSize="6.6"
        fontWeight="900"
        textAnchor="middle"
        fontFamily="system-ui, -apple-system, sans-serif"
        letterSpacing="0.3"
      >
        PNG
      </text>
    </svg>
  );
};

/**
 * 28) Esporta File Excel — Foglio Excel stratificato + badge verde XLS Fluent Design
 */
export const OfficeExcelFileIcon: React.FC<OfficeIconProps> = ({ size = 38, className }) => {
  const uid = useSvgUid('xlsfile');
  return (
    <svg
      viewBox="0 0 36 36"
      width={size}
      height={size}
      fill="none"
      className={className}
      aria-hidden="true"
      style={{ display: 'block', flexShrink: 0 }}
    >
      <defs>
        <linearGradient id={`${uid}_doc`} x1="7" y1="2" x2="30" y2="33" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#ECFDF5" />
        </linearGradient>
        <linearGradient id={`${uid}_xls`} x1="2" y1="18" x2="20" y2="29" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#22C55E" />
          <stop offset="50%" stopColor="#107C41" />
          <stop offset="100%" stopColor="#065F46" />
        </linearGradient>
      </defs>
      <path
        d="M7 4a2 2 0 0 1 2-2h13l8 8v21a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V4z"
        fill={`url(#${uid}_doc)`}
        stroke="#107C41"
        strokeWidth="1.5"
      />
      <path d="M22 2v7a1 1 0 0 0 1 1h7" fill="#BBF7D0" stroke="#107C41" strokeWidth="1.3" strokeLinejoin="round" />
      <rect x="10.5" y="12.5" width="16" height="15" rx="1.4" fill="#F0FDF4" stroke="#86EFAC" strokeWidth="0.9" />
      <rect x="10.5" y="12.5" width="16" height="3.8" rx="1" fill="#86EFAC" />
      <line x1="10.5" y1="16.3" x2="26.5" y2="16.3" stroke="#4ADE80" strokeWidth="0.9" />
      <line x1="10.5" y1="20.1" x2="26.5" y2="20.1" stroke="#86EFAC" strokeWidth="0.9" />
      <line x1="10.5" y1="23.8" x2="26.5" y2="23.8" stroke="#86EFAC" strokeWidth="0.9" />
      <line x1="18.5" y1="12.5" x2="18.5" y2="27.5" stroke="#86EFAC" strokeWidth="0.9" />
      {/* Badge Verde XLS */}
      <rect x="2.5" y="19.2" width="18" height="10.5" rx="2.6" fill="#064E3B" opacity="0.22" />
      <rect x="2" y="18.5" width="18" height="10.5" rx="2.6" fill={`url(#${uid}_xls)`} stroke="#065F46" strokeWidth="0.8" />
      <path d="M4.2 19.7h13.6" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="0.9" strokeLinecap="round" />
      <text
        x="11"
        y="26"
        fill="#FFFFFF"
        fontSize="6.8"
        fontWeight="900"
        textAnchor="middle"
        fontFamily="system-ui, -apple-system, sans-serif"
        letterSpacing="0.3"
      >
        XLS
      </text>
    </svg>
  );
};

/**
 * 29) Forbici verticali multi-colore per i punti di taglio nei diagrammi
 */
export const OfficeScissorsVerticalIcon: React.FC<OfficeIconProps> = ({ size = 20, className }) => {
  const uid = useSvgUid('scis');
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      className={className}
      aria-hidden="true"
      style={{ display: 'block', flexShrink: 0 }}
    >
      <defs>
        <linearGradient id={`${uid}_steel`} x1="8" y1="2" x2="16" y2="14" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#94A3B8" />
          <stop offset="50%" stopColor="#475569" />
          <stop offset="100%" stopColor="#1E293B" />
        </linearGradient>
        <linearGradient id={`${uid}_ring`} x1="4" y1="14" x2="20" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="55%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#1D4ED8" />
        </linearGradient>
      </defs>
      {/* Lame incrociate rivolte verso l'alto */}
      <path d="M12 11.5L7.6 2.6a1.1 1.1 0 0 1 1.78-.82L13.5 9.8l-1.5 1.7z" fill={`url(#${uid}_steel)`} />
      <path d="M12 11.5l4.4-8.9a1.1 1.1 0 0 0-1.78-.82L10.5 9.8l1.5 1.7z" fill={`url(#${uid}_steel)`} />
      {/* Steli impugnature */}
      <path d="M10.8 11.4l-2.6 4.4M13.2 11.4l2.6 4.4" stroke="#334155" strokeWidth="2.1" strokeLinecap="round" />
      {/* Anelli impugnature blu intenso */}
      <circle cx="7.4" cy="18.2" r="3.4" fill={`url(#${uid}_ring)`} stroke="#1E3A8A" strokeWidth="0.9" />
      <circle cx="7.4" cy="18.2" r="1.45" fill="#FFFFFF" />
      <circle cx="16.6" cy="18.2" r="3.4" fill={`url(#${uid}_ring)`} stroke="#1E3A8A" strokeWidth="0.9" />
      <circle cx="16.6" cy="18.2" r="1.45" fill="#FFFFFF" />
      {/* Perno metallico dorato */}
      <circle cx="12" cy="10.4" r="1.35" fill="#FBBF24" stroke="#92400E" strokeWidth="0.6" />
    </svg>
  );
};
