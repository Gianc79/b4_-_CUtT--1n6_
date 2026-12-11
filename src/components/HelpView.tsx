import React from 'react';
import { APP_NAME, APP_VERSION_LABEL } from '../utils/constants';

export const HelpView: React.FC = () => {
  return (
    <section className="page active" id="page-help">
      <div className="section-head">
        <div>
          <h2>Guida rapida</h2>
          <p>
            Panoramica operativa di {APP_NAME} ({APP_VERSION_LABEL}).
          </p>
        </div>
      </div>

      <div className="guide-list">
        <div className="guide-item">
          <div className="guide-num">1</div>
          <div>
            <h4>Compila Giacenza e Richiesta in modo rapido</h4>
            <p>
              Seleziona il diametro tra i 18 valori commerciali ammessi (da Ø 6 a Ø 40 mm),
              inserisci il numero di barre/pezzi (1 – 10.000) e la lunghezza in centimetri
              (1 – 1.200 cm). Premendo <strong>Invio</strong> sulla lunghezza, la nuova riga
              eredita il diametro e passa subito a <strong>Numero</strong> mantenendo attiva la
              tastiera; in <strong>Richiesta</strong> una barra di verifica ti avvisa in tempo reale
              se la Giacenza è sufficiente per ogni diametro.
            </p>
          </div>
        </div>

        <div className="guide-item">
          <div className="guide-num">2</div>
          <div>
            <h4>Incolla da Excel, importa file .xlsx o ordina</h4>
            <p>
              Puoi importare ed esportare fogli <strong>.xlsx</strong> separati per Giacenza e
              Richiesta, oppure usare il pulsante <strong>Incolla</strong> (o Ctrl+V in tabella)
              per copiare righe direttamente da Excel o Google Fogli scegliendo se accodarle o
              sostituire la tabella. Il pulsante <strong>Ordina</strong> consente fino a tre
              livelli di ordinamento combinati.
            </p>
          </div>
        </div>

        <div className="guide-item">
          <div className="guide-num">3</div>
          <div>
            <h4>Esegui l&apos;ottimizzazione (globale o per singolo Ø)</h4>
            <p>
              Apri <strong>Ottimizza</strong> (o la <strong>Vista Affiancata</strong> su PC) e
              premi <strong>Esegui ottimizzazione</strong>. Se è attivo un filtro diametro in
              Giacenza o Richiesta, l&apos;app lo segnala esplicitamente prima del calcolo. Il
              motore elabora ogni diametro separatamente massimizzando i pezzi evasi e
              riducendo lo sfrido; lo spessore di taglio della lama non è considerato.
            </p>
          </div>
        </div>

        <div className="guide-item">
          <div className="guide-num">4</div>
          <div>
            <h4>Gestione Piano di Taglio, Checklist Cantiere e Sfridi</h4>
            <p>
              Nel <strong>Piano Operativo di Taglio</strong> puoi filtrare per diametro o cercare
              un <strong>ID barra</strong>. Nei <strong>Diagrammi Visivi</strong> puoi spuntare le
              schede man mano che le barre vengono tagliate in officina. Le barre usate vengono
              scalate automaticamente dalla Giacenza (con possibilità di{' '}
              <strong>Annulla</strong>). Nella tabella <strong>Sfridi</strong> puoi usare la
              pre-selezione rapida (<strong>≥ 100 / 150 / 200 cm</strong>) per reintegrare in
              Giacenza solo gli spezzoni utili.
            </p>
          </div>
        </div>

        <div className="guide-item">
          <div className="guide-num">5</div>
          <div>
            <h4>Menu ⋮ (Backup JSON, Commessa, Tema) ed Esportazione</h4>
            <p>
              Dal menu <strong>⋮</strong> nella barra superiore accedi a <strong>Salva</strong>,{' '}
              <strong>Salva con nome</strong>, <strong>Apri file dati (.json)</strong>, al nome{' '}
              <strong>Commessa / Cantiere</strong> (riportato su PDF, PNG ed Excel) e al cambio{' '}
              <strong>Tema Chiaro / Scuro</strong>. Il pulsante <strong>Esci</strong> rimane
              sempre accessibile all&apos;estrema destra per una chiusura immediata.
            </p>
          </div>
        </div>

        <div className="guide-item">
          <div className="guide-num">6</div>
          <div>
            <h4>Criterio del motore di calcolo</h4>
            <p>
              Il motore usa una strategia deterministica a programmazione dinamica che minimizza
              lo sfrido a ogni iterazione: non garantisce il minimo assoluto globale in ogni caso
              combinatorio, ma privilegia l&apos;evasione massima con lo sfrido complessivo minore
              e il riutilizzo degli avanzi dello stesso diametro.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
