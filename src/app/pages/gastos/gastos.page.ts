import { Component, Input, ChangeDetectorRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IonHeader, IonToolbar, IonTitle, IonContent, IonIcon, IonButton, IonInput, IonSelect, IonSelectOption, IonText, ModalController, IonButtons, AlertController } from '@ionic/angular';
import { CurrencyPipe } from '@angular/common';
import { BudgetService } from '../../core/services/budget.service';
import { Categoria, Gasto, Imprevisto, IngresoEntry, Quincena } from '../../core/models/budget.model';
import { addIcons } from 'ionicons';
import { chevronDownOutline, chevronUpOutline, addOutline, chevronForwardOutline, trashOutline, walletOutline, alertCircleOutline, calendarOutline, informationCircleOutline } from 'ionicons/icons';

@Component({
  selector: 'app-gasto-modal',
  standalone: true,
  imports: [IonHeader, IonToolbar, IonTitle, IonContent, IonInput, IonSelect, IonSelectOption, IonText, IonButton, IonButtons, FormsModule, CurrencyPipe],
  template: `
  <ion-header><ion-toolbar><ion-title>{{ isEdit ? 'Editar gasto' : 'Nuevo gasto' }}</ion-title><ion-buttons slot="end"><ion-button (click)="cancel()">Cerrar</ion-button></ion-buttons></ion-toolbar></ion-header>
  <ion-content class="ion-padding">
    <div class="field">
        <ion-select label="Categoría" labelPlacement="stacked" [(ngModel)]="categoriaId">
          @for (c of categorias; track c.id) {
            <ion-select-option [value]="c.id">{{ c.nombre }}</ion-select-option>
          }
        </ion-select>

      @if (isEdit && cambioCategoria) {
        <span class="antes">Antes: {{ nombreCategoria(originalCategoriaId) }}</span>
      }
    </div>

    <div class="field">
      <ion-input label="Descripción" labelPlacement="stacked" [(ngModel)]="descripcion" placeholder="Ej. Gasolina"></ion-input>
      @if (isEdit && cambioDescripcion) {
        <span class="antes">Antes: {{ originalDescripcion }}</span>
      }
    </div>

      <div class="field">
        <ion-input label="Previsto ($)" labelPlacement="stacked" type="number" [(ngModel)]="previsto" placeholder="0"></ion-input>
        @if (isEdit && cambioPrevisto) {
          <span class="antes">Antes: {{ originalPrevisto | currency:'MXN':'symbol':'1.0-0' }}</span>
        }
      </div>

    <!-- Resumen de todo lo que va a cambiar, para verlo antes de guardar -->
    @if (isEdit && hayCambios) {
      <div class="diff">
        <span class="lbl">Vas a cambiar</span>
        @if (cambioDescripcion) { <div><span>Descripción</span><s>{{ originalDescripcion }}</s> <b>{{ descripcion }}</b></div> }
        @if (cambioPrevisto) { <div><span>Monto</span><s>{{ originalPrevisto | currency:'MXN':'symbol':'1.0-0' }}</s> <b>{{ previsto | currency:'MXN':'symbol':'1.0-0' }}</b></div> }
        @if (cambioCategoria) { <div><span>Categoría</span><s>{{ nombreCategoria(originalCategoriaId) }}</s> <b>{{ nombreCategoria(categoriaId) }}</b></div> }
      </div>
    }

    @if(error){ <ion-text color="danger" class="err">{{error}}</ion-text> }
    <ion-button expand="block" class="btn-add" style="margin-top:20px" (click)="save()" [disabled]="isEdit && !hayCambios">
      {{ isEdit ? (hayCambios ? 'Guardar cambios' : 'Sin cambios') : 'Agregar' }}
    </ion-button>
  </ion-content>
  `,
  styles: [`
  .err{display:block;margin:10px 0 0;font-size:13px}
  .hint{display:block;font-size:11px;color:var(--text-muted);padding:4px 16px 0;line-height:1.35}
  .antes{display:block;font-size:11px;color:var(--text-faint);padding:2px 16px 0;text-decoration:line-through}
  /* Resumen de cambios: tachado el valor viejo, en negrita el nuevo */
  .diff{background:var(--surface-sunken);border:1px solid var(--border);border-radius:12px;
    padding:12px;margin-top:8px}
  .diff .lbl{display:block;margin-bottom:6px}
  .diff > div{display:flex;align-items:baseline;gap:6px;font-size:13px;padding:3px 0;flex-wrap:wrap}
  .diff > div > span{color:var(--text-muted);min-width:82px}
  .diff s{color:var(--text-faint)}
  .diff b{color:var(--text-strong)}
  `],
})
export class GastoModalComponent {
  @Input() categoriaId: string = '';
  @Input() categorias: Categoria[] = [];
  @Input() descripcion: string = '';
  @Input() previsto: any = null;
  /** En modo edicion devuelve update:true para que la pagina no duplique el gasto. */
  @Input() isEdit: boolean = false;
  /** Valores con los que abrio el modal, para poder mostrar el "antes". */
  @Input() originalCategoriaId: string = '';
  @Input() originalDescripcion: string = '';
  @Input() originalPrevisto: any = null;
  error = '';

  get cambioDescripcion(): boolean { return this.descripcion.trim() !== this.originalDescripcion; }
  get cambioPrevisto(): boolean { return Number(this.previsto) !== Number(this.originalPrevisto); }
  get cambioCategoria(): boolean { return this.categoriaId !== this.originalCategoriaId; }
  get hayCambios(): boolean { return this.cambioDescripcion || this.cambioPrevisto || this.cambioCategoria; }

  nombreCategoria(id: string): string { return this.categorias.find(c => c.id === id)?.nombre ?? 'Sin categoría'; }

  constructor(private modalCtrl: ModalController) {}
  cancel(){ this.modalCtrl.dismiss(null); }
  save(){
    if (!this.categorias.some(c => c.id === this.categoriaId)) { this.error = 'Elegí una categoría'; return; }
    if (!this.descripcion?.trim()) { this.error = 'Poné una descripción'; return; }
    if (this.previsto === null || this.previsto === '' || Number(this.previsto) < 0) { this.error = 'Poné un monto válido'; return; }
    if (this.isEdit && !this.hayCambios) { this.error = 'No cambiaste nada'; return; }
    this.modalCtrl.dismiss({
      update: this.isEdit,
      categoriaId: this.categoriaId,
      descripcion: this.descripcion.trim(),
      previsto: Number(this.previsto),
    });}
}

@Component({
  selector: 'app-imprevisto-modal',
  standalone: true,
  imports: [IonHeader, IonToolbar, IonTitle, IonContent, IonInput, IonButton, IonButtons, IonText, FormsModule],
  template: `
  <ion-header><ion-toolbar><ion-title>Nuevo imprevisto</ion-title><ion-buttons slot="end"><ion-button (click)="cancel()">Cerrar</ion-button></ion-buttons></ion-toolbar></ion-header>
  <ion-content class="ion-padding">
    <div class="field"><ion-input label="Fecha" labelPlacement="stacked" type="date" [(ngModel)]="fecha"></ion-input></div>
    <div class="field"><ion-input label="Importe ($)" labelPlacement="stacked" type="number" [(ngModel)]="importe" placeholder="0"></ion-input></div>
    <div class="field"><ion-input label="Descripción" labelPlacement="stacked" [(ngModel)]="descripcion" placeholder="Ej. Reparación"></ion-input></div>
    <div class="fuente-box">
      <span class="fuente-lbl">De dónde sale</span>
      <div class="fuentes" role="group" aria-label="De dónde sale el imprevisto">
        @for (f of fuentes; track f.id) {
          <button type="button" class="fuente" [class.on]="(fuente || fuentes[0]?.id)===f.id" [attr.aria-pressed]="(fuente || fuentes[0]?.id)===f.id" (click)="fuente=f.id">{{ f.concepto }}</button>
        }
        @if (fuentes.length === 0) { <span class="fuente-empty">No hay ingresos cargados</span> }
      </div>
    </div>
    @if(error){ <ion-text color="danger" class="err">{{ error }}</ion-text> }
    <ion-button expand="block" class="btn-add" style="margin-top:20px" (click)="save()">Agregar</ion-button>
  </ion-content>
  `,
  styles: [`
    .err{display:block;margin:12px 0 0;font-size:12px;line-height:1.35}
    .fuente-box{margin-top:12px}
    .fuente-lbl{display:block;font-size:12px;font-weight:700;color:var(--text-muted);margin-bottom:6px}
    .fuentes{display:flex;gap:6px;flex-wrap:wrap}
    .fuente{border:1px solid #d7e6f8;background:#fff;color:var(--text-body);font:700 11px/1 'Nunito',sans-serif;
      padding:8px 10px;border-radius:999px;cursor:pointer;min-height:32px}
    .fuente.on{background:var(--c-primary);border-color:var(--c-primary);color:#fff}
    .fuente:focus-visible{outline:2px solid var(--c-primary);outline-offset:1px}
    .fuente-empty{font:600 12px/1.3 'Nunito',sans-serif;color:var(--text-muted)}
  `],
})
export class ImprevistoModalComponent {
  @Input() fecha: string = new Date().toISOString().slice(0,10);
  @Input() importe: any = null;
  @Input() descripcion: string = '';
  @Input() fuentes: IngresoEntry[] = [];
  fuente: string = '';
  error = '';
  private fmt(n: number) { return n.toLocaleString('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 }); }
  constructor(private modalCtrl: ModalController) {}
  cancel(){ this.modalCtrl.dismiss(null); }
  save(){
    this.error = '';
    if(!this.descripcion?.trim()){ this.error = 'Poné una descripción'; return; }
    if(this.importe==null||this.importe===''||Number(this.importe)<=0){ this.error = 'Poné un importe válido'; return; }
    const fuente = this.fuente || this.fuentes[0]?.id || '';
    const entry = this.fuentes.find(f => f.id === fuente);
    if(!entry){ this.error = 'No hay ingresos cargados para descontar'; return; }
    const saldo = Number(entry.saldo ?? entry.monto) || 0;
    const monto = Number(this.importe);
    if(monto > saldo){ this.error = `No se puede descontar ${this.fmt(monto)} de ${entry.concepto}: solo hay ${this.fmt(saldo)} disponibles en esa fuente. Elige otra fuente o baja el monto.`; return; }
    this.modalCtrl.dismiss({ fecha:this.fecha, importe:monto, descripcion:this.descripcion.trim(), fuente });
  }
}

@Component({
  selector: 'app-gastos',
  standalone: true,
  imports: [IonHeader, IonToolbar, IonTitle, IonContent, IonIcon, IonButton, FormsModule, CurrencyPipe],
  template: `
  <ion-header><ion-toolbar><ion-title>Gastos</ion-title></ion-toolbar></ion-header>
  <ion-content class="bg">
    <div class="container">

      <!-- 1. Periodo. Cada opción muestra cuántos gastos de ese periodo
            ya están pagados, para poder comparar sin cambiar de pestaña.
            En modo mensual solo existe el mes, así que no se ofrece elegir. -->
      <div class="seg" role="group" aria-label="Periodo">
        @for (q of periodos; track q) {
          <button type="button" class="seg-btn" [class.on]="tab===q" [attr.aria-pressed]="tab===q" (click)="setTab(q)">
            <span>{{ etiqueta(q) }}</span>
            <span class="seg-num">{{ pagados(q) }}/{{ total(q) }} pagados</span>
          </button>
        }
      </div>

      @for (q of [tab]; track q) {
        <!-- 2. Cuanto va: una cifra grande, la barra y el desglose en tres.
             El verde y el ambar son semanticos: verde = ya pagado,
             ambar = todavia falta. -->
        <section class="usage">
          <div class="usage-top">
            <div class="usage-main">
              <span class="lbl">{{ etiqueta(q) }} · pagado de lo previsto</span>
              <strong class="usage-pct">{{ pct(q) }}%</strong>
            </div>
            <div class="usage-side">
              <span class="lbl">Falta por pagar</span>
              <strong class="money faltante">{{ faltante(q) | currency:'MXN':'symbol':'1.0-0' }}</strong>
            </div>
          </div>
          <div class="progress" role="progressbar" [attr.aria-valuenow]="pct(q)" aria-valuemin="0" aria-valuemax="100"
                [attr.aria-label]="'Avance de pagos de ' + etiqueta(q)">
            <div [style.width.%]="pct(q)"></div>
          </div>
          <div class="usage-stats">
            <div><span class="lbl">Previsto</span><b class="money">{{ previstos(q) | currency:'MXN':'symbol':'1.0-0' }}</b></div>
            <div><span class="lbl">Pagado</span><b class="money ok">{{ reales(q) | currency:'MXN':'symbol':'1.0-0' }}</b></div>
            <div><span class="lbl">Falta</span><b class="money warn">{{ faltante(q) | currency:'MXN':'symbol':'1.0-0' }}</b></div>
          </div>
        </section>

        <!-- 3. Gastos previstos, con check para marcar pagado -->
        <section class="panel">
          <div class="panel-head">
            <div class="panel-title">
              <span class="lbl">Gastos previstos</span>
              <span class="count">{{ pendientes(q) }} por pagar</span>
            </div>
            <ion-button size="small" class="btn-add" (click)="openAddGastoModal(q)">
              <ion-icon slot="start" name="add-outline" aria-hidden="true"></ion-icon>Agregar
            </ion-button>
          </div>
          <div class="list">
            @for (g of gastos(q); track g.id) {
              <div class="li li-edit" [class.paid]="estadoGasto(g)==='Pagado'" (click)="openEditGastoModal(g)"
                   role="button" tabindex="0" [attr.aria-label]="'Editar ' + g.descripcion"
                   (keydown.enter)="openEditGastoModal(g)">
                <div class="li-principal">
                  <span class="li-title" [title]="g.descripcion">{{ g.descripcion }}</span>
                  <span class="li-estado" [class.pagado]="estadoGasto(g)==='Pagado'" [class.parcial]="estadoGasto(g)==='Parcial'" [class.pendiente]="estadoGasto(g)==='Pendiente'" [attr.aria-label]="'Estado: ' + estadoGasto(g)">{{ estadoGasto(g) }}</span>
                  <span class="li-amount" [class.ok]="estadoGasto(g)==='Pagado'">{{ g.previsto | currency:'MXN':'symbol':'1.0-0' }}</span>
                  <div class="li-actions">
                    @if (estadoGasto(g) === 'Pagado') {
                      <button type="button" class="mini-btn limpiar" (click)="confirmarLimpiarAbonos(g); $event.stopPropagation()" [attr.aria-label]="'Limpiar pago de ' + g.descripcion">Limpiar pagado</button>
                    } @else {
                      <button type="button" class="mini-btn abonar" (click)="abrirAccion(g,'abonar'); $event.stopPropagation()" [attr.aria-label]="'Abonar a ' + g.descripcion">Abonar</button>
                      <button type="button" class="mini-btn liquidar" (click)="abrirAccion(g,'liquidar'); $event.stopPropagation()" [attr.aria-label]="'Liquidar ' + g.descripcion">Liquidar</button>
                    }
                    <button type="button" class="icon-btn ver" (click)="toggleDetalle(g); $event.stopPropagation()" [attr.aria-expanded]="detalleGastoId === g.id" [attr.aria-label]="'Visualizar abonos de ' + g.descripcion">
                      <ion-icon name="information-circle-outline" aria-hidden="true"></ion-icon>
                    </button>
                    <button type="button" class="icon-btn borrar" (click)="confirmDeleteGasto(g); $event.stopPropagation()" [attr.aria-label]="'Borrar ' + g.descripcion">
                      <ion-icon name="trash-outline" aria-hidden="true"></ion-icon>
                    </button>
                    <button type="button" class="icon-btn editar" (click)="openEditGastoModal(g); $event.stopPropagation()" [attr.aria-label]="'Editar ' + g.descripcion">
                      <ion-icon name="chevron-forward-outline" aria-hidden="true"></ion-icon>
                    </button>
                  </div>
                </div>
                <div class="li-meta">
                  <span class="li-cat" [title]="catName(g.categoriaId)"><span class="dot" [style.background]="catColor(g.categoriaId)"></span><span class="li-cat-txt">{{ catName(g.categoriaId) }}</span></span>
                  @if (estadoGasto(g) !== 'Pagado') {
                    <span class="li-abonado" [class.ok]="estadoGasto(g)==='Pagado'" [title]="g.abonos?.length ? 'Lleva abonado ' + fmtMonto(g.importeReal || 0) : 'Sin abonos'">{{ g.abonos?.length ? 'Lleva abonado ' + fmtMonto(g.importeReal || 0) : 'Sin abonos' }}</span>
                  }
                </div>
              </div>
              @if (accionGastoId === g.id) {
                <div class="accion-panel" (click)="$event.stopPropagation()">
                  <div class="accion-row">
                    <span class="accion-lbl">{{ accionTipo === 'liquidar' ? 'Liquidar' : 'Abonar' }}</span>
                    @if (accionTipo === 'abonar') {
                      <input class="accion-inp" type="number" min="1" [(ngModel)]="accionMonto" placeholder="Monto">
                    } @else {
                      <b class="accion-monto">{{ fmtMonto(montoAccion(g)) }}</b>
                    }
                  </div>
                    <div class="accion-row">
                      <span class="accion-lbl">De dónde sale</span>
                      <div class="fuentes">
                        @for (f of fuentes(g.quincena); track f.id) {
                          <button type="button" class="fuente" [class.on]="accionFuente===f.id" [attr.aria-pressed]="accionFuente===f.id" (click)="accionFuente=f.id">{{ f.concepto }}</button>
                        }
                        @if (fuentes(g.quincena).length === 0) { <span class="fuente-empty">No hay ingresos cargados</span> }
                      </div>
                    </div>
                  <div class="accion-row accion-btns">
                    <button type="button" class="mini-btn" (click)="cancelarAccion()">Cancelar</button>
                    <button type="button" class="mini-btn liquidar" (click)="confirmarAccion(g)" [disabled]="montoAccion(g)<=0">Confirmar</button>
                  </div>
                </div>
              }
              @if (detalleGastoId === g.id) {
                <div class="detalle-abonos" (click)="$event.stopPropagation()">
                  @if (g.abonos?.length) {
                    @for (a of g.abonos; track a.id) {
                      <div class="detalle-abono">
                        <span>{{ a.fecha }} · {{ a.tipo === 'liquidacion' ? 'Liquidación' : 'Abono' }} · {{ fuenteLabel(a.fuente) }}</span>
                        <b>{{ fmtMonto(a.monto) }}</b>
                        <button type="button" class="mini-btn" (click)="eliminarAbono(g, a.id)">Eliminar</button>
                      </div>
                    }
                  } @else {
                    <div class="detalle-abono">Sin abonos registrados</div>
                  }
                </div>
              }
            }
            @if (gastos(q).length === 0) {
              <div class="empty">
                <ion-icon name="wallet-outline" aria-hidden="true"></ion-icon>
                <p>Todavía no hay gastos previstos en {{ esMensual ? 'el mes' : 'esta quincena' }}</p>
                <ion-button size="small" class="btn-add" (click)="openAddGastoModal(q)">Agregar gasto</ion-button>
              </div>
            }
          </div>
        </section>

        <!-- 4. Imprevistos -->
        <section class="panel">
          <div class="panel-head">
            <div class="panel-title">
              <span class="lbl">Imprevistos</span>
              <span class="count">{{ imprevistos(q).length }} este periodo</span>
            </div>
            <span class="money">{{ impTotal(q) | currency:'MXN':'symbol':'1.0-0' }}</span>
          </div>
          <div class="list imp-list">
            @for (i of imprevistos(q); track i.id){
              <div class="imp-row">
                <time class="imp-date" [attr.datetime]="i.fecha" [attr.aria-label]="impFechaLarga(i.fecha)">
                  <b>{{ impDia(i.fecha) }}</b>
                  <small>{{ impMes(i.fecha) }}</small>
                </time>
                <div class="imp-info">
                  <span class="imp-title">{{ i.descripcion }}</span>
                  <span class="imp-meta">
                    @if (i.fuente) { <span class="imp-tag">{{ fuenteLabel(i.fuente) }}</span> }
                    <span class="imp-tag" [class.pagada]="i.pagado" [class.pendiente]="!i.pagado">{{ i.pagado ? 'Pagado' : 'Pendiente' }}</span>
                  </span>
                </div>
                <span class="imp-amount">{{ i.importe | currency:'MXN':'symbol':'1.0-0' }}</span>
                <button type="button" class="del" (click)="confirmDeleteImp(i)" [attr.aria-label]="'Eliminar imprevisto ' + i.descripcion">
                  <ion-icon name="trash-outline" aria-hidden="true"></ion-icon>
                </button>
              </div>
            }
            @if(imprevistos(q).length===0){
              <div class="empty">
                <ion-icon name="alert-circle-outline" aria-hidden="true"></ion-icon>
                <p>Sin imprevistos registrados</p>
              </div>
            }
          </div>
          <div class="add-row">
            <ion-button size="small" class="btn-add" (click)="openAddImpModal(q)">
              <ion-icon slot="start" name="add-outline" aria-hidden="true"></ion-icon>Agregar imprevisto
            </ion-button>
          </div>
        </section>

        <!-- 5. Reparto por categoria con el mismo formato que el dashboard. -->
        <section class="card q-card" [class.collapsed]="isPrevistosCollapsed(q)">
          <button class="q-head" (click)="togglePrevistos(q)" [attr.aria-expanded]="!isPrevistosCollapsed(q)">
            <span class="head-left">
              <ion-icon [name]="isPrevistosCollapsed(q) ? 'chevron-down-outline' : 'chevron-up-outline'" aria-hidden="true"></ion-icon>
              <span class="lbl">Previsto por categoría</span>
            </span>
            <span class="head-right money">{{ previstos(q) | currency:'MXN':'symbol':'1.0-0' }}</span>
          </button>
          @if(!isPrevistosCollapsed(q)){
          <div class="q-body">
            <div class="tbl head th-2"><span>Categoría</span><span class="num">Previsto</span></div>
            @for (b of breakdown(q); track b.categoria.id){
              <div class="tbl th-2">
                <span class="cat"><i [style.background]="b.categoria.color" aria-hidden="true"></i>{{b.categoria.nombre}}</span>
                <span class="num">{{b.total | currency:'MXN':'symbol':'1.0-0'}}</span>
              </div>
            }
            <div class="tbl total th-2"><span>Total</span><span class="num">{{previstos(q) | currency:'MXN':'symbol':'1.0-0'}}</span></div>
          </div>
          }
        </section>
        <section class="card q-card" [class.collapsed]="isRealesCollapsed(q)">
          <button class="q-head" (click)="toggleReales(q)" [attr.aria-expanded]="!isRealesCollapsed(q)">
            <span class="head-left">
              <ion-icon [name]="isRealesCollapsed(q) ? 'chevron-down-outline' : 'chevron-up-outline'" aria-hidden="true"></ion-icon>
              <span class="lbl">Pagado por categoría</span>
            </span>
            <span class="head-right money">{{ reales(q) | currency:'MXN':'symbol':'1.0-0' }}</span>
          </button>
          @if(!isRealesCollapsed(q)){
          <div class="q-body">
            <div class="tbl head th-2"><span>Categoría</span><span class="num">Pagado</span></div>
            @for (b of breakdown(q); track b.categoria.id){
              <div class="tbl th-2">
                <span class="cat"><i [style.background]="b.categoria.color" aria-hidden="true"></i>{{b.categoria.nombre}}</span>
                <span class="num">{{realesCat(q,b.categoria.id) | currency:'MXN':'symbol':'1.0-0'}}</span>
              </div>
            }
            <div class="tbl total th-2"><span>Total</span><span class="num">{{reales(q) | currency:'MXN':'symbol':'1.0-0'}}</span></div>
          </div>
          }
        </section>
        }
    </div>
  </ion-content>
  `,
  styles: [`
  .bg{--background:var(--app-bg)}
  .container{padding:var(--sp-3);max-width:900px;margin:0 auto;display:flex;flex-direction:column;gap:var(--sp-3)}

  /* ------------------------------------------------------------------
     Periodo. Ademas del nombre, cada opcion dice cuantos gastos de esa
     quincena ya estan pagados: se compara sin tener que cambiar de una.
     ------------------------------------------------------------------ */
  .seg{display:flex;gap:8px;background:transparent;padding:0;border:none;box-shadow:none}
  .seg-btn{
    flex:1;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:1px;
    min-height:48px;padding:8px 10px;border:1px solid #dbe7f5;background:#fff;cursor:pointer;
    font-family:'Nunito', sans-serif;font-size:13px;font-weight:800;color:#47607f;
    border-radius:var(--radius-pill);box-shadow:0 3px 10px rgba(15,58,93,.04);transition:all .18s ease;
  }
  .seg-btn.on{background:var(--c-primary);color:#fff;border-color:var(--c-primary);box-shadow:0 8px 20px rgba(0,100,250,.3)}
  .seg-btn:focus-visible{outline:2px solid var(--c-primary);outline-offset:2px}
  .seg-num{font-family:'Nunito', sans-serif;font-size:10px;font-weight:700;letter-spacing:.02em;
    color:var(--text-faint);font-variant-numeric:tabular-nums}
  .seg-btn.on .seg-num{color:rgba(255,255,255,.82)}

  /* ------------------------------------------------------------------
     Cuanto va. Tarjeta azul claro con la cifra grande en azul, igual
     que el resumen del dashboard.
     ------------------------------------------------------------------ */
  .usage{background:var(--c-primary-bg);border-radius:var(--radius-lg);padding:10px 14px;
    box-shadow:var(--shadow);border:1px solid #cfe8ff}
  .usage-top{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}
  .usage-main{display:flex;align-items:baseline;flex-wrap:wrap;gap:2px 6px;min-width:0}
  .usage .lbl{color:#3f6ea8;font-size:10px}
  .usage-pct{font-size:24px;line-height:1.1;font-weight:900;
    color:var(--c-primary);font-variant-numeric:tabular-nums;font-family:var(--font-display)}
  .usage-side{display:flex;align-items:baseline;gap:6px;text-align:right;flex:none}
  .usage-side .money{font-size:13px;white-space:nowrap}
  .faltante{color:var(--warn)}
  .usage .progress{margin-top:8px;height:6px;background:#fff}
  .usage-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:8px}
  .usage-stats > div{display:flex;flex-direction:column;gap:0;padding:0 8px;
    border-left:1px solid #cfe8ff}
  .usage-stats > div:first-child{padding-left:0;border-left:none}
  .usage-stats b{font-size:13px;font-weight:800;color:var(--text-strong);font-variant-numeric:tabular-nums}
  /* Verde = ya pagado, ambar = todavia falta. Solo informacion, nunca adorno. */
  .money.ok{color:var(--ok)}
  .money.warn{color:var(--warn)}

  .panel{background:var(--surface);border-radius:var(--radius-lg);box-shadow:var(--shadow);
    border:1px solid var(--border);overflow:hidden}
  .panel-head{display:flex;justify-content:space-between;align-items:center;gap:var(--sp-2);
    padding:var(--sp-3) var(--sp-4);border-bottom:1px solid var(--border-subtle);flex-wrap:wrap}
  .panel-title{display:flex;flex-direction:column;gap:1px;min-width:0}
  .count{font-family:'Nunito', sans-serif;font-size:11px;font-weight:700;color:var(--text-faint)}
  /* Botones de accion de la cabecera: objetivo tactil comodo */
  .panel-head ion-button{margin:0;min-height:36px}

  /* Filas tipo lista en vez de tabla de 4 columnas.
     Las columnas fijas de 90px se desbordaban en pantalla angosta; con
     grid flexible el monto queda siempre a la derecha sin importar el ancho. */
  .list{display:flex;flex-direction:column}
  .li{display:block;padding:var(--sp-3) var(--sp-4);
    min-height:64px;border-bottom:1px solid var(--border-subtle)}
  .li:last-child{border-bottom:none}
  .li-edit{cursor:pointer;transition:background .15s ease}
  .li-edit:hover{background:var(--surface-sunken)}
  .li-edit:focus-visible{outline:2px solid var(--accent);outline-offset:-2px}
  .li.paid{background:var(--surface-sunken)}
  .li.paid .li-title{text-decoration:line-through;color:var(--text-faint)}
  .li-principal{display:flex;align-items:center;gap:var(--sp-3);min-width:0;flex-wrap:wrap}
  .li-title{flex:1 1 auto;font-size:14px;font-weight:600;color:var(--text-body);min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .li-sub{display:flex;align-items:center;gap:4px;font-size:11px;color:var(--text-faint)}
  .li-sub ion-icon{font-size:12px}
  .li-meta{display:flex;align-items:center;gap:6px;min-width:0;flex-wrap:wrap;margin-top:4px}
  /* Categoria como punto de color + texto: el chip con texto blanco sobre
     pastel no tenia contraste suficiente para leerse. */
  .li-cat{display:flex;align-items:center;gap:6px;font-family:'Nunito', sans-serif;
    font-size:11px;font-weight:700;color:var(--text-muted);min-width:0;white-space:nowrap}
  .li-cat-txt{min-width:0;overflow:hidden;text-overflow:ellipsis}
  .li-estado{flex:none;white-space:nowrap;padding:1px 6px;border:1px solid var(--border);border-radius:var(--radius-pill);font-family:'Nunito', sans-serif;font-size:11px;font-weight:700;color:var(--text-muted)}
  .li-estado.pagado{color:var(--ok);background:var(--ok-bg);border-color:#cfe8cf}
  .li-estado.pendiente{color:#8a6d00;background:#fffbeb;border-color:#fde68a}
  .li-estado.parcial{color:#c2410c;background:#fff7ed;border-color:#fed7aa}
  .li-abonado{font:700 11px/1.2 'Nunito',sans-serif;color:var(--warn);min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .li-abonado.ok{color:var(--ok)}
  .dot{width:8px;height:8px;border-radius:50%;flex:none}
  .li-amount{font-size:14px;font-weight:800;color:var(--text-strong);white-space:nowrap;
    font-variant-numeric:tabular-nums}
  .li-amount.ok{color:var(--ok)}
  .li-amount .gastado{color:var(--warn);font-weight:700}
  .hint{display:block;font-size:11px;color:var(--text-faint);padding:2px 16px 0}
  .li-actions{display:flex;gap:6px;flex:1 1 auto;flex-wrap:wrap;justify-content:flex-start}
  .mini-btn{border:1px solid var(--border);background:#fff;color:var(--text-body);font:700 11px/1 'Nunito',sans-serif;
    padding:6px 10px;border-radius:999px;cursor:pointer;min-height:28px}
  .mini-btn:hover:not(:disabled){background:var(--surface-sunken)}
  .mini-btn:disabled{opacity:.45;cursor:default}
  .mini-btn.liquidar{color:var(--ok);border-color:#cfe8cf;background:#f4fbf4}
  .mini-btn.abonar{color:var(--c-primary-dark);border-color:#cfe0ff;background:#f5f9ff}
  .icon-btn{display:flex;align-items:center;justify-content:center;flex:none;width:28px;height:28px;
    padding:0;border:1px solid var(--border);border-radius:var(--radius-pill);background:#fff;
    color:var(--text-muted);cursor:pointer}
  .icon-btn:hover{background:var(--surface-sunken)}
  .icon-btn:focus-visible{outline:2px solid var(--accent);outline-offset:1px}
  .icon-btn ion-icon{font-size:14px}
  .icon-btn.borrar:hover{background:var(--bad-bg);color:var(--bad)}
  .icon-btn.editar{margin-left:auto;border:0;background:transparent}
  .accion-panel{padding:10px 16px 12px;border-bottom:1px solid var(--border-subtle);background:#f8fbff;display:flex;flex-direction:column;gap:8px}
  .accion-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
  .accion-lbl{font:700 11px/1 'Nunito',sans-serif;color:var(--text-muted);min-width:78px}
  .accion-inp{width:130px;min-height:32px;padding:4px 10px;border:1px solid var(--border);border-radius:8px;font:700 13px/1 'Nunito',sans-serif}
  .accion-monto{font:800 13px/1 'Nunito',sans-serif;color:var(--text-strong)}
  .fuentes{display:flex;gap:6px;flex-wrap:wrap}
  .fuente{border:1px solid #d7e6f8;background:#fff;color:var(--text-body);font:700 11px/1 'Nunito',sans-serif;padding:6px 10px;border-radius:999px;cursor:pointer}
  .fuente.on{background:var(--c-primary);border-color:var(--c-primary);color:#fff}
  .fuente-empty{font:600 12px/1.3 'Nunito',sans-serif;color:var(--text-muted)}
  .accion-btns{justify-content:flex-end}
  .detalle-abonos{padding:6px 16px 10px;border-bottom:1px solid var(--border-subtle);background:#fff;display:flex;flex-direction:column;gap:4px}
  .detalle-abono{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font:700 11px/1.2 'Nunito',sans-serif;color:var(--text-muted)}
  .detalle-abono b{color:var(--text-strong);font-variant-numeric:tabular-nums}
  .del{display:flex;align-items:center;justify-content:center;flex:none;width:36px;height:36px;
    border:none;background:transparent;color:var(--text-faint);cursor:pointer;
    border-radius:var(--radius-sm);transition:background .15s ease, color .15s ease}
  .del ion-icon{font-size:16px}
  .del:hover{background:var(--bad-bg);color:var(--bad)}
  .del:focus-visible{outline:2px solid var(--bad);outline-offset:1px}

  /* Estado vacio con accion: antes solo era una linea de texto. */
  .empty{display:flex;flex-direction:column;align-items:center;gap:var(--sp-2);
    padding:var(--sp-6) var(--sp-4);text-align:center}
  .empty ion-icon{font-size:26px;color:var(--text-faint)}
  .empty p{margin:0;font-size:13px;color:var(--text-faint)}
  .empty ion-button{margin:var(--sp-1) 0 0;min-height:36px}

  .add-row{display:flex;justify-content:flex-end;padding:var(--sp-2) var(--sp-3);margin-top:4px}

  .card{background:var(--surface);border-radius:var(--radius-lg);box-shadow:var(--shadow);
    border:1px solid var(--border);overflow:hidden}
  .q-card{border-radius:16px}
  .q-head{width:100%;display:flex;justify-content:space-between;align-items:center;gap:8px;
    min-height:44px;padding:9px 14px;cursor:pointer;border:none;
    border-bottom:1px solid #eef3f9;background:#fff;font-family:inherit;text-align:left;
    transition:background .15s ease}
  .q-head:hover{background:#f7fbff}
  .card.collapsed .q-head{border-bottom:none}
  .q-head:focus-visible{outline:2px solid var(--c-primary);outline-offset:-2px}
  .head-left{display:flex;gap:6px;align-items:center;color:var(--c-primary);font-size:11px;font-weight:800}
  .head-left ion-icon{color:var(--c-primary);font-size:16px}
  .head-right{font-size:16px;font-weight:900;color:var(--c-text)}
  .q-body{padding:10px 14px 12px;display:flex;flex-direction:column;gap:8px;background:#fff}

  .tbl{display:grid;grid-template-columns:1fr auto;gap:8px;padding:7px 8px;
    border-bottom:1px solid #f1f5fa;font-size:12px;align-items:center;border-radius:10px}
  .tbl:hover:not(.head):not(.total){background:#f8fbff}
  .tbl .num{text-align:right;font-variant-numeric:tabular-nums;font-weight:700;color:#17365d}
  .tbl.th-2{grid-template-columns:1.3fr .7fr}
  .tbl.head{font-size:10px;font-weight:800;color:var(--c-green-dark);background:var(--c-green-bg);
    border-radius:10px;padding:7px 8px;border:1px solid #d8ecd8;letter-spacing:.02em;text-transform:uppercase}
  .tbl.total{font-weight:900;background:var(--c-primary-bg);border-radius:10px;
    border:1px solid #cfe8ff;margin-top:8px;padding:8px;color:var(--c-primary-dark)}
  .cat{display:flex;align-items:center;gap:6px;min-width:0;font-weight:700;color:#243b53}
  .cat i{width:10px;height:10px;border-radius:50%;display:inline-block;flex:none;box-shadow:0 1px 3px rgba(15,58,93,.1)}
  .money{font-variant-numeric:tabular-nums}

  .imp-list .imp-row{display:grid;grid-template-columns:52px minmax(0,1fr) auto 44px;
    grid-template-areas:"date info amount del";align-items:center;gap:var(--sp-3);
    padding:var(--sp-3) var(--sp-4);min-height:72px;border-bottom:1px solid var(--border-subtle)}
  .imp-row:last-child{border-bottom:none}
  .imp-date{grid-area:date;display:flex;flex-direction:column;align-items:center;justify-content:center;
    width:52px;min-height:52px;border:1px solid var(--border);border-radius:12px;
    background:var(--surface-sunken);color:var(--text-strong);font-family:'Nunito',sans-serif}
  .imp-date b{font-size:16px;line-height:1;font-weight:900;font-variant-numeric:tabular-nums}
  .imp-date small{margin-top:3px;font-size:10px;font-weight:800;color:var(--text-muted);text-transform:uppercase}
  .imp-info{grid-area:info;display:flex;flex-direction:column;gap:6px;min-width:0}
  .imp-title{font-size:14px;font-weight:700;color:var(--text-body);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .imp-meta{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0}
  .imp-tag{padding:2px 7px;border:1px solid var(--border);border-radius:999px;background:#fff;
    font:700 10px/1.4 'Nunito',sans-serif;color:var(--text-muted);white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis}
  .imp-tag.pagada{color:var(--ok);background:var(--ok-bg);border-color:#cfe8cf}
  .imp-tag.pendiente{color:#8a6d00;background:#fffbeb;border-color:#fde68a}
  .imp-amount{grid-area:amount;justify-self:end;font-size:14px;font-weight:800;color:var(--text-strong);
    white-space:nowrap;font-variant-numeric:tabular-nums}
  .imp-list .del{grid-area:del;width:44px;height:44px}

  @media (max-width:420px){
    .imp-list .imp-row{grid-template-columns:52px minmax(0,1fr) 44px;
      grid-template-areas:"date info del" "date amount del";row-gap:4px;padding:var(--sp-3)}
    .imp-amount{font-size:13px}
  }

  @media (prefers-reduced-motion: reduce){
    .li-edit,.del,.q-head{transition:none}
  }
  `]
})
export class GastosPage {
  /**
   * Periodo activo: una quincena, o el mes completo en modo mensual.
   * Se guarda para que al recargar o volver la selección se mantenga.
   */
  tab: Quincena = this.budget.periodos()[0];
  /** En modo mensual solo hay un bloque, el mes. */
  get esMensual(): boolean { return this.budget.getConfig().tipoPago === 'mensual'; }
  /** Los periodos que existen segun la config. */
  get periodos(): Quincena[] { return this.budget.periodos(); }
  /** Si el tipo de pago cambio, el tab puede apuntar a un periodo que ya no existe. */
  private corregirTab() {
    const actual = this.budget.getQuincenaActual();
    this.tab = this.periodos.includes(actual as Quincena) ? (actual as Quincena) : this.periodos[0];
  }
  setTab(q: Quincena) {
    this.tab = q;
    this.budget.setQuincenaActual(q);
  }
  ionViewWillEnter() { this.corregirTab(); }
  previstosCollapsed: Record<string, boolean> = { Q1: true, Q2: true, MEN: true };
  realesCollapsed: Record<string, boolean> = { Q1: true, Q2: true, MEN: true };
  isPrevistosCollapsed(q: string){ return !!this.previstosCollapsed[q]; }
  togglePrevistos(q: string){ this.previstosCollapsed[q] = !this.previstosCollapsed[q]; }
  isRealesCollapsed(q: string){ return !!this.realesCollapsed[q]; }
  toggleReales(q: string){ this.realesCollapsed[q] = !this.realesCollapsed[q]; }
  constructor(public budget: BudgetService, private modalCtrl: ModalController, private alertCtrl: AlertController, private cdr: ChangeDetectorRef){
    addIcons({ chevronDownOutline, chevronUpOutline, addOutline, chevronForwardOutline, trashOutline, walletOutline, alertCircleOutline, calendarOutline, informationCircleOutline });
    this.corregirTab();
    // Al restablecer con otro tipo de pago se corrige el periodo activo sin
    // depender de entrar y salir de la pantalla.
    this.budget.config$.subscribe(() => this.corregirTab());
    // Mantiene la selección sincronizada con dashboard y otras pantallas.
    this.budget.quincenaActual$.subscribe(() => { this.corregirTab(); this.cdr.markForCheck(); });
    // Refresca la lista cuando cambia un gasto (incluido el gastado parcial).
    this.budget.gastos$.subscribe(() => this.cdr.markForCheck());
    this.budget.categorias$.subscribe(() => this.cdr.markForCheck());
  }
  private ordenCategoria(id: string) {
    const i = this.budget.categorias.findIndex(c => c.id === id);
    return i < 0 ? this.budget.categorias.length : i;
  }
  gastos(q: Quincena) {
    return this.budget.getGastos(q)
      .slice()
      .sort((a, b) => this.ordenCategoria(a.categoriaId) - this.ordenCategoria(b.categoriaId));
  }
  imprevistos(q: Quincena) {
    return this.budget.getImprevistos(q)
      .slice()
      .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id.localeCompare(a.id));
  }
  impDia(fecha: string) { return this.impFecha(fecha).toLocaleDateString('es-MX', { day: '2-digit' }); }
  impMes(fecha: string) { return this.impFecha(fecha).toLocaleDateString('es-MX', { month: 'short' }).replace('.', ''); }
  impFechaLarga(fecha: string) { return this.impFecha(fecha).toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' }); }
  private impFecha(fecha: string) {
    const [anio, mes, dia] = fecha.split('-').map(Number);
    return anio && mes && dia ? new Date(anio, mes - 1, dia) : new Date();
  }
  previstos(q: Quincena) { return this.budget.resumenQuincena(q).previstos; }
  reales(q: Quincena) { return this.budget.resumenQuincena(q).reales; }
  faltante(q: Quincena) { return this.budget.resumenQuincena(q).pendiente; }
  impTotal(q: Quincena) { return this.budget.getImprevistos(q).reduce((s, i) => s + i.importe, 0); }
  pct(q: Quincena) { const r = this.budget.resumenQuincena(q); return r.previstos ? Math.round((r.reales / r.previstos) * 100) : 0; }
  /** Total de gastos de la quincena, para el contador del segmento. */
  total(q: Quincena) { return this.budget.getGastos(q).length; }
  /** Cuantos ya estan marcados como pagados. */
  pagados(q: Quincena) { return this.budget.getGastos(q).filter(g => this.estadoGasto(g) === 'Pagado').length; }
  /** Los que faltan por pagar: es la lista de pendientes real. */
  pendientes(q: Quincena) { return this.total(q) - this.pagados(q); }
  /** "Q1" -> "Quincena 1", "MEN" -> "Todo el mes". */
  etiqueta(q: Quincena): string {
    if (q === 'Q1') return 'Quincena 1';
    if (q === 'Q2') return 'Quincena 2';
    return 'Todo el mes';
  }
  breakdown(q: Quincena) { return [...this.budget.breakdownCategoria(q)].sort((a, b) => b.total - a.total); }
  /** Cuanto representa un monto dentro del total de la quincena. */
  share(monto: number, q: Quincena) { const p = this.previstos(q); return p ? Math.round((monto / p) * 100) : 0; }
  realesCat(q: Quincena, catId: string) { return this.budget.getGastos(q).filter(g => g.categoriaId === catId).reduce((s, g) => s + (Number(g.importeReal) || 0), 0); }
  catName(id: string) { return this.budget.nombreCategoria(id); }
  catColor(id: string) { return this.budget.colorCategoria(id); }
  estadoGasto(g: Gasto) { return this.budget.estadoGasto(g); }
  removeGasto(id: string) { this.budget.removeGasto(id); }
  detalleGastoId: string | null = null;
  toggleDetalle(g: Gasto) { this.detalleGastoId = this.detalleGastoId === g.id ? null : g.id; }
  accionGastoId: string | null = null;
  accionTipo: 'abonar' | 'liquidar' | null = null;
  accionMonto: number | null = null;
  accionFuente: string = '';

  fuentes(q: Quincena) { return this.budget.getIngresos(q); }

  abrirAccion(g: Gasto, tipo: 'abonar' | 'liquidar') {
    if (this.estadoGasto(g) === 'Pagado') return;
    if (this.accionGastoId === g.id && this.accionTipo === tipo) { this.cancelarAccion(); return; }
    const gastado = Number(g.importeReal) || 0;
    const pendiente = Math.max(0, g.previsto - gastado);
    this.accionGastoId = g.id;
    this.accionTipo = tipo;
    this.accionMonto = tipo === 'liquidar' ? pendiente : null;
    this.accionFuente = this.fuentes(g.quincena)[0]?.id ?? '';
  }
  cancelarAccion() { this.accionGastoId = null; this.accionTipo = null; this.accionMonto = null; this.accionFuente = ''; }
  montoAccion(g: Gasto): number {
    const gastado = Number(g.importeReal) || 0;
    const pendiente = Math.max(0, g.previsto - gastado);
    if (this.accionTipo === 'liquidar') return pendiente;
    const abono = Number(this.accionMonto) || 0;
    return Math.min(pendiente, Math.max(0, abono));
  }
  private async avisarSaldoInsuficiente(q: Quincena, fuente: string, monto: number) {
    const nombre = this.budget.nombreFuente(fuente);
    const saldo = this.budget.saldoFuente(q, fuente);
    const alert = await this.alertCtrl.create({
      header: 'Saldo insuficiente',
      message: `No se puede descontar ${this.fmtMonto(monto)} de ${nombre} porque solo hay ${this.fmtMonto(saldo)} disponibles en esa fuente. Elige otra fuente o reduce el monto.`,
      buttons: ['Entendido'],
    });
    await alert.present();
  }
  async confirmarAccion(g: Gasto) {
    if (this.accionGastoId !== g.id || !this.accionTipo) return;
    const aplicado = this.montoAccion(g);
    if (aplicado <= 0) return;
    const solicitado = this.accionTipo === 'liquidar' ? aplicado : Number(this.accionMonto) || 0;
    if (this.budget.saldoFuente(g.quincena, this.accionFuente) < solicitado) {
      await this.avisarSaldoInsuficiente(g.quincena, this.accionFuente, solicitado);
      return;
    }
    const ok = this.budget.registrarAbonoGasto(g.id, aplicado, this.accionFuente, this.accionTipo === 'liquidar' ? 'liquidacion' : 'abono');
    if (!ok) {
      await this.avisarSaldoInsuficiente(g.quincena, this.accionFuente, solicitado);
      return;
    }
    this.cancelarAccion();
  }
  eliminarAbono(g: Gasto, abonoId: string) { this.budget.eliminarAbonoGasto(g.id, abonoId); }
  async confirmarLimpiarAbonos(g: Gasto) {
    const alert = await this.alertCtrl.create({
      header: '¿Limpiar pago?',
      message: `Se quitará el pago de "${g.descripcion}", ya sea por abonos o por liquidación, y volverá a estar pendiente. El dinero se sumará de nuevo al ingreso que se haya seleccionado.`,
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        { text: 'Limpiar', role: 'destructive', handler: () => this.budget.limpiarAbonosGasto(g.id) },
      ],
    });
    await alert.present();
  }
  fuenteLabel(id: string) { return this.budget.nombreFuente(id); }
  fmtMonto(n: number) { return n.toLocaleString('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 }); }
  async openAddGastoModal(q: Quincena) {
    const categorias = this.budget.getCategorias();
    const modal = await this.modalCtrl.create({ component: GastoModalComponent, cssClass: 'dialog-modal', componentProps: { categorias, categoriaId: categorias[0]?.id ?? '' } });
    await modal.present();
    const { data } = await modal.onWillDismiss();
    if (data) {
      this.budget.addGasto({ quincena: q, categoriaId: data.categoriaId, descripcion: data.descripcion, previsto: data.previsto, importeReal: 0, abonos: [], pagado: false, tipo: 'fijo' });
      this.budget.recargarGastos();
      this.cdr.detectChanges();
    }
  }
  /** Edita un gasto existente. Antes no habia forma: solo agregar y borrar. */
  async openEditGastoModal(g: Gasto) {
    const modal = await this.modalCtrl.create({
      component: GastoModalComponent,
      cssClass: 'dialog-modal',
      componentProps: {
        isEdit: true,
        categorias: this.budget.getCategorias(),
        categoriaId: g.categoriaId,
        descripcion: g.descripcion,
        previsto: g.previsto,
        // Se pasa el estado original aparte para que el modal pueda mostrar
        // el "antes" de cada campo y el resumen de lo que va a cambiar.
        originalCategoriaId: g.categoriaId,
        originalDescripcion: g.descripcion,
        originalPrevisto: g.previsto,
      },
    });
    await modal.present();
    const { data } = await modal.onWillDismiss();
    if (!data) return;
    this.budget.updateGasto(g.id, { categoriaId: data.categoriaId, descripcion: data.descripcion, previsto: data.previsto });
  }
  async openAddImpModal(q: Quincena) {
    const modal = await this.modalCtrl.create({
      component: ImprevistoModalComponent,
      cssClass: 'dialog-modal',
      componentProps: { fuentes: this.fuentes(q) },
    });
    await modal.present();
    const { data } = await modal.onWillDismiss();
    if (data) {
      const ok = this.budget.addImprevisto({ quincena: q, fecha: data.fecha, importe: data.importe, descripcion: data.descripcion, pagado: false, fuente: data.fuente });
      if (!ok) {
        await this.avisarSaldoInsuficiente(q, data.fuente, Number(data.importe) || 0);
        return;
      }
      this.budget.recargarImprevistos();
      this.cdr.detectChanges();
    }
  }
  toggleImp(id: string) { this.budget.toggleImprevisto(id); }
  removeImp(id: string) { this.budget.removeImprevisto(id); }

  /**
   * Borrar es destructivo y estaba a un clic de distancia del tap sobre la
   * fila: por eso pide confirmacion y dice que se pierde exactamente.
   */
  async confirmDeleteGasto(g: Gasto) {
    const alert = await this.alertCtrl.create({
      header: '¿Eliminar gasto?',
      message: `Se borra "${g.descripcion}" de esta quincena. No se puede deshacer.`,
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        { text: 'Eliminar', role: 'destructive', handler: () => this.budget.removeGasto(g.id) },
      ],
    });
    await alert.present();
  }

  /** Misma confirmacion para los imprevistos. */
  async confirmDeleteImp(i: Imprevisto) {
    const alert = await this.alertCtrl.create({
      header: '¿Eliminar imprevisto?',
      message: `Se borra "${i.descripcion}" del registro de esta quincena. No se puede deshacer.`,
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        { text: 'Eliminar', role: 'destructive', handler: () => {
          this.budget.removeImprevisto(i.id);
          this.budget.recargarImprevistos();
          this.cdr.detectChanges();
        } },
      ],
    });
    await alert.present();
  }
}
