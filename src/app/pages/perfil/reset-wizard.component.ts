import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IonHeader, IonToolbar, IonTitle, IonButtons, IonButton, IonContent, IonIcon, IonInput } from '@ionic/angular';
import { ModalController } from '@ionic/angular';
import { BudgetService } from '../../core/services/budget.service';
import { addIcons } from 'ionicons';
import { calendarOutline, walletOutline, alertCircleOutline, checkmarkCircleOutline, closeOutline, arrowBackOutline, arrowForwardOutline, createOutline, listOutline, saveOutline, squareOutline, checkboxOutline, cardOutline, peopleOutline, swapHorizontalOutline } from 'ionicons/icons';
import { RANGOS, TIPOS_PAGO, MODOS_GASTOS_RESET } from '../../core/models/budget.model';
import { ConfigApp, RangoIngreso, ModoGastosReset, ResetWizardResult, TipoPago, TipoGastos, TipoMembresia } from '../../core/models/budget.model';

type PasoWizard = 'ingreso' | 'pago' | 'tipoGastos' | 'modoPrevistos' | 'limpiar' | 'resumen';

/**
 * Pantalla para elegir con que datos se restablece la app: ingreso (rango o
 * monto escrito), tipo de pago y con que gastos arrancar.
 *
 * Un paso por pantalla, con una sola pregunta cada uno: asi no hay que leer
 * todo junto y cada opcion se explica sola.
 */
@Component({
  selector: 'app-reset-wizard',
  standalone: true,
  imports: [IonHeader, IonToolbar, IonTitle, IonButtons, IonButton, IonContent, IonIcon, IonInput, FormsModule],
  template: `
  <ion-header class="hdr">
    <ion-toolbar>
      <ion-buttons slot="start">
        <ion-button fill="clear" (click)="atras()" [attr.aria-label]="paso === 0 ? 'Cancelar' : 'Volver al paso anterior'">
          <ion-icon [name]="paso === 0 ? 'close-outline' : 'arrow-back-outline'" aria-hidden="true"></ion-icon>
        </ion-button>
      </ion-buttons>
      <ion-title>Restablecer datos</ion-title>
    </ion-toolbar>
  </ion-header>

  <ion-content class="bg">
    <div class="container">

      <!-- Progreso: puntos, el actual mas grande. Dice en donde estas sin
           contar porcentajes que nadie lee. -->
      <div class="pasos" aria-hidden="true">
        @for (p of secuencia; track p; let i = $index) {
          <span class="paso-dot" [class.on]="i === paso" [class.hecho]="i < paso"></span>
        }
      </div>

      <!-- ============ PASO 1: rango de ingreso ============ -->
      @if (pasoActual === 'ingreso') {
        <div class="cabeza">
          <h1 class="titulo">¿Cuánto entra al mes?</h1>
          <p class="sub">Con esto se arman los gastos de ejemplo. Después los podés cambiar igual.</p>
        </div>
        <div class="opciones" role="radiogroup" aria-label="Rango de ingreso">
          @for (r of rangos; track r.id) {
            <button type="button" class="opcion" [class.on]="rango === r.id" role="radio"
                    [attr.aria-checked]="rango === r.id" (click)="rango = r.id">
              <span class="op-ico"><ion-icon [name]="iconoRango(r.id)" aria-hidden="true"></ion-icon></span>
              <span class="op-txt">
                <b>{{ r.etiqueta }}</b>
                <small>{{ r.detalle }}</small>
              </span>
              <span class="op-check" aria-hidden="true"></span>
            </button>
          }
        </div>

        @if (rango === 'personalizado') {
          <div class="card monto-card">
            <ion-input label="Monto mensual" labelPlacement="stacked" type="number" min="1"
                       [(ngModel)]="montoPersonalizado" placeholder="Ej. 16500"></ion-input>
          </div>
        }
        @if (error) { <p class="err" role="alert">{{ error }}</p> }
      }

      <!-- ============ PASO 2: tipo de pago ============ -->
      @if (pasoActual === 'pago') {
        <div class="cabeza">
          <h1 class="titulo">¿Cómo te pagan?</h1>
          <p class="sub">Define cómo se parte el mes en la app.</p>
        </div>
        <div class="opciones" role="radiogroup" aria-label="Tipo de pago">
          @for (t of tiposPago; track t.id) {
            <button type="button" class="opcion" [class.on]="tipoPago === t.id" role="radio"
                    [attr.aria-checked]="tipoPago === t.id" (click)="tipoPago = t.id">
              <span class="op-ico"><ion-icon name="calendar-outline" aria-hidden="true"></ion-icon></span>
              <span class="op-txt">
                <b>{{ t.etiqueta }}</b>
                <small>{{ t.detalle }}</small>
              </span>
              <span class="op-check" aria-hidden="true"></span>
            </button>
          }
        </div>
      }

      <!-- ============ PASO 3: tipo de gastos ============ -->
      @if (pasoActual === 'tipoGastos') {
        <div class="cabeza">
          <h1 class="titulo">¿Cómo manejás tus gastos?</h1>
          <p class="sub">Elegí si querés cargar lo que prevés gastar o ir directo a los gastos reales.</p>
        </div>
        <div class="opciones" role="radiogroup" aria-label="Tipo de gastos">
          <button type="button" class="opcion" [class.on]="tipoGastos === 'previstos'" role="radio"
                  [attr.aria-checked]="tipoGastos === 'previstos'" (click)="elegirTipoGastos('previstos')">
            <span class="op-ico"><ion-icon name="list-outline" aria-hidden="true"></ion-icon></span>
            <span class="op-txt">
              <b>Con gastos previstos</b>
              <small>Anotás lo que prevés gastar y ves cuánto te quedará. No se descuenta de tu sueldo hasta que lo pagás.</small>
            </span>
            <span class="op-check" aria-hidden="true"></span>
          </button>
          <button type="button" class="opcion" [class.on]="tipoGastos === 'directos'" role="radio"
                  [attr.aria-checked]="tipoGastos === 'directos'" (click)="elegirTipoGastos('directos')">
            <span class="op-ico"><ion-icon name="wallet-outline" aria-hidden="true"></ion-icon></span>
            <span class="op-txt">
              <b>Solo gastos directos</b>
              <small>Sin previstos: arrancás con tu sueldo y cada gasto directo que cargues se descuenta.</small>
            </span>
            <span class="op-check" aria-hidden="true"></span>
          </button>
        </div>
      }

      <!-- ============ PASO 4: con que gastos previstos arrancar ============ -->
      @if (pasoActual === 'modoPrevistos') {
        <div class="cabeza">
          <h1 class="titulo">¿Qué gastos previstos cargamos?</h1>
          <p class="sub">Elegí con qué gastos previstos querés arrancar.</p>
        </div>
        <div class="opciones" role="radiogroup" aria-label="Gastos al restablecer">
          @for (m of modosGastos; track m.id) {
            <button type="button" class="opcion" [class.on]="modoGastos === m.id" role="radio"
                    [attr.aria-checked]="modoGastos === m.id" (click)="modoGastos = m.id">
              <span class="op-ico"><ion-icon [name]="m.icono" aria-hidden="true"></ion-icon></span>
              <span class="op-txt">
                <b>{{ m.etiqueta }}</b>
                <small>{{ m.detalle }}</small>
              </span>
              <span class="op-check" aria-hidden="true"></span>
            </button>
          }
        </div>

        @if (modoGastos === 'seleccion') {
          <div class="card cats">
            <b>Categorías a cargar</b>
            <p class="sub">Elegí solo las que aplican. Se cargan los gastos previstos de cada una.</p>
            <div class="cat-grid">
              @for (c of categoriasDefault; track c.id) {
                <button type="button" class="cat-chip" [class.on]="categoriaSeleccionada(c.id)"
                        [attr.aria-pressed]="categoriaSeleccionada(c.id)" (click)="toggleCategoria(c.id)">
                  <span class="cat-dot" [style.background]="c.color" aria-hidden="true"></span>
                  <span>{{ c.nombre }}</span>
                  <small>{{ conteoCategoriaDefault(c.id) }}</small>
                </button>
              }
            </div>
            @if (error) { <p class="err" role="alert">{{ error }}</p> }
            <p class="cat-resumen">{{ resumenSeleccion }}</p>
            <p class="cat-aviso">{{ avisoSeleccion }}</p>
          </div>
        }
      }

      <!-- ============ PASO 5: que datos viejos borrar ============ -->
      @if (pasoActual === 'limpiar') {
        <div class="cabeza">
          <h1 class="titulo">¿Querés borrar datos viejos?</h1>
          <p class="sub">Elegí qué datos borrar para arrancar desde cero. Lo que no marques se conserva.</p>
        </div>
        <div class="opciones" role="group" aria-label="Datos a borrar">
          <button type="button" class="opcion" [class.on]="borrarDeudas" role="checkbox"
                  [attr.aria-checked]="borrarDeudas" (click)="toggleDeudas()">
            <span class="op-ico"><ion-icon name="card-outline" aria-hidden="true"></ion-icon></span>
            <span class="op-txt">
              <b>Deudas</b>
              <small>Borra las deudas generales y los pagos recurrentes de tarjeta.</small>
            </span>
            <span class="op-check" aria-hidden="true"></span>
          </button>
          <button type="button" class="opcion" [class.on]="borrarDeudores" role="checkbox"
                  [attr.aria-checked]="borrarDeudores" (click)="toggleDeudores()">
            <span class="op-ico"><ion-icon name="people-outline" aria-hidden="true"></ion-icon></span>
            <span class="op-txt">
              <b>Deudores (Me deben)</b>
              <small>Borra las personas que te deben y sus saldos.</small>
            </span>
            <span class="op-check" aria-hidden="true"></span>
          </button>
          <button type="button" class="opcion" [class.on]="borrarMovimientos" role="checkbox"
                  [attr.aria-checked]="borrarMovimientos" (click)="toggleMovimientos()">
            <span class="op-ico"><ion-icon name="swap-horizontal-outline" aria-hidden="true"></ion-icon></span>
            <span class="op-txt">
              <b>Movimientos TC</b>
              <small>Borra los movimientos de tarjeta de crédito.</small>
            </span>
            <span class="op-check" aria-hidden="true"></span>
          </button>
        </div>
        <button type="button" class="enlace-todos" (click)="alternarTodos()">
          {{ todosSeleccionados ? 'No borrar ninguno' : 'Borrar todos' }}
        </button>
      }

      <!-- ============ PASO 6: resumen y confirmar ============ -->
      @if (pasoActual === 'resumen') {
        <div class="cabeza">
          <h1 class="titulo">Todo listo</h1>
          <p class="sub">Revisá antes de aplicar. Se borra lo que cargaste a mano.</p>
        </div>

        <div class="card resumen">
          <div class="row"><span>Ingreso</span><b>{{ etiquetaRango }}</b></div>
          <div class="row"><span>Tipo de pago</span><b>{{ etiquetaPago }}</b></div>
          <div class="row"><span>Gastos</span><b>{{ etiquetaTipoGastos }}</b></div>
          @if (tipoGastos === 'previstos') {
            <div class="row"><span>Previstos</span><b>{{ etiquetaModoGastos }}</b></div>
            <div class="row"><span>Cantidad</span><b>{{ resumenGastos }}</b></div>
          }
          <div class="row"><span>Deudas</span><b>{{ borrarDeudas ? 'Se borran' : 'Se conservan' }}</b></div>
          <div class="row"><span>Me deben</span><b>{{ borrarDeudores ? 'Se borran' : 'Se conservan' }}</b></div>
          <div class="row"><span>Movimientos TC</span><b>{{ borrarMovimientos ? 'Se borran' : 'Se conservan' }}</b></div>
        </div>

        <!-- Aviso destructivo: va al final, con el color semantico de "mal". -->
        <div class="card aviso">
          <span class="aviso-ico" aria-hidden="true"><ion-icon name="alert-circle-outline"></ion-icon></span>
          <div class="aviso-txt">
            <b>Esto borra tus datos actuales</b>
            <span>{{ avisoGastos }} No se puede deshacer.</span>
          </div>
        </div>
      }

      <!-- Barra de accion: dentro del scroll pero pegada al borde inferior
           (sticky), para que el boton se vea siempre sin tapar el contenido. -->
      <div class="acciones">
        @if (!esUltimoPaso) {
          <button type="button" class="btn-primario" (click)="siguiente()">
            Continuar
            <ion-icon slot="end" name="arrow-forward-outline" aria-hidden="true"></ion-icon>
          </button>
        } @else {
          <button type="button" class="btn-peligro" (click)="aplicar()">
            <ion-icon slot="start" name="checkmark-circle-outline" aria-hidden="true"></ion-icon>
            Restablecer con estos datos
          </button>
        }
      </div>
    </div>
  </ion-content>
  `,
  styles: [`
  .bg{--background:var(--app-bg)}
  .container{padding:var(--sp-4) var(--sp-3) 0;
    max-width:560px;margin:0 auto;display:flex;flex-direction:column;gap:var(--sp-4)}

  /* Progreso: puntos, no barras ni porcentajes */
  .pasos{display:flex;gap:6px;justify-content:center}
  .paso-dot{width:7px;height:7px;border-radius:999px;background:var(--border);
    transition:width .2s ease, background .2s ease}
  .paso-dot.hecho{background:var(--ok)}
  .paso-dot.on{width:22px;background:var(--accent)}

  .cabeza{display:flex;flex-direction:column;gap:4px}
  .titulo{margin:0;font-family:'Comfortaa',cursive;font-size:22px;color:var(--text-strong)}
  .sub{margin:0;font-size:13px;color:var(--text-muted)}

  /* Opciones: una tarjeta por opcion, con area de toque generosa (minimo 56px)
     y el estado marcado pintado con color semantico + tilde, no solo color. */
  .opciones{display:flex;flex-direction:column;gap:var(--sp-2)}
  .opcion{
    display:flex;align-items:center;gap:var(--sp-3);width:100%;min-height:60px;
    padding:var(--sp-3) var(--sp-4);cursor:pointer;text-align:left;
    background:var(--surface);border:1px solid var(--border);border-radius:var(--radius-lg);
    box-shadow:var(--shadow);font-family:inherit;
    transition:border-color .15s ease, background .15s ease;
  }
  .opcion:hover{background:var(--surface-sunken)}
  .opcion:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
  .opcion.on{border-color:var(--accent);background:var(--info-bg)}
  .op-ico{
    width:40px;height:40px;flex:none;border-radius:var(--radius-pill);
    display:flex;align-items:center;justify-content:center;
    background:var(--surface-sunken);color:var(--text-muted);
  }
  .opcion.on .op-ico{background:var(--accent);color:#fff}
  .op-ico ion-icon{font-size:20px}
  .op-txt{display:flex;flex-direction:column;gap:1px;min-width:0;flex:1}
  .op-txt b{font-size:15px;color:var(--text-strong);font-weight:800}
  .op-txt small{font-size:12px;color:var(--text-muted)}
  /* La tilde: ademas del color, para que el elegido no dependa del borde */
  .op-check{
    width:20px;height:20px;flex:none;border-radius:50%;
    border:2px solid var(--border);position:relative;
  }
  .opcion.on .op-check{border-color:var(--accent)}
  .opcion.on .op-check::after{
    content:'';position:absolute;inset:3px;border-radius:50%;background:var(--accent);
  }

  .monto-card{padding:var(--sp-2) var(--sp-4)}
  .monto-card ion-input{--padding-start:0;--padding-end:0;font-size:16px;color:var(--text-strong)}
  .err{margin:0;color:var(--bad);font-size:12px;font-weight:700}
  .enlace-todos{align-self:flex-start;background:none;border:none;padding:4px 0;cursor:pointer;
    color:var(--accent);font-family:inherit;font-size:13px;font-weight:800}
  .enlace-todos:focus-visible{outline:2px solid var(--accent);outline-offset:2px}

  .cats{display:flex;flex-direction:column;gap:var(--sp-2)}
  .cats>b{font-size:14px;color:var(--text-strong)}
  .cat-grid{display:flex;flex-wrap:wrap;gap:8px}
  .cat-chip{
    display:flex;align-items:center;gap:6px;min-height:38px;padding:6px 10px;
    border:1px solid var(--border);border-radius:var(--radius-pill);cursor:pointer;
    background:var(--surface-sunken);font-family:inherit;font-size:13px;color:var(--text-body);
  }
  .cat-chip:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
  .cat-chip.on{border-color:var(--accent);background:var(--info-bg);color:var(--text-strong);font-weight:800}
  .cat-dot{width:10px;height:10px;flex:none;border-radius:50%}
  .cat-chip small{color:var(--text-muted);font-variant-numeric:tabular-nums}
  .cat-resumen{margin:0;font-size:12px;color:var(--text-muted)}
  .cat-aviso{margin:0;font-size:12px;color:var(--text-body);line-height:1.4}

  .card{background:var(--surface);border:1px solid var(--border);border-radius:var(--radius-lg);
    box-shadow:var(--shadow);padding:var(--sp-4)}
  .resumen{display:flex;flex-direction:column;gap:2px}
  .row{display:flex;justify-content:space-between;align-items:center;gap:var(--sp-3);
    padding:9px 0;font-size:14px;color:var(--text-body);border-bottom:1px solid var(--border-subtle)}
  .row:last-child{border-bottom:none}
  .row b{font-variant-numeric:tabular-nums}

  .aviso{display:flex;gap:var(--sp-3);background:var(--bad-bg);border-color:#f3b0b0}
  .aviso-ico{flex:none;font-size:22px;color:var(--bad);line-height:1}
  .aviso-txt{display:flex;flex-direction:column;gap:3px}
  .aviso-txt b{font-size:14px;color:var(--bad)}
  .aviso-txt span{font-size:12px;color:var(--text-body);line-height:1.4}

  /* Acciones: pegadas al borde inferior del scroll (sticky) y con fondo propio,
     asi el boton nunca queda debajo del contenido ni fuera de la pantalla. */
  .acciones{
    position:sticky;bottom:0;margin-top:auto;
    display:flex;flex-direction:column;gap:var(--sp-2);
    background:var(--ion-background-color,var(--app-bg));
    padding:var(--sp-3) 0 calc(var(--sp-4) + env(safe-area-inset-bottom));
  }
  .btn-primario,.btn-peligro{
    display:flex;align-items:center;justify-content:center;gap:6px;width:100%;
    min-height:52px;border:none;border-radius:var(--radius-pill);cursor:pointer;
    font-family:'Nunito',sans-serif;font-size:15px;font-weight:800;
    transition:filter .15s ease;
  }
  .btn-primario{background:var(--accent);color:#fff}
  .btn-peligro{background:var(--bad);color:#fff}
  .btn-primario:hover,.btn-peligro:hover{filter:brightness(.95)}
  .btn-primario:focus-visible,.btn-peligro:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
  .btn-primario ion-icon,.btn-peligro ion-icon{font-size:18px}

  @media (prefers-reduced-motion: reduce){
    .opcion,.paso-dot,.btn-primario,.btn-peligro{transition:none}
  }
  `]
})
export class ResetWizardComponent {
  private modalCtrl = inject(ModalController);
  private budget = inject(BudgetService);

  paso = 0;
  rango: RangoIngreso = this.budget.getConfig().rango;
  montoPersonalizado: number | null = this.budget.getConfig().montoPersonalizado ?? null;
  tipoPago: TipoPago = this.budget.getConfig().tipoPago;
  /** La membresia ya no se pregunta aca: se conserva la que esta guardada. */
  membresia: TipoMembresia = this.budget.getConfig().membresia;
  tipoGastos: TipoGastos = this.budget.getConfig().tipoGastos;
  modoGastos: ModoGastosReset = 'default';
  error = '';
  rangos = RANGOS;
  tiposPago = TIPOS_PAGO;
  modosGastos = MODOS_GASTOS_RESET;

  /** Qué datos viejos se borran en el paso "limpiar" (arrancar desde cero). */
  borrarDeudas = true;
  borrarDeudores = true;
  borrarMovimientos = true;

  get todosSeleccionados(): boolean {
    return this.borrarDeudas && this.borrarDeudores && this.borrarMovimientos;
  }
  toggleDeudas() { this.borrarDeudas = !this.borrarDeudas; }
  toggleDeudores() { this.borrarDeudores = !this.borrarDeudores; }
  toggleMovimientos() { this.borrarMovimientos = !this.borrarMovimientos; }
  alternarTodos() {
    const valor = !this.todosSeleccionados;
    this.borrarDeudas = valor;
    this.borrarDeudores = valor;
    this.borrarMovimientos = valor;
  }

  /** Los pasos dependen de si se cargan previstos o solo directos. */
  get secuencia(): PasoWizard[] {
    return this.tipoGastos === 'directos'
      ? ['ingreso', 'pago', 'tipoGastos', 'limpiar', 'resumen']
      : ['ingreso', 'pago', 'tipoGastos', 'modoPrevistos', 'limpiar', 'resumen'];
  }
  get pasoActual(): PasoWizard { return this.secuencia[Math.min(this.paso, this.secuencia.length - 1)]; }
  get esUltimoPaso(): boolean { return this.paso >= this.secuencia.length - 1; }
  elegirTipoGastos(t: TipoGastos) { this.tipoGastos = t; this.error = ''; if (t === 'directos') this.modoGastos = 'vacio'; }
  categoriasDefault = this.budget.categoriasDefault();
  categoriasSeleccionadas: string[] = [];

  toggleCategoria(id: string) {
    if (this.categoriasSeleccionadas.includes(id)) {
      this.categoriasSeleccionadas = this.categoriasSeleccionadas.filter(c => c !== id);
    } else {
      this.categoriasSeleccionadas = [...this.categoriasSeleccionadas, id];
    }
    this.error = '';
  }
  categoriaSeleccionada(id: string): boolean { return this.categoriasSeleccionadas.includes(id); }
  conteoCategoriaDefault(id: string): number {
    return this.budget.gastosDefaultPara(this.config()).filter(g => g.categoriaId === id).length;
  }
  get resumenSeleccion(): string {
    const list = this.budget.gastosDefaultPara(this.config()).filter(g => this.categoriasSeleccionadas.includes(g.categoriaId));
    const total = list.reduce((s, g) => s + Number(g.previsto || 0), 0);
    return `${list.length} gastos previstos seleccionados · ${this.fmtMonto(total)}`;
  }

  constructor() {
    addIcons({ calendarOutline, walletOutline, alertCircleOutline, checkmarkCircleOutline, closeOutline, arrowBackOutline, arrowForwardOutline, createOutline, listOutline, saveOutline, squareOutline, checkboxOutline, cardOutline, peopleOutline, swapHorizontalOutline });
  }

  iconoRango(id: RangoIngreso): string { return id === 'personalizado' ? 'create-outline' : 'wallet-outline'; }

  get etiquetaRango(): string {
    return this.rango === 'personalizado'
      ? this.fmtMonto(Number(this.montoPersonalizado) || 0)
      : this.rangos.find(r => r.id === this.rango)?.etiqueta ?? '';
  }
  get etiquetaPago(): string { return this.tiposPago.find(t => t.id === this.tipoPago)?.etiqueta ?? ''; }
  get etiquetaTipoGastos(): string { return this.tipoGastos === 'directos' ? 'Solo gastos directos' : 'Con gastos previstos'; }
  get etiquetaModoGastos(): string {
    if (this.tipoGastos === 'directos') return 'Solo gastos directos';
    return this.modosGastos.find(m => m.id === this.modoGastos)?.etiqueta ?? '';
  }
  get resumenGastos(): string {
    if (this.tipoGastos === 'directos') return 'Sin gastos previstos (solo directos)';
    if (this.modoGastos === 'vacio') return 'Sin gastos previstos';
    if (this.modoGastos === 'actuales') return `${this.budget.getGastos().length} gastos previstos actuales limpios`;
    if (this.modoGastos === 'seleccion') {
      const list = this.budget.gastosDefaultPara(this.config()).filter(g => this.categoriasSeleccionadas.includes(g.categoriaId));
      const total = list.reduce((s, g) => s + Number(g.previsto || 0), 0);
      return `${list.length} gastos previstos · ${this.fmtMonto(total)}`;
    }
    const resumen = this.budget.resumenPorConfig(this.config());
    return `${resumen.gastos} gastos previstos · ${this.fmtMonto(resumen.previstos)}`;
  }
  get avisoGastos(): string {
    if (this.tipoGastos === 'directos') return 'No se cargan gastos previstos: arrancás con tu ingreso y cada gasto directo se descuenta de tu sueldo.';
    if (this.modoGastos === 'actuales') return 'Se conservan tus gastos limpios (sin pagos ni abonos) y tus categorías; presupuesto, cuentas y movimientos vuelven a ser de ejemplo.';
    if (this.modoGastos === 'vacio') return 'La lista de gastos previstos queda vacía; presupuesto, cuentas y movimientos vuelven a ser de ejemplo.';
    if (this.modoGastos === 'seleccion') return 'Se cargan solo los gastos previstos de las categorías que seleccionaste; el resto vuelve a ser de ejemplo.';
    return 'Gastos, presupuesto, cuentas y movimientos vuelven a ser los de ejemplo.';
  }
  get avisoSeleccion(): string { return 'Los gastos que seleccionás son gastos previstos: te sirven para ver cuánto dinero queda con lo previsto y, así, liquidar o abonar y/o agregar nuevos gastos previstos o imprevistos.'; }

  private fmtMonto(n: number): string { return `$${n.toLocaleString('es-MX')}`; }
  private config(): ConfigApp {
    const cfg: ConfigApp = { rango: this.rango, tipoPago: this.tipoPago, membresia: this.membresia, tipoGastos: this.tipoGastos };
    return this.rango === 'personalizado' ? { ...cfg, montoPersonalizado: Number(this.montoPersonalizado) || 0 } : cfg;
  }

  siguiente() {
    if (this.pasoActual === 'ingreso' && this.rango === 'personalizado' && !(Number(this.montoPersonalizado) > 0)) {
      this.error = 'Poné un monto mayor a 0 para seguir.';
      return;
    }
    if (this.pasoActual === 'modoPrevistos' && this.modoGastos === 'seleccion' && this.categoriasSeleccionadas.length === 0) {
      this.error = 'Elegí al menos una categoría para seguir.';
      return;
    }
    this.error = '';
    if (!this.esUltimoPaso) this.paso++;
  }
  atras() { if (this.paso === 0) this.modalCtrl.dismiss(null, 'cancel'); else { this.error = ''; this.paso--; } }
  /** Se confirma: ademas de los datos va el modo de gastos elegido. */
  aplicar() {
    const esDirectos = this.tipoGastos === 'directos';
    const resultado: ResetWizardResult = {
      config: this.config(),
      modoGastos: esDirectos ? 'vacio' : this.modoGastos,
      ...(!esDirectos && this.modoGastos === 'seleccion' ? { categoriasSeleccionadas: this.categoriasSeleccionadas } : {}),
      limpiar: { deudas: this.borrarDeudas, deudores: this.borrarDeudores, movimientos: this.borrarMovimientos }
    };
    this.modalCtrl.dismiss(resultado, 'confirm');
  }
}
