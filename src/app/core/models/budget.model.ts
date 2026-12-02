export type Quincena = 'Q1' | 'Q2' | 'MEN';
export type FiltroQuincena = Quincena | 'TODO';
export type GastoTipo = 'fijo' | 'manual';
export type FuenteDinero = string;
export interface AbonoGasto { id: string; fecha: string; monto: number; fuente: FuenteDinero; tipo: 'abono' | 'liquidacion'; }
export interface Categoria { id: string; nombre: string; color: string; icono?: string; }
export interface Gasto { id: string; quincena: Quincena; categoriaId: string; descripcion: string; previsto: number; pagado: boolean; importeReal?: number; abonos?: AbonoGasto[]; fecha?: string; tipo: GastoTipo; }
export interface Imprevisto { id: string; quincena: Quincena; fecha: string; importe: number; descripcion: string; pagado: boolean; fuente?: FuenteDinero; }
export interface IngresoEntry { id: string; concepto: string; monto: number; saldo?: number; }
export interface Dinero { efectivo: number; vales: number; nomina: number; }
export interface PresupuestoQuincena { dinero: Dinero; ingresos: IngresoEntry[]; }
export interface Presupuesto { q1: PresupuestoQuincena; q2: PresupuestoQuincena; men: PresupuestoQuincena; }
export interface Deuda { id: string; nombre: string; fechaInicio: string; fechaFin: string; pagado: number; saldo: number; mensualidad: number; desc: string; pagos: number; pagados: number; estatus: string; tipo?: string; }
export interface PagoTC { id: string; fechaCompra: string; desc: string; monto: number; mensualidad: number; mensualidadPagada: number; montoTotal: number; pagado: boolean; }
export interface Deudor { id: string; nombre: string; monto: number; faltaPago: boolean; }
export interface Movimiento { id: string; fecha: string; descripcion: string; compras: number; abonos: number; }
export interface MovConfig { fechaCorte: number; fechaPago: number; ppngi: number; numeroTarjeta: string; }

/** Rango de ingreso mensual, en miles de pesos. */
export type RangoIngreso = '8-15' | '15-20' | '20-40' | 'personalizado';
export type RangoPredefinido = Exclude<RangoIngreso, 'personalizado'>;
export type ModoGastosReset = 'default' | 'seleccion' | 'vacio' | 'actuales';
/** Como se cobra: en dos quincenas (Q1/Q2) o un solo pago mensual (MEN). */
export type TipoPago = 'quincenas' | 'mensual';
/** Como se manejan los gastos: con previstos (planeados) o solo directos (reales). */
export type TipoGastos = 'previstos' | 'directos';
/** Tipo de membresia de la app. */
export type TipoMembresia = 'mensual' | 'anual';

/** Lo que se elige al restablecer los datos. */
export interface ConfigApp {
  rango: RangoIngreso;
  tipoPago: TipoPago;
  membresia: TipoMembresia;
  tipoGastos: TipoGastos;
  montoPersonalizado?: number;
}

export interface ResetWizardResult {
  config: ConfigApp;
  modoGastos: ModoGastosReset;
  categoriasSeleccionadas?: string[];
  limpiar?: LimpiarReset;
}

/** Qué datos extra se borran al restablecer, para poder arrancar desde cero. */
export interface LimpiarReset {
  deudas: boolean;
  deudores: boolean;
  movimientos: boolean;
}

/** Opciones de ingreso, en el orden en que se ofrecen. */
export const RANGOS: { id: RangoIngreso; etiqueta: string; detalle: string }[] = [
  { id: '8-15', etiqueta: '$8,000 a $15,000', detalle: 'Ingreso mensual' },
  { id: '15-20', etiqueta: '$15,000 a $20,000', detalle: 'Ingreso mensual' },
  { id: '20-40', etiqueta: '$20,000 a $40,000', detalle: 'Ingreso mensual' },
  { id: 'personalizado', etiqueta: 'Escribir', detalle: 'Poné el monto exacto que entra' },
];

export const MODOS_GASTOS_RESET: { id: ModoGastosReset; etiqueta: string; detalle: string; icono: string }[] = [
  { id: 'default', etiqueta: 'Gastos previstos default', detalle: 'Todos los gastos previstos que corresponden a tu ingreso y tipo de pago', icono: 'list-outline' },
  { id: 'seleccion', etiqueta: 'Seleccionar gastos previstos default', detalle: 'Elegí solo las categorías que aplican; se cargan sus gastos previstos', icono: 'checkbox-outline' },
  { id: 'vacio', etiqueta: 'Sin gastos previstos', detalle: 'Empezá con la lista vacía de gastos previstos', icono: 'square-outline' },
  { id: 'actuales', etiqueta: 'Mis gastos previstos actuales', detalle: 'Conservá los gastos previstos que ya tienes, sin pagos ni abonos', icono: 'save-outline' },
];


export const TIPOS_PAGO: { id: TipoPago; etiqueta: string; detalle: string }[] = [
  { id: 'quincenas', etiqueta: 'Dos quincenas', detalle: 'El mes se parte en Q1 y Q2' },
  { id: 'mensual', etiqueta: 'Mensual', detalle: 'Un solo bloque, el mes completo' },
];

export const MEMBRESIAS: { id: TipoMembresia; etiqueta: string; detalle: string; precio: number }[] = [
  { id: 'mensual', etiqueta: 'Mensual', detalle: 'Se renueva cada mes', precio: 99 },
  { id: 'anual', etiqueta: 'Anual', detalle: 'Se renueva cada año, más económica', precio: 990 },
];

export type PeriodosCerrados = Record<string, string>;

export interface BackupSnapshot {
  version: number;
  categorias: Categoria[];
  presupuesto: Presupuesto;
  gastos: Gasto[];
  imprevistos: Imprevisto[];
  pagosTC: PagoTC[];
  config: ConfigApp;
  deudas: Deuda[];
  deudores: Deudor[];
  deudoresLista: Deuda[];
  movimientos: Movimiento[];
  movConfig: MovConfig;
  quincenaActual: FiltroQuincena;
  periodosCerrados: PeriodosCerrados;
}
