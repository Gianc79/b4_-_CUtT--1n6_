import React from 'react';
import { fmt, intFmt } from '../utils/math';
import { OfficeScissorsVerticalIcon } from './OfficeIcons';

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
}) => {
  const totalLength = Math.max(1, barUnits);

  // Calcolo punti di taglio effettivi lungo la barra (in cm e in percentuale)
  const cutPoints: Array<{ cm: number; meters: string; pct: number }> = [];
  let accumCm = 0;

  for (let i = 1; i <= cutCount; i++) {
    accumCm += cutLength;
    if (accumCm < totalLength) {
      cutPoints.push({
        cm: accumCm,
        meters: fmt(accumCm / 100),
        pct: (accumCm / totalLength) * 100,
      });
    }
  }

  // Se c'è recupero prima dello sfrido, il punto di separazione tra recupero e sfrido è un taglio
  if (recoveryUnits > 0 && accumCm + recoveryUnits < totalLength) {
    const recEndCm = accumCm + recoveryUnits;
    cutPoints.push({
      cm: recEndCm,
      meters: fmt(recEndCm / 100),
      pct: (recEndCm / totalLength) * 100,
    });
  }

  // Singoli pezzi di taglio
  const pieces = Array.from({ length: cutCount }, (_, idx) => ({
    id: idx,
    pct: (cutLength / totalLength) * 100,
    meters: fmt(cutLength / 100),
  }));

  const recoveryPct = (recoveryUnits / totalLength) * 100;
  const scrapPct = Math.max(0, 100 - ((cutLength * cutCount + recoveryUnits) / totalLength) * 100);

  return (
    <div className="cut-diagram-card-3d">
      {/* Numero delle barre posizionato nell'angolo in alto a destra come v1.29 */}
      <div
        className="diagram-card-barcount-badge"
        title={`${barCount} ${barCount === 1 ? 'barra' : 'barre'}`}
      >
        <span className="badge-count-num">{intFmt(barCount)}</span>
      </div>

      {/* Header con ID puro a sx, Diametro e Lunghezza barra (identico a v1.29) */}
      <div className="cut-diagram-header-v3">
        <div className="cut-badges-group-v3">
          {/* ID con prefisso ID n: verde per standard, azzurro per recupero */}
          <div
            className={`dia-badge-id-v132 ${isRecovery ? 'recovery' : 'origin'}`}
            title={isRecovery ? `Barra da recupero della barra ${barId}` : `Barra originaria ${barId}`}
          >
            ID {barId ?? 1}
          </div>

          {/* Riquadro Diametro */}
          <div className="dia-badge-box-v3">
            Ø {diameter} mm
          </div>

          {/* Riquadro Lunghezza barra */}
          <div className="bar-length-badge-box-v3">
            <span>Barra {fmt(barUnits / 100)} m</span>
          </div>
        </div>

        {/* Indicazioni riassuntive sopra la barra (solo in metri #,## m) */}
        <div className="cut-diagram-summary-v3">
          <span className="summary-indicator-v3 tag-cut-3d">
            Taglio: {cutCount > 1 ? `${cutCount}× ` : ''}{fmt(cutLength / 100)} m
          </span>
          {recoveryUnits > 0 && (
            <span className="summary-indicator-v3 tag-rec-3d">
              Recupero: {fmt(recoveryUnits / 100)} m
            </span>
          )}
          {scrapUnits > 0 && (
            <span className="summary-indicator-v3 tag-scrap-3d">
              Sfrido: {fmt(scrapUnits / 100)} m
            </span>
          )}
        </div>
      </div>

      {/* Barra con spigoli retti (border-radius: 0) ed EFFETTO 3D lucido/metallico */}
      <div className="cut-bar-container-3d">
        {/* Pezzi di taglio (Verde 3D con riflesso e separatori marcati) */}
        {pieces.map(piece => (
          <div
            key={piece.id}
            className="cut-segment-3d seg-cut-3d"
            style={{ width: `${piece.pct}%` }}
            title={`Taglio: ${piece.meters} m`}
          >
            <span className="seg-label-3d">{piece.meters} m</span>
          </div>
        ))}

        {/* Recupero (Blu 3D) */}
        {recoveryUnits > 0 && (
          <div
            className="cut-segment-3d seg-recovery-3d"
            style={{ width: `${recoveryPct}%` }}
            title={`Recupero: ${fmt(recoveryUnits / 100)} m`}
          >
            <span className="seg-label-3d">{fmt(recoveryUnits / 100)} m</span>
          </div>
        )}

        {/* Sfrido (Rosso 3D) */}
        {scrapUnits > 0 && (
          <div
            className="cut-segment-3d seg-scrap-3d"
            style={{ width: `${scrapPct}%` }}
            title={`Sfrido: ${fmt(scrapUnits / 100)} m`}
          >
            <span className="seg-label-3d">{fmt(scrapUnits / 100)} m</span>
          </div>
        )}
      </div>

      {/* Forbici orientate rigorosamente in VERTICALE sotto alla barra per ogni taglio */}
      <div className="cut-markers-track-v3">
        {cutPoints.map((cp, idx) => (
          <div
            key={idx}
            className="cut-marker-item-v3"
            style={{ left: `${cp.pct}%` }}
            title={`Punto di taglio a ${cp.meters} m`}
          >
            <div className="cut-marker-line-v3" />
            <div className="cut-marker-scissors-vertical" aria-hidden="true">
              {/* Forbice multi-colore Fluent con lame orientate verso l'alto verso la linea di taglio */}
              <OfficeScissorsVerticalIcon size={20} />
            </div>
            <span className="cut-marker-label-v3">{cp.meters} m</span>
          </div>
        ))}
      </div>
    </div>
  );
};
