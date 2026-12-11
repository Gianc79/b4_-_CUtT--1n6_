import React from 'react';
import { fmt, intFmt } from '../utils/math';
import { CheckIcon, OfficeScissorsVerticalIcon } from './OfficeIcons';

interface CutDiagramBarProps {
  barId?: number;
  isRecovery?: boolean;
  diameter: number;
  barUnits: number; // in cm
  barCount: number;
  cutLength: number; // in cm
  cutCount: number;
  recoveryUnits: number; // in cm
  scrapUnits: number; // in cm
  isCompleted?: boolean;
  onToggleCompleted?: () => void;
}

export const CutDiagramBar: React.FC<CutDiagramBarProps> = ({
  barId,
  isRecovery,
  diameter,
  barUnits,
  barCount,
  cutLength,
  cutCount,
  recoveryUnits,
  scrapUnits,
  isCompleted = false,
  onToggleCompleted,
}) => {
  const totalLength = Math.max(1, barUnits);

  // Calcolo punti di taglio lungo la barra (in cm e in percentuale)
  const rawCutPoints: Array<{ cm: number; meters: string; pct: number }> = [];
  let accumCm = 0;

  for (let i = 1; i <= cutCount; i++) {
    accumCm += cutLength;
    if (accumCm < totalLength) {
      rawCutPoints.push({
        cm: accumCm,
        meters: fmt(accumCm / 100),
        pct: (accumCm / totalLength) * 100,
      });
    }
  }

  if (recoveryUnits > 0 && accumCm + recoveryUnits < totalLength) {
    const recEndCm = accumCm + recoveryUnits;
    rawCutPoints.push({
      cm: recEndCm,
      meters: fmt(recEndCm / 100),
      pct: (recEndCm / totalLength) * 100,
    });
  }

  // Gestione anti-sovrapposizione quote: mostra etichetta solo se distanziata almeno 8%
  let lastVisiblePct = -100;
  const cutPoints = rawCutPoints.map(cp => {
    const showLabel = cp.pct - lastVisiblePct >= 8.5 && cp.pct >= 4 && cp.pct <= 96;
    if (showLabel) lastVisiblePct = cp.pct;
    return { ...cp, showLabel };
  });

  const pieces = Array.from({ length: cutCount }, (_, idx) => ({
    id: idx,
    pct: (cutLength / totalLength) * 100,
    meters: fmt(cutLength / 100),
  }));

  const recoveryPct = (recoveryUnits / totalLength) * 100;
  const scrapPct = Math.max(
    0,
    100 - ((cutLength * cutCount + recoveryUnits) / totalLength) * 100
  );

  return (
    <div className={`cut-diagram-card ${isCompleted ? 'is-completed' : ''}`.trim()}>
      <div className="cut-diagram-head">
        <div className="cut-diagram-meta">
          {onToggleCompleted && (
            <button
              type="button"
              className={`cut-check-btn ${isCompleted ? 'checked' : ''}`}
              onClick={onToggleCompleted}
              aria-pressed={isCompleted}
              aria-label={
                isCompleted
                  ? `Segna barra ID ${barId ?? 1} come da tagliare`
                  : `Segna barra ID ${barId ?? 1} come tagliata`
              }
              title={isCompleted ? 'Taglio completato (clicca per annullare)' : 'Segna come tagliato'}
            >
              {isCompleted && <CheckIcon size={14} />}
            </button>
          )}

          <span
            className={`diagram-id-tag ${isRecovery ? 'is-recovery' : 'is-origin'}`}
            title={
              isRecovery
                ? `Barra da recupero della barra ${barId}`
                : `Barra originaria ${barId}`
            }
          >
            ID {barId ?? 1}
          </span>

          <div className="diagram-specs">
            <span className="diagram-spec-strong">Ø {diameter} mm</span>
            <span className="meta-sep" aria-hidden="true">·</span>
            <span>Barra {fmt(barUnits / 100)} m</span>
            {isRecovery && (
              <>
                <span className="meta-sep" aria-hidden="true">·</span>
                <span className="diagram-spec-recovery">da recupero</span>
              </>
            )}
          </div>
        </div>

        <div className="cut-diagram-right">
          <div className="cut-diagram-legend-inline">
            <span className="cut-summary-cut">
              Taglio {cutCount > 1 ? `${cutCount}× ` : ''}
              {fmt(cutLength / 100)} m
            </span>
            {recoveryUnits > 0 && (
              <>
                <span className="meta-sep" aria-hidden="true">·</span>
                <span className="cut-summary-rec">Rec. {fmt(recoveryUnits / 100)} m</span>
              </>
            )}
            {scrapUnits > 0 && (
              <>
                <span className="meta-sep" aria-hidden="true">·</span>
                <span className="cut-summary-scrap">Sfrido {fmt(scrapUnits / 100)} m</span>
              </>
            )}
          </div>

          <div
            className="diagram-barcount-tag"
            title={`${barCount} ${barCount === 1 ? 'barra' : 'barre'} con questo schema`}
          >
            ×{intFmt(barCount)}
          </div>
        </div>
      </div>

      {/* Barra tecnica segmentata ad angoli retti (coerente 1:1 con export PNG/PDF) */}
      <div className="cut-bar-track" role="img" aria-label={`Barra Ø ${diameter} mm da ${fmt(barUnits / 100)} metri`}>
        {pieces.map(piece => (
          <div
            key={piece.id}
            className="cut-seg seg-cut"
            style={{ width: `${piece.pct}%` }}
            title={`Taglio: ${piece.meters} m`}
          >
            {piece.pct >= 7 && <span className="cut-seg-label">{piece.meters} m</span>}
          </div>
        ))}

        {recoveryUnits > 0 && (
          <div
            className="cut-seg seg-recovery"
            style={{ width: `${recoveryPct}%` }}
            title={`Recupero: ${fmt(recoveryUnits / 100)} m`}
          >
            {recoveryPct >= 8 && (
              <span className="cut-seg-label">{fmt(recoveryUnits / 100)} m</span>
            )}
          </div>
        )}

        {scrapUnits > 0 && (
          <div
            className="cut-seg seg-scrap"
            style={{ width: `${scrapPct}%` }}
            title={`Sfrido: ${fmt(scrapUnits / 100)} m`}
          >
            {scrapPct >= 7 && <span className="cut-seg-label">{fmt(scrapUnits / 100)} m</span>}
          </div>
        )}
      </div>

      {/* Tacche e quote di taglio */}
      {cutPoints.length > 0 && (
        <div className="cut-markers-track">
          {cutPoints.map((cp, idx) => (
            <div
              key={idx}
              className="cut-marker-item"
              style={{ left: `${cp.pct}%` }}
              title={`Punto di taglio a ${cp.meters} m`}
            >
              <div className="cut-marker-tick" />
              {cp.showLabel && (
                <>
                  <span className="cut-marker-icon" aria-hidden="true">
                    <OfficeScissorsVerticalIcon size={13} />
                  </span>
                  <span className="cut-marker-label">{cp.meters} m</span>
                </>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
