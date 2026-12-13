import { MasterRow, OperationalCut, OperationalRow } from '../types';
import { fmt, inputNumber, resultKey, round2, sanitizeSteelSpecificWeight } from './math';
import { DEFAULT_STEEL_SPECIFIC_WEIGHT } from './constants';

interface ZipEntry {
  name: string;
  data: Uint8Array;
}

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function encodeUtf8(str: string): Uint8Array {
  return new TextEncoder().encode(str);
}

function escapeXmlText(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
    .replace(/\n/g, '&#10;');
}

function getDosDateTime(date: Date): { dosTime: number; dosDate: number } {
  const year = Math.max(1980, date.getFullYear());
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const seconds = Math.floor(date.getSeconds() / 2);
  const dosTime = ((hours & 0x1f) << 11) | ((minutes & 0x3f) << 5) | (seconds & 0x1f);
  const dosDate = (((year - 1980) & 0x7f) << 9) | ((month & 0x0f) << 5) | (day & 0x1f);
  return { dosTime, dosDate };
}

/**
 * Crea un archivio ZIP standard (metodo STORE, UTF-8) compatibile con OOXML (.xlsx).
 */
function buildZip(entries: ZipEntry[], now: Date): Uint8Array<ArrayBuffer> {
  const { dosTime, dosDate } = getDosDateTime(now);
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = encodeUtf8(entry.name);
    const data = entry.data;
    const crc = crc32(data);
    const size = data.length;

    // Local file header (30 bytes + filename)
    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true); // Local file header signature
    lv.setUint16(4, 20, true); // Version needed to extract (2.0)
    lv.setUint16(6, 0x0800, true); // General purpose bit flag (UTF-8)
    lv.setUint16(8, 0, true); // Compression method: STORE
    lv.setUint16(10, dosTime, true);
    lv.setUint16(12, dosDate, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, size, true);
    lv.setUint32(22, size, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true); // Extra field length
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, data);

    // Central directory header (46 bytes + filename)
    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true); // Central directory signature
    cv.setUint16(4, 20, true); // Version made by
    cv.setUint16(6, 20, true); // Version needed
    cv.setUint16(8, 0x0800, true); // UTF-8 flag
    cv.setUint16(10, 0, true); // Compression: STORE
    cv.setUint16(12, dosTime, true);
    cv.setUint16(14, dosDate, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, size, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true); // Extra length
    cv.setUint16(32, 0, true); // Comment length
    cv.setUint16(34, 0, true); // Disk number start
    cv.setUint16(36, 0, true); // Internal file attributes
    cv.setUint32(38, 0, true); // External file attributes
    cv.setUint32(42, offset, true); // Relative offset of local header
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + size;
  }

  const centralStart = offset;
  let centralSize = 0;
  for (const part of centralParts) {
    centralSize += part.length;
  }

  // End of central directory record (22 bytes)
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true); // EOCD signature
  ev.setUint16(4, 0, true); // Number of this disk
  ev.setUint16(6, 0, true); // Disk where central directory starts
  ev.setUint16(8, entries.length, true); // Entries on this disk
  ev.setUint16(10, entries.length, true); // Total entries
  ev.setUint32(12, centralSize, true); // Size of central directory
  ev.setUint32(16, centralStart, true); // Offset of central directory
  ev.setUint16(20, 0, true); // Comment length

  const totalLength = centralStart + centralSize + eocd.length;
  const out = new Uint8Array(totalLength);
  let pos = 0;
  for (const part of localParts) {
    out.set(part, pos);
    pos += part.length;
  }
  for (const part of centralParts) {
    out.set(part, pos);
    pos += part.length;
  }
  out.set(eocd, pos);
  return out;
}

/**
 * Formatta la data di esportazione nel formato "ggmmaa".
 */
export function formatTableDateStamp(date = new Date()): string {
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yy = String(date.getFullYear() % 100).padStart(2, '0');
  return `${dd}${mm}${yy}`;
}

const HEADERS = [
  'Diametro\n[mm]',
  'Numero\n[nr]',
  'Lunghezza\n[cm]',
  'Peso\n[kg]',
] as const;

/**
 * Costruisce un file .xlsx conforme OOXML contenente una vera Tabella Excel formattata:
 * - Nome Tabella: "Giacenza_ggmmaa" oppure "Richiesta_ggmmaa"
 * - Intestazioni su 2 righe centrate H/V, sfondo blu, font Calibri 12 bianco
 * - Larghezza colonne 12, altezza riga intestazione 30, altezza righe corpo 15
 * - Corpo in Calibri 11 centrato H/V, righe alternate bianco/azzurro
 * - Formati numerici: Diametro (0), Numero (#,##0), Lunghezza (#,##0), Peso (#,##0.00)
 * - 4ª colonna Peso [kg] con formula Excel basata su peso specifico 7.850 kg/m³
 */
export function buildMasterTableXlsx(
  validRows: MasterRow[],
  labelName: 'giacenza' | 'richiesta',
  steelSpecificWeight = DEFAULT_STEEL_SPECIFIC_WEIGHT,
  exportDate = new Date()
): Uint8Array<ArrayBuffer> {
  const specificWeight = sanitizeSteelSpecificWeight(steelSpecificWeight);
  const sheetName = labelName === 'giacenza' ? 'Giacenza' : 'Richiesta';
  const tableName = `${sheetName}_${formatTableDateStamp(exportDate)}`;
  const lastDataRow = validRows.length + 1;
  const totalRow = lastDataRow + 1;
  const autoFilterRef = `A1:D${lastDataRow}`;
  const tableRef = `A1:D${totalRow}`;

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
  <Override PartName="/xl/tables/table1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.table+xml"/>
</Types>`;

  const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

  const workbookXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    <sheet name="${sheetName}" sheetId="1" r:id="rId1"/>
  </sheets>
  <calcPr calcId="191029" fullCalcOnLoad="1"/>
</workbook>`;

  const workbookRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

  /*
   * Mappa stili cellXfs:
   * 0: Default (Calibri 11)
   * 1: Intestazione Tabella (Calibri 12 bold bianco #FFFFFF su sfondo blu bottom-nav #0F2942, centrato H/V, wrapText)
   * 2: Corpo riga bianca - Diametro (numFmtId=1 -> "0", Calibri 11, centrato H/V, sfondo bianco #FFFFFF)
   * 3: Corpo riga bianca - Numero/Lunghezza (numFmtId=3 -> "#,##0", Calibri 11, centrato H/V, sfondo bianco)
   * 4: Corpo riga bianca - Peso (numFmtId=4 -> "#,##0.00", Calibri 11, centrato H/V, sfondo bianco)
   * 5: Corpo riga azzurra - Diametro (numFmtId=1 -> "0", Calibri 11, centrato H/V, sfondo azzurro #DCEEFF)
   * 6: Corpo riga azzurra - Numero/Lunghezza (numFmtId=3 -> "#,##0", Calibri 11, centrato H/V, sfondo azzurro)
   * 7: Corpo riga azzurra - Peso (numFmtId=4 -> "#,##0.00", Calibri 11, centrato H/V, sfondo azzurro)
   * 8: Riga Totale - Testo/vuoto (Calibri 11 bold, centrato H/V, sfondo #EDF5FC)
   * 9: Riga Totale - Intero semplice (numFmtId=1 -> "0", Calibri 11 bold, centrato H/V)
   * 10: Riga Totale - Intero con separatore migliaia (numFmtId=3 -> "#,##0", Calibri 11 bold, centrato H/V)
   * 11: Riga Totale - Decimale 2 cifre con separatore (numFmtId=4 -> "#,##0.00", Calibri 11 bold, centrato H/V)
   */
  const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="3">
    <font>
      <sz val="11"/>
      <color rgb="FF0F172A"/>
      <name val="Calibri"/>
      <family val="2"/>
    </font>
    <font>
      <b/>
      <sz val="12"/>
      <color rgb="FFFFFFFF"/>
      <name val="Calibri"/>
      <family val="2"/>
    </font>
    <font>
      <b/>
      <sz val="11"/>
      <color rgb="FF0F172A"/>
      <name val="Calibri"/>
      <family val="2"/>
    </font>
  </fonts>
  <fills count="6">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill>
      <patternFill patternType="solid">
        <fgColor rgb="FF0F2942"/>
        <bgColor indexed="64"/>
      </patternFill>
    </fill>
    <fill>
      <patternFill patternType="solid">
        <fgColor rgb="FFFFFFFF"/>
        <bgColor indexed="64"/>
      </patternFill>
    </fill>
    <fill>
      <patternFill patternType="solid">
        <fgColor rgb="FFDCEEFF"/>
        <bgColor indexed="64"/>
      </patternFill>
    </fill>
    <fill>
      <patternFill patternType="solid">
        <fgColor rgb="FFEDF5FC"/>
        <bgColor indexed="64"/>
      </patternFill>
    </fill>
  </fills>
  <borders count="4">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border>
      <left style="thin"><color rgb="FF153A5E"/></left>
      <right style="thin"><color rgb="FF153A5E"/></right>
      <top style="thin"><color rgb="FF153A5E"/></top>
      <bottom style="thin"><color rgb="FF153A5E"/></bottom>
      <diagonal/>
    </border>
    <border>
      <left style="thin"><color rgb="FFBFDBFE"/></left>
      <right style="thin"><color rgb="FFBFDBFE"/></right>
      <top style="thin"><color rgb="FFBFDBFE"/></top>
      <bottom style="thin"><color rgb="FFBFDBFE"/></bottom>
      <diagonal/>
    </border>
    <border>
      <left style="thin"><color rgb="FF93C5FD"/></left>
      <right style="thin"><color rgb="FF93C5FD"/></right>
      <top style="medium"><color rgb="FF0F2942"/></top>
      <bottom style="thin"><color rgb="FF93C5FD"/></bottom>
      <diagonal/>
    </border>
  </borders>
  <cellStyleXfs count="1">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>
  </cellStyleXfs>
  <cellXfs count="12">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="center" vertical="center" wrapText="1"/>
    </xf>
    <xf numFmtId="1" fontId="0" fillId="3" borderId="2" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="center" vertical="center"/>
    </xf>
    <xf numFmtId="3" fontId="0" fillId="3" borderId="2" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="center" vertical="center"/>
    </xf>
    <xf numFmtId="4" fontId="0" fillId="3" borderId="2" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="center" vertical="center"/>
    </xf>
    <xf numFmtId="1" fontId="0" fillId="4" borderId="2" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="center" vertical="center"/>
    </xf>
    <xf numFmtId="3" fontId="0" fillId="4" borderId="2" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="center" vertical="center"/>
    </xf>
    <xf numFmtId="4" fontId="0" fillId="4" borderId="2" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="center" vertical="center"/>
    </xf>
    <xf numFmtId="0" fontId="2" fillId="5" borderId="3" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="center" vertical="center"/>
    </xf>
    <xf numFmtId="1" fontId="2" fillId="5" borderId="3" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="center" vertical="center"/>
    </xf>
    <xf numFmtId="3" fontId="2" fillId="5" borderId="3" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="center" vertical="center"/>
    </xf>
    <xf numFmtId="4" fontId="2" fillId="5" borderId="3" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="center" vertical="center"/>
    </xf>
  </cellXfs>
  <cellStyles count="1">
    <cellStyle name="Normal" xfId="0" builtinId="0"/>
  </cellStyles>
</styleSheet>`;

  const colLetters = ['A', 'B', 'C', 'D'] as const;
  const headerCells = HEADERS.map((text, idx) => {
    const ref = `${colLetters[idx]}1`;
    return `<c r="${ref}" t="inlineStr" s="1"><is><t xml:space="preserve">${escapeXmlText(text)}</t></is></c>`;
  }).join('');

  const rowsXmlParts: string[] = [
    `<row r="1" ht="30" customHeight="1">${headerCells}</row>`,
  ];

  let totalQty = 0;
  let totalLengthCm = 0;
  let totalWeightKg = 0;

  for (let i = 0; i < validRows.length; i++) {
    const r = validRows[i];
    const excelRow = i + 2;
    const d = inputNumber(r.diameter)!;
    const q = inputNumber(r.qty)!;
    const l = inputNumber(r.length)!;
    const isAltRow = i % 2 === 1;
    const diaStyle = isAltRow ? 5 : 2;
    const intSepStyle = isAltRow ? 6 : 3;
    const weightStyle = isAltRow ? 7 : 4;

    const formula = `PI()*(A${excelRow}/2000)^2*${specificWeight}*B${excelRow}*(C${excelRow}/100)`;
    const cachedWeight =
      Math.PI * Math.pow(d / 2000, 2) * specificWeight * q * (l / 100);

    totalQty += q;
    totalLengthCm += q * l;
    totalWeightKg += cachedWeight;

    rowsXmlParts.push(
      `<row r="${excelRow}" ht="15" customHeight="1">` +
        `<c r="A${excelRow}" s="${diaStyle}"><v>${d}</v></c>` +
        `<c r="B${excelRow}" s="${intSepStyle}"><v>${q}</v></c>` +
        `<c r="C${excelRow}" s="${intSepStyle}"><v>${l}</v></c>` +
        `<c r="D${excelRow}" s="${weightStyle}"><f>${formula}</f><v>${cachedWeight}</v></c>` +
      `</row>`
    );
  }

  const visibleQtyExpr = `SUBTOTAL(109,OFFSET(B2,ROW(B2:B${lastDataRow})-MIN(ROW(B2:B${lastDataRow})),0))`;
  const totalQtyFormula = `SUBTOTAL(109,B2:B${lastDataRow})`;
  const totalLenFormula = `SUMPRODUCT(${visibleQtyExpr},C2:C${lastDataRow})`;
  const totalWeightFormula = `SUBTOTAL(109,D2:D${lastDataRow})`;

  rowsXmlParts.push(
    `<row r="${totalRow}" ht="18" customHeight="1">` +
      `<c r="A${totalRow}" t="inlineStr" s="8"><is><t>Totale</t></is></c>` +
      `<c r="B${totalRow}" s="10"><f>${totalQtyFormula}</f><v>${totalQty}</v></c>` +
      `<c r="C${totalRow}" s="10"><f>${totalLenFormula}</f><v>${totalLengthCm}</v></c>` +
      `<c r="D${totalRow}" s="11"><f>${totalWeightFormula}</f><v>${totalWeightKg}</v></c>` +
    `</row>`
  );

  // In OOXML width = 12 + 0.7109375 così Excel visualizza larghezza colonna esattamente pari a 12
  const sheetXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <dimension ref="${tableRef}"/>
  <sheetViews>
    <sheetView tabSelected="1" workbookViewId="0"/>
  </sheetViews>
  <sheetFormatPr defaultRowHeight="15"/>
  <cols>
    <col min="1" max="4" width="12.7109375" customWidth="1"/>
  </cols>
  <sheetData>
    ${rowsXmlParts.join('\n    ')}
  </sheetData>
  <tableParts count="1">
    <tablePart r:id="rId1"/>
  </tableParts>
</worksheet>`;

  const sheetRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/table" Target="../tables/table1.xml"/>
</Relationships>`;

  const tableColumnsXml = [
    `<tableColumn id="1" name="${escapeXmlText(HEADERS[0])}" totalsRowLabel="Totale"/>`,
    `<tableColumn id="2" name="${escapeXmlText(HEADERS[1])}" totalsRowFunction="custom"><totalsRowFormula>${totalQtyFormula}</totalsRowFormula></tableColumn>`,
    `<tableColumn id="3" name="${escapeXmlText(HEADERS[2])}" totalsRowFunction="custom"><totalsRowFormula>${totalLenFormula}</totalsRowFormula></tableColumn>`,
    `<tableColumn id="4" name="${escapeXmlText(HEADERS[3])}" totalsRowFunction="custom"><totalsRowFormula>${totalWeightFormula}</totalsRowFormula></tableColumn>`,
  ].join('\n    ');

  const tableXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<table xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" id="1" name="${tableName}" displayName="${tableName}" ref="${tableRef}" totalsRowCount="1" totalsRowShown="1">
  <autoFilter ref="${autoFilterRef}"/>
  <tableColumns count="4">
    ${tableColumnsXml}
  </tableColumns>
  <tableStyleInfo name="TableStyleMedium2" showFirstColumn="0" showLastColumn="0" showRowStripes="1" showColumnStripes="0"/>
</table>`;

  return buildZip(
    [
      { name: '[Content_Types].xml', data: encodeUtf8(contentTypesXml) },
      { name: '_rels/.rels', data: encodeUtf8(rootRelsXml) },
      { name: 'xl/workbook.xml', data: encodeUtf8(workbookXml) },
      { name: 'xl/_rels/workbook.xml.rels', data: encodeUtf8(workbookRelsXml) },
      { name: 'xl/styles.xml', data: encodeUtf8(stylesXml) },
      { name: 'xl/worksheets/sheet1.xml', data: encodeUtf8(sheetXml) },
      { name: 'xl/worksheets/_rels/sheet1.xml.rels', data: encodeUtf8(sheetRelsXml) },
      { name: 'xl/tables/table1.xml', data: encodeUtf8(tableXml) },
    ],
    exportDate
  );
}

/**
 * Converte un indice di colonna base 0 in riferimento lettera Excel (0 -> A, 25 -> Z, 26 -> AA).
 */
function colIndexToLetter(colIdx0: number): string {
  let n = colIdx0 + 1;
  let letters = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    letters = String.fromCharCode(65 + rem) + letters;
    n = Math.floor((n - 1) / 26);
  }
  return letters;
}

/**
 * Costruisce un file .xlsx conforme OOXML contenente la Tabella Excel formattata del Piano di Taglio:
 * - Nome Tabella: "PianoTaglio_ggmmaa"
 * - Intestazioni alte 30 su 2 righe, centrate H/V, wrapText, sfondo blu, font Calibri 12 bold bianco
 * - Corpo su 1 riga alta 15, centrato H/V, righe alternate, font Calibri 11
 * - Larghezza colonne 12
 * - Formati numerici: interi per ID, Ø, N. barre e colonne tagli; decimali (#,##0.00) per Barra, Recupero, Scarto e Peso
 * - Colonna Peso [kg] aggiunta all'estrema destra come campo calcolato tramite formula Excel
 */
export function buildCuttingPlanTableXlsx(
  operations: OperationalRow[],
  cuts: OperationalCut[],
  projectName?: string,
  steelSpecificWeight = DEFAULT_STEEL_SPECIFIC_WEIGHT,
  exportDate = new Date()
): Uint8Array<ArrayBuffer> {
  const specificWeight = sanitizeSteelSpecificWeight(steelSpecificWeight);
  const rawSheetTitle = projectName?.trim()
    ? `Piano ${projectName.trim()}`
    : 'Piano di taglio';
  const sheetName =
    rawSheetTitle.replace(/[\\/*?:[\]]/g, ' ').trim().slice(0, 31) || 'Piano di taglio';
  const tableName = `PianoTaglio_${formatTableDateStamp(exportDate)}`;

  // Costruisce le intestazioni (garantendo nomi colonna univoci per lo standard OOXML Table)
  const usedHeaderNames = new Set<string>();
  const ensureUniqueHeader = (label: string): string => {
    let candidate = label;
    let suffix = 2;
    while (usedHeaderNames.has(candidate.toLowerCase())) {
      candidate = `${label} (${suffix++})`;
    }
    usedHeaderNames.add(candidate.toLowerCase());
    return candidate;
  };

  const headers: string[] = [
    ensureUniqueHeader('ID\n[n]'),
    ensureUniqueHeader('Ø\n[mm]'),
    ensureUniqueHeader('N. barre\n[nr]'),
    ensureUniqueHeader('Barra\n[m]'),
    ensureUniqueHeader('Recupero\n[m]'),
    ensureUniqueHeader('Scarto\n[m]'),
    ...cuts.map(d => ensureUniqueHeader(`${fmt(d.length / 100)} m\nØ ${d.diameter}`)),
    ensureUniqueHeader('Peso\n[kg]'),
  ];

  const totalCols = headers.length;
  const lastColLetter = colIndexToLetter(totalCols - 1);
  const lastDataRow = operations.length + 1;
  const totalRow = lastDataRow + 1;
  const autoFilterRef = `A1:${lastColLetter}${lastDataRow}`;
  const tableRef = `A1:${lastColLetter}${totalRow}`;

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
  <Override PartName="/xl/tables/table1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.table+xml"/>
</Types>`;

  const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

  const workbookXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    <sheet name="${escapeXmlText(sheetName)}" sheetId="1" r:id="rId1"/>
  </sheets>
  <calcPr calcId="191029" fullCalcOnLoad="1"/>
</workbook>`;

  const workbookRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

  /*
   * Mappa stili cellXfs:
   * 0: Default (Calibri 11)
   * 1: Intestazione Tabella (Calibri 12 bold bianco #FFFFFF su sfondo blu bottom-nav #0F2942, centrato H/V, wrapText)
   * 2: Corpo riga bianca - Intero semplice (numFmtId=1 -> "0", Calibri 11, centrato H/V)
   * 3: Corpo riga bianca - Intero con separatore migliaia (numFmtId=3 -> "#,##0", Calibri 11, centrato H/V)
   * 4: Corpo riga bianca - Decimale 2 cifre con separatore (numFmtId=4 -> "#,##0.00", Calibri 11, centrato H/V)
   * 5: Corpo riga azzurra - Intero semplice (numFmtId=1 -> "0", Calibri 11, centrato H/V)
   * 6: Corpo riga azzurra - Intero con separatore migliaia (numFmtId=3 -> "#,##0", Calibri 11, centrato H/V)
   * 7: Corpo riga azzurra - Decimale 2 cifre con separatore (numFmtId=4 -> "#,##0.00", Calibri 11, centrato H/V)
   * 8: Riga Totale - Testo/vuoto (Calibri 11 bold, centrato H/V, sfondo #EDF5FC)
   * 9: Riga Totale - Intero semplice (numFmtId=1 -> "0", Calibri 11 bold, centrato H/V)
   * 10: Riga Totale - Intero con separatore migliaia (numFmtId=3 -> "#,##0", Calibri 11 bold, centrato H/V)
   * 11: Riga Totale - Decimale 2 cifre con separatore (numFmtId=4 -> "#,##0.00", Calibri 11 bold, centrato H/V)
   */
  const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="3">
    <font>
      <sz val="11"/>
      <color rgb="FF0F172A"/>
      <name val="Calibri"/>
      <family val="2"/>
    </font>
    <font>
      <b/>
      <sz val="12"/>
      <color rgb="FFFFFFFF"/>
      <name val="Calibri"/>
      <family val="2"/>
    </font>
    <font>
      <b/>
      <sz val="11"/>
      <color rgb="FF0F172A"/>
      <name val="Calibri"/>
      <family val="2"/>
    </font>
  </fonts>
  <fills count="6">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill>
      <patternFill patternType="solid">
        <fgColor rgb="FF0F2942"/>
        <bgColor indexed="64"/>
      </patternFill>
    </fill>
    <fill>
      <patternFill patternType="solid">
        <fgColor rgb="FFFFFFFF"/>
        <bgColor indexed="64"/>
      </patternFill>
    </fill>
    <fill>
      <patternFill patternType="solid">
        <fgColor rgb="FFDCEEFF"/>
        <bgColor indexed="64"/>
      </patternFill>
    </fill>
    <fill>
      <patternFill patternType="solid">
        <fgColor rgb="FFEDF5FC"/>
        <bgColor indexed="64"/>
      </patternFill>
    </fill>
  </fills>
  <borders count="4">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border>
      <left style="thin"><color rgb="FF153A5E"/></left>
      <right style="thin"><color rgb="FF153A5E"/></right>
      <top style="thin"><color rgb="FF153A5E"/></top>
      <bottom style="thin"><color rgb="FF153A5E"/></bottom>
      <diagonal/>
    </border>
    <border>
      <left style="thin"><color rgb="FFBFDBFE"/></left>
      <right style="thin"><color rgb="FFBFDBFE"/></right>
      <top style="thin"><color rgb="FFBFDBFE"/></top>
      <bottom style="thin"><color rgb="FFBFDBFE"/></bottom>
      <diagonal/>
    </border>
    <border>
      <left style="thin"><color rgb="FF93C5FD"/></left>
      <right style="thin"><color rgb="FF93C5FD"/></right>
      <top style="medium"><color rgb="FF0F2942"/></top>
      <bottom style="thin"><color rgb="FF93C5FD"/></bottom>
      <diagonal/>
    </border>
  </borders>
  <cellStyleXfs count="1">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>
  </cellStyleXfs>
  <cellXfs count="12">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="center" vertical="center" wrapText="1"/>
    </xf>
    <xf numFmtId="1" fontId="0" fillId="3" borderId="2" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="center" vertical="center"/>
    </xf>
    <xf numFmtId="3" fontId="0" fillId="3" borderId="2" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="center" vertical="center"/>
    </xf>
    <xf numFmtId="4" fontId="0" fillId="3" borderId="2" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="center" vertical="center"/>
    </xf>
    <xf numFmtId="1" fontId="0" fillId="4" borderId="2" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="center" vertical="center"/>
    </xf>
    <xf numFmtId="3" fontId="0" fillId="4" borderId="2" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="center" vertical="center"/>
    </xf>
    <xf numFmtId="4" fontId="0" fillId="4" borderId="2" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="center" vertical="center"/>
    </xf>
    <xf numFmtId="0" fontId="2" fillId="5" borderId="3" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="center" vertical="center"/>
    </xf>
    <xf numFmtId="1" fontId="2" fillId="5" borderId="3" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="center" vertical="center"/>
    </xf>
    <xf numFmtId="3" fontId="2" fillId="5" borderId="3" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="center" vertical="center"/>
    </xf>
    <xf numFmtId="4" fontId="2" fillId="5" borderId="3" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="center" vertical="center"/>
    </xf>
  </cellXfs>
  <cellStyles count="1">
    <cellStyle name="Normal" xfId="0" builtinId="0"/>
  </cellStyles>
</styleSheet>`;

  const headerCells = headers
    .map((text, idx) => {
      const ref = `${colIndexToLetter(idx)}1`;
      return `<c r="${ref}" t="inlineStr" s="1"><is><t xml:space="preserve">${escapeXmlText(text)}</t></is></c>`;
    })
    .join('');

  const rowsXmlParts: string[] = [
    `<row r="1" ht="30" customHeight="1">${headerCells}</row>`,
  ];

  const seenBarIds = new Set<number>();
  let hasRecoveryRows = false;
  let totalUsedBars = 0;
  let totalUsedMeters = 0;
  let totalScrapMeters = 0;
  let totalWeightKg = 0;
  const cutTotals = new Array<number>(cuts.length).fill(0);

  for (let i = 0; i < operations.length; i++) {
    const op = operations[i];
    const excelRow = i + 2;
    const isAltRow = i % 2 === 1;
    const intPlainStyle = isAltRow ? 5 : 2;
    const intSepStyle = isAltRow ? 6 : 3;
    const decStyle = isAltRow ? 7 : 4;

    const barCountInt = Math.round(op.barCount);
    const barM = round2(op.barUnits / 100);
    const recM = round2(op.recoveryUnits / 100);
    const scrapM = round2(op.scrapUnits / 100);

    if (op.isRecovery) hasRecoveryRows = true;
    const barIdInt = Math.round(op.barId);
    if (!seenBarIds.has(barIdInt)) {
      seenBarIds.add(barIdInt);
      totalUsedBars += barCountInt;
    }
    totalUsedMeters += barCountInt * (barM - recM);
    totalScrapMeters += barCountInt * scrapM;

    // Formula Peso [kg] basata su Ø (col B), N. barre (col C), Barra (col D) e Recupero (col E)
    // (Barra - Recupero) evita il doppio conteggio degli spezzoni recuperati nelle righe successive
    const weightFormula = `PI()*(B${excelRow}/2000)^2*${specificWeight}*C${excelRow}*(D${excelRow}-E${excelRow})`;
    const cachedWeight =
      Math.PI *
      Math.pow(op.diameter / 2000, 2) *
      specificWeight *
      barCountInt *
      (barM - recM);
    totalWeightKg += cachedWeight;

    const cutCellsXml = cuts
      .map((d, cIdx) => {
        const colLetter = colIndexToLetter(6 + cIdx);
        const val = op.cutKey === resultKey(d.diameter, d.length) ? Math.round(op.cutCount) : 0;
        cutTotals[cIdx] += barCountInt * val;
        return `<c r="${colLetter}${excelRow}" s="${intSepStyle}"><v>${val}</v></c>`;
      })
      .join('');

    rowsXmlParts.push(
      `<row r="${excelRow}" ht="15" customHeight="1">` +
        `<c r="A${excelRow}" s="${intPlainStyle}"><v>${barIdInt}</v></c>` +
        `<c r="B${excelRow}" s="${intPlainStyle}"><v>${Math.round(op.diameter)}</v></c>` +
        `<c r="C${excelRow}" s="${intSepStyle}"><v>${barCountInt}</v></c>` +
        `<c r="D${excelRow}" s="${decStyle}"><v>${barM}</v></c>` +
        `<c r="E${excelRow}" s="${decStyle}"><v>${recM}</v></c>` +
        `<c r="F${excelRow}" s="${decStyle}"><v>${scrapM}</v></c>` +
        cutCellsXml +
        `<c r="${lastColLetter}${excelRow}" s="${decStyle}"><f>${weightFormula}</f><v>${cachedWeight}</v></c>` +
      `</row>`
    );
  }

  const visibleBarsExpr = `SUBTOTAL(109,OFFSET(C2,ROW(C2:C${lastDataRow})-MIN(ROW(C2:C${lastDataRow})),0))`;
  const totalBarsFormula = !hasRecoveryRows
    ? `SUBTOTAL(109,C2:C${lastDataRow})`
    : `SUMPRODUCT(${visibleBarsExpr},1/COUNTIF(A2:A${lastDataRow},A2:A${lastDataRow}))`;
  const totalMetersFormula = `SUMPRODUCT(${visibleBarsExpr},D2:D${lastDataRow})-SUMPRODUCT(${visibleBarsExpr},E2:E${lastDataRow})`;
  const totalScrapFormula = `SUMPRODUCT(${visibleBarsExpr},F2:F${lastDataRow})`;
  const totalWeightFormula = `SUBTOTAL(109,${lastColLetter}2:${lastColLetter}${lastDataRow})`;

  const totalCutCellsXml = cuts
    .map((_, cIdx) => {
      const colLetter = colIndexToLetter(6 + cIdx);
      const cutFormula = `SUMPRODUCT(${visibleBarsExpr},${colLetter}2:${colLetter}${lastDataRow})`;
      return `<c r="${colLetter}${totalRow}" s="10"><f>${cutFormula}</f><v>${cutTotals[cIdx]}</v></c>`;
    })
    .join('');

  const totalBarsCellXml = `<c r="C${totalRow}" s="10"><f>${totalBarsFormula}</f><v>${totalUsedBars}</v></c>`;

  rowsXmlParts.push(
    `<row r="${totalRow}" ht="18" customHeight="1">` +
      `<c r="A${totalRow}" s="8"/>` +
      `<c r="B${totalRow}" t="inlineStr" s="8"><is><t>Totale</t></is></c>` +
      totalBarsCellXml +
      `<c r="D${totalRow}" s="11"><f>${totalMetersFormula}</f><v>${round2(totalUsedMeters)}</v></c>` +
      `<c r="E${totalRow}" t="inlineStr" s="8"><is><t>—</t></is></c>` +
      `<c r="F${totalRow}" s="11"><f>${totalScrapFormula}</f><v>${round2(totalScrapMeters)}</v></c>` +
      totalCutCellsXml +
      `<c r="${lastColLetter}${totalRow}" s="11"><f>${totalWeightFormula}</f><v>${totalWeightKg}</v></c>` +
    `</row>`
  );

  // In OOXML width = 12 + 0.7109375 così Excel visualizza larghezza colonna esattamente pari a 12
  const sheetXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <dimension ref="${tableRef}"/>
  <sheetViews>
    <sheetView tabSelected="1" workbookViewId="0"/>
  </sheetViews>
  <sheetFormatPr defaultRowHeight="15"/>
  <cols>
    <col min="1" max="${totalCols}" width="12.7109375" customWidth="1"/>
  </cols>
  <sheetData>
    ${rowsXmlParts.join('\n    ')}
  </sheetData>
  <tableParts count="1">
    <tablePart r:id="rId1"/>
  </tableParts>
</worksheet>`;

  const sheetRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/table" Target="../tables/table1.xml"/>
</Relationships>`;

  const tableColumnsXml = headers
    .map((header, idx) => {
      const id = idx + 1;
      const escapedName = escapeXmlText(header);
      if (idx === 0) {
        return `<tableColumn id="${id}" name="${escapedName}"/>`;
      }
      if (idx === 1) {
        return `<tableColumn id="${id}" name="${escapedName}" totalsRowLabel="Totale"/>`;
      }
      if (idx === 2) {
        return `<tableColumn id="${id}" name="${escapedName}" totalsRowFunction="custom"><totalsRowFormula>${totalBarsFormula}</totalsRowFormula></tableColumn>`;
      }
      if (idx === 3) {
        return `<tableColumn id="${id}" name="${escapedName}" totalsRowFunction="custom"><totalsRowFormula>${totalMetersFormula}</totalsRowFormula></tableColumn>`;
      }
      if (idx === 4) {
        return `<tableColumn id="${id}" name="${escapedName}" totalsRowLabel="—"/>`;
      }
      if (idx === 5) {
        return `<tableColumn id="${id}" name="${escapedName}" totalsRowFunction="custom"><totalsRowFormula>${totalScrapFormula}</totalsRowFormula></tableColumn>`;
      }
      if (idx === totalCols - 1) {
        return `<tableColumn id="${id}" name="${escapedName}" totalsRowFunction="custom"><totalsRowFormula>${totalWeightFormula}</totalsRowFormula></tableColumn>`;
      }
      const colLetter = colIndexToLetter(idx);
      const cutFormula = `SUMPRODUCT(${visibleBarsExpr},${colLetter}2:${colLetter}${lastDataRow})`;
      return `<tableColumn id="${id}" name="${escapedName}" totalsRowFunction="custom"><totalsRowFormula>${cutFormula}</totalsRowFormula></tableColumn>`;
    })
    .join('\n    ');

  const tableXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<table xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" id="1" name="${tableName}" displayName="${tableName}" ref="${tableRef}" totalsRowCount="1" totalsRowShown="1">
  <autoFilter ref="${autoFilterRef}"/>
  <tableColumns count="${totalCols}">
    ${tableColumnsXml}
  </tableColumns>
  <tableStyleInfo name="TableStyleMedium2" showFirstColumn="0" showLastColumn="0" showRowStripes="1" showColumnStripes="0"/>
</table>`;

  return buildZip(
    [
      { name: '[Content_Types].xml', data: encodeUtf8(contentTypesXml) },
      { name: '_rels/.rels', data: encodeUtf8(rootRelsXml) },
      { name: 'xl/workbook.xml', data: encodeUtf8(workbookXml) },
      { name: 'xl/_rels/workbook.xml.rels', data: encodeUtf8(workbookRelsXml) },
      { name: 'xl/styles.xml', data: encodeUtf8(stylesXml) },
      { name: 'xl/worksheets/sheet1.xml', data: encodeUtf8(sheetXml) },
      { name: 'xl/worksheets/_rels/sheet1.xml.rels', data: encodeUtf8(sheetRelsXml) },
      { name: 'xl/tables/table1.xml', data: encodeUtf8(tableXml) },
    ],
    exportDate
  );
}
