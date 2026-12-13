import React from 'react';
import { APP_NAME, APP_VERSION_LABEL } from '../utils/constants';

export const HelpView: React.FC = () => {
  return (
    <section className="page active" id="page-help">
      <div className="section-head">
        <div>
          <h2>Guida rapida</h2>
          <p>
            Panoramica operativa di {APP_NAME} · Versione {APP_VERSION_LABEL.replace(/^v\.\s*/i, '')}.
          </p>
        </div>
      </div>

      <div className="guide-list">
        <div className="guide-item">
          <div className="guide-num">1</div>
          <div>
            <h4>Compila Giacenza e Richiesta in modo rapido</h4>
            <p>
              Inserisci il diametro tra i valori interi pari ammessi (da Ø 6 a Ø 40 mm),
              il numero di barre/pezzi (1 – 10.000) e la lunghezza in centimetri (1 – 1.200 cm).
              Premendo <strong>Invio</strong> la tastiera rimane attiva per tutta la sequenza:
              sull&apos;ultima riga la nuova voce eredita il diametro precedente con il campo
              selezionato pronto per conferma o modifica. In <strong>Richiesta</strong> una barra
              di verifica controlla in tempo reale la copertura della Giacenza.
            </p>
          </div>
        </div>

        <div className="guide-item">
          <div className="guide-num">2</div>
          <div>
            <h4>Importa ed esporta file Excel (.xlsx) o ordina</h4>
            <p>
              Puoi importare ed esportare fogli <strong>.xlsx</strong> separati per Giacenza e
              Richiesta: quando la tabella contiene già dati, puoi scegliere se{' '}
              <strong>Integrare</strong> (aggiungendo i nuovi record e sommando le quantità di
              uguale diametro e lunghezza) oppure <strong>Sostituire</strong> l&apos;elenco. Il
              pulsante <strong>Ordina</strong> offre scorciatoie rapide e fino a tre livelli
              combinati.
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
            <h4>Menu ⋮ (Backup JSON e Opzioni) ed Esportazione</h4>
            <p>
              Dal menu <strong>⋮</strong> nella barra superiore accedi alla gestione file dati
              (<strong>Salva</strong>, <strong>Salva con nome</strong>,{' '}
              <strong>Apri file dati .json</strong>) e alla sezione <strong>Opzioni</strong> con{' '}
              <strong>Commessa / Cantiere</strong> (riportato nel sottotitolo e su PDF, PNG ed
              Excel), <strong>Peso specifico acciaio</strong> (predefinito 7.850 kg/m³) e{' '}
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
