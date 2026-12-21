// El cableado del laboratorio de bytes (ZlibLab.astro): lee el texto, arma el flujo, deja
// cambiar bits y pinta cada paso. No calcula nada: las cuentas y los textos salen de
// src/lib/zlib-*.ts, que tienen tests.
import { toLocale, translator } from '../lib/locale';
import { decode, decodeReport, type DecodeFailure, type DecodeReport } from '../lib/zlib-decode';
import { sameBytes, storedStream, toHex, type HeaderChecks } from '../lib/zlib-format';
import { checkClauses, decodeLines, flipBits, headerSums, stepStates, toggled, zoneOf, type StepState, type StepStates, type Zone } from '../lib/zlib-lab';
import { canCompress, deflate } from '../lib/zlib-streams';
import { bodyText, checksumText, clauseDetails, decodedText, plural, resultText, sizesText, summaryText } from '../lib/zlib-words';

const locale = toLocale(document.documentElement.lang);
const t = translator(locale);

type Mode = 'deflate' | 'stored';

/** Lo que el laboratorio tiene armado: el texto en bytes, el flujo tal como salió y los bytes que el lector cambió. */
interface LabState {
  readonly data: Uint8Array;
  readonly original: Uint8Array;
  readonly flipped: ReadonlySet<number>;
}

const SYMBOL: Record<StepState, string> = { ok: '✓', bad: '✗', skipped: '–' };
const WORD: Record<StepState, string> = { ok: t('pasa', 'passes'), bad: t('falla', 'fails'), skipped: t('no se llega', 'not reached') };
const STEPS = ['header', 'body', 'checksum', 'result'] as const;
const ZONE_STEP: Record<Zone, 'header' | 'body' | 'checksum'> = { header: 'header', body: 'body', trailer: 'checksum' };
const ZONE_NAME: Record<Zone, string> = { header: t('Encabezado', 'Header'), body: t('Cuerpo', 'Body'), trailer: 'Checksum' };
/** La línea de `is_header` que tiene las cuatro condiciones, en el fragmento registrado. */
const CONDITIONS_LINE = 5;

function find<T extends HTMLElement = HTMLElement>(root: ParentNode, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (!element) throw new Error(`Al laboratorio de bytes le falta ${selector}`);
  return element;
}

function setState(element: HTMLElement, state: StepState): void {
  element.dataset.state = state;
  const symbol = element.querySelector<HTMLElement>(':scope > .state, :scope > .head > .state');
  if (symbol) symbol.textContent = SYMBOL[state];
  const word = element.querySelector<HTMLElement>(':scope > .head > [data-out="state-word"]');
  if (word) word.textContent = `: ${WORD[state]}`;
}

/** Enciende las líneas de `decode` hasta donde llega, y marca la que devuelve None. */
function lightLines(lab: HTMLElement, failedAt: DecodeFailure | null): void {
  const lit = decodeLines(failedAt);
  for (const line of lab.querySelectorAll<HTMLElement>('.decode .line')) {
    const number = Number(line.dataset.line);
    line.classList.toggle('is-on', lit.on.includes(number));
    line.classList.toggle('is-bad', lit.bad === number);
  }
  // A is_header se la llama si el flujo tiene sus 2 bytes: se enciende si dio true y se marca si dio false.
  const conditions = find(lab, `.is-header .line[data-line="${CONDITIONS_LINE}"]`);
  conditions.classList.toggle('is-on', failedAt !== 'too-short' && failedAt !== 'header');
  conditions.classList.toggle('is-bad', failedAt === 'header');
}

/** Las cuatro condiciones del encabezado, cada una con el número que da su cuenta. */
function renderHeader(lab: HTMLElement, stream: Uint8Array, header: HeaderChecks | null): void {
  if (!header) return; // con menos de 2 bytes no hay cuentas que mostrar
  const sums = headerSums(stream[0], stream[1]);
  const passes = { method: header.method, window: header.window, check: header.check, dictionary: header.noDictionary };
  for (const item of lab.querySelectorAll<HTMLElement>('[data-check]')) {
    const id = item.dataset.check as keyof typeof passes;
    setState(item, passes[id] ? 'ok' : 'bad');
    find(item, '[data-out="sum"]').textContent = String(sums[id]);
  }
}

function renderSteps(lab: HTMLElement, report: DecodeReport, states: StepStates, isYours: boolean): void {
  for (const step of STEPS) setState(find(lab, `[data-step="${step}"]`), states[step]);
  for (const zone of lab.querySelectorAll<HTMLElement>('.zone')) zone.dataset.state = states[ZONE_STEP[zone.dataset.zone as Zone]];
  find(lab, '[data-step="body"] [data-out="text"]').textContent = bodyText(states.body, report.data, isYours, locale);
  find(lab, '[data-step="checksum"] [data-out="text"]').textContent = checksumText(states.checksum, report.checksum, locale);
}

function renderResult(lab: HTMLElement, report: DecodeReport, isYours: boolean, isChanged: boolean): void {
  const decoded = report.failedAt === null ? report.data : null;
  const box = find(lab, '[data-out="decoded"]');
  find(lab, '[data-out="verdict"]').textContent = decoded ? 'Some' : 'None';
  find(lab, '[data-step="result"] [data-out="text"]').textContent = resultText(decoded !== null, isYours, isChanged, locale);
  box.hidden = decoded === null;
  box.textContent = decoded ? decodedText(decoded, isYours, locale) : '';
}

/** Las tres cláusulas de `compress` y las barras de tamaño: dependen del flujo tal como salió, no de los cambios. */
function renderClauses(lab: HTMLElement, state: LabState): void {
  const checks = checkClauses(state.data, state.original, decode(state.original));
  const details = clauseDetails(checks, state.original, locale);
  for (const item of lab.querySelectorAll<HTMLElement>('[data-clause]')) {
    const id = item.dataset.clause as keyof typeof details;
    setState(item, checks[id] ? 'ok' : 'bad');
    find(item, '[data-out="detail"]').textContent = details[id];
  }
  const sizes = { text: state.data.length, stream: state.original.length, bound: checks.bound };
  const largest = Math.max(1, sizes.text, sizes.stream, sizes.bound);
  for (const row of lab.querySelectorAll<HTMLElement>('.size')) {
    const size = sizes[row.dataset.size as keyof typeof sizes];
    find(row, '.fill').style.setProperty('--f', String(size / largest));
    find(row, '.num').textContent = plural(size);
  }
  find(lab, '[data-out="sizes"]').setAttribute('aria-label', sizesText(sizes.text, sizes.stream, sizes.bound, locale));
}

/** Un botón por byte, repartidos en las tres zonas. Se llama cuando hay un flujo nuevo. */
function buildBytes(lab: HTMLElement, length: number): void {
  const cells: Record<Zone, HTMLButtonElement[]> = { header: [], body: [], trailer: [] };
  for (let index = 0; index < length; index += 1) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'byte';
    button.dataset.index = String(index);
    cells[zoneOf(index, length)].push(button);
  }
  for (const zone of lab.querySelectorAll<HTMLElement>('.zone')) find(zone, '.cells').replaceChildren(...cells[zone.dataset.zone as Zone]);
  find(lab, '[data-out="body-count"]').textContent = plural(cells.body.length);
}

function paintBytes(lab: HTMLElement, current: Uint8Array, flipped: ReadonlySet<number>): void {
  for (const button of lab.querySelectorAll<HTMLButtonElement>('.byte')) {
    const index = Number(button.dataset.index);
    const value = toHex(current[index]);
    button.textContent = value;
    button.setAttribute('aria-pressed', String(flipped.has(index)));
    button.setAttribute('aria-label', `${ZONE_NAME[zoneOf(index, current.length)]}, byte ${index + 1} ${t('de', 'of')} ${current.length}: ${value}`);
  }
}

/** Decodifica el flujo con los bytes cambiados y pinta todo lo que depende de eso. */
function showDecoding(lab: HTMLElement, state: LabState): void {
  const current = flipBits(state.original, state.flipped);
  const report = decodeReport(current);
  const isYours = report.data !== null && sameBytes(report.data, state.data);
  const isChanged = state.flipped.size > 0;
  paintBytes(lab, current, state.flipped);
  renderHeader(lab, current, report.header);
  renderSteps(lab, report, stepStates(report.failedAt), isYours);
  renderResult(lab, report, isYours, isChanged);
  lightLines(lab, report.failedAt);
  find(lab, '[data-action="restore"]').setAttribute('aria-disabled', String(!isChanged));
  find(lab, '[data-out="summary"]').textContent = summaryText(report.failedAt, state.flipped.size, locale);
}

/** El flujo comprimido, o null si el zlib del navegador falla: quien llama muestra el aviso. */
async function tryDeflate(data: Uint8Array): Promise<Uint8Array | null> {
  try {
    return await deflate(data);
  } catch {
    return null;
  }
}

/** Lo que el lector puede pedirle al laboratorio. */
interface Actions {
  rebuild: () => void;
  setMode: (mode: Mode) => void;
  toggle: (index: number) => void;
  restore: () => void;
}

/** Conecta cada control con su acción. Los bytes se escuchan desde su contenedor, porque se rearman con cada flujo. */
function listen(lab: HTMLElement, input: HTMLInputElement, actions: Actions): void {
  input.addEventListener('input', actions.rebuild);
  for (const chip of lab.querySelectorAll<HTMLButtonElement>('[data-text]')) {
    chip.addEventListener('click', () => {
      input.value = chip.dataset.text ?? '';
      actions.rebuild();
    });
  }
  for (const button of lab.querySelectorAll<HTMLButtonElement>('[data-mode]')) {
    button.addEventListener('click', () => actions.setMode(button.dataset.mode as Mode));
  }
  find(lab, '.zones').addEventListener('click', (event) => {
    const button = event.target instanceof Element ? event.target.closest<HTMLButtonElement>('.byte') : null;
    if (button) actions.toggle(Number(button.dataset.index));
  });
  find(lab, '[data-action="restore"]').addEventListener('click', actions.restore);
}

function setup(lab: HTMLElement): void {
  const input = find<HTMLInputElement>(lab, 'input[name="text"]');
  let mode: Mode = 'deflate';
  let state: LabState = { data: new Uint8Array(), original: new Uint8Array(), flipped: new Set() };
  let builds = 0;

  const flip = (flipped: ReadonlySet<number>) => {
    state = { ...state, flipped };
    showDecoding(lab, state);
  };

  /** Arma el flujo de nuevo: cambió el texto o la forma de armarlo. */
  const rebuild = async () => {
    const id = ++builds;
    const data = new TextEncoder().encode(input.value);
    const original = mode === 'stored' ? storedStream(data) : await tryDeflate(data);
    if (id !== builds) return; // mientras comprimía se pidió otro flujo: este ya no va
    find(lab, '[data-out="error"]').hidden = original !== null;
    if (!original) return;
    state = { data, original, flipped: new Set() };
    buildBytes(lab, original.length);
    renderClauses(lab, state);
    showDecoding(lab, state);
  };

  const setMode = (next: Mode) => {
    mode = next;
    for (const button of lab.querySelectorAll<HTMLElement>('[data-mode]')) button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
    for (const note of lab.querySelectorAll<HTMLElement>('[data-note]')) note.hidden = note.dataset.note !== mode;
    void rebuild();
  };

  listen(lab, input, {
    rebuild: () => void rebuild(),
    setMode,
    toggle: (index) => flip(toggled(state.flipped, index)),
    restore: () => {
      if (state.flipped.size > 0) flip(new Set());
    },
  });

  if (canCompress()) {
    setMode('deflate');
    return;
  }
  // Sin CompressionStream no hay "Comprimir", pero el resto del laboratorio no lo necesita.
  find<HTMLButtonElement>(lab, '[data-mode="deflate"]').disabled = true;
  find(lab, '.unsupported').hidden = false;
  setMode('stored');
}

export function startZlibLabs(): void {
  for (const lab of document.querySelectorAll<HTMLElement>('.zl')) setup(lab);
}
