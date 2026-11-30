import { Component, Input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IonHeader, IonToolbar, IonTitle, IonContent, IonButton, IonInput, IonButtons, IonIcon, IonText, IonSelect, IonSelectOption, ModalController, AlertController, ToastController } from '@ionic/angular';
import { CurrencyPipe } from '@angular/common';
import { BudgetService } from '../../core/services/budget.service';
import { addIcons } from 'ionicons';
import { addOutline, cashOutline, eyeOutline, createOutline, chevronForwardOutline, cardOutline } from 'ionicons/icons';

@Component({
  selector: 'app-mov-modal',
  standalone: true,
  imports: [IonHeader, IonToolbar, IonTitle, IonContent, IonInput, IonSelect, IonSelectOption, IonButton, IonButtons, IonText, FormsModule],
  template: `
  <ion-header><ion-toolbar><ion-title>{{ isEdit ? 'Editar movimiento' : 'Nuevo movimiento' }}</ion-title><ion-buttons slot="end"><ion-button (click)="cancel()">Cerrar</ion-button></ion-buttons></ion-toolbar></ion-header>
  <ion-content class="ion-padding">
    <ion-input label="Fecha" labelPlacement="stacked" type="date" [(ngModel)]="fecha"></ion-input>
    <ion-input label="Descripción" labelPlacement="stacked" [(ngModel)]="descripcion" placeholder="Ej.Compra en línea"></ion-input>
    <ion-select label="Tipo" labelPlacement="stacked" [(ngModel)]="tipo"><ion-select-option value="compras">Compras</ion-select-option><ion-select-option value="abono">Abono</ion-select-option></ion-select>
    <ion-input label="Monto ($)" labelPlacement="stacked" type="number" [(ngModel)]="monto"></ion-input>
    <!-- Antes el guardar no hacia nada si faltaba algo: ahora se ve que falta. -->
    @if(error){ <ion-text color="danger" class="err">{{ error }}</ion-text> }
    <div style="display:flex;gap:8px;margin-top:20px">
      @if(isEdit){ <ion-button color="danger" fill="outline" (click)="remove()" style="flex:1">Eliminar</ion-button> }
      <ion-button class="btn-add" (click)="save()" style="flex:1">{{isEdit?'Guardar':'Agregar'}}</ion-button>
    </div>
  </ion-content>
  `,
  styles: [`.err{display:block;margin:8px 0 0;font-size:13px}`],
})
export class MovModalComponent {
  @Input() fecha: string = new Date().toISOString().slice(0,10);
  @Input() descripcion: string = '';
  @Input() tipo: string = 'compras';
  @Input() monto: any = 0;
  @Input() isEdit: boolean = false;
  error = '';
  constructor(private modalCtrl: ModalController) {}
  cancel(){ this.modalCtrl.dismiss(null); }
  remove(){ this.modalCtrl.dismiss({ remove: true }); }
  save(){
    if (!this.descripcion?.trim()) { this.error = 'Escribe una descripción'; return; }
    if (this.monto === null || this.monto === '' || Number(this.monto) <= 0) { this.error = 'Escribe un monto válido'; return; }
    this.error = '';
    const compras = this.tipo==='compras' ? Number(this.monto)||0 : 0;
    const abonos = this.tipo==='abono' ? Number(this.monto)||0 : 0;
    this.modalCtrl.dismiss({ fecha:this.fecha, descripcion:this.descripcion.trim(), compras, abonos });
  }
}

@Component({
  selector: 'app-movimientos',
  standalone: true,
  imports: [IonHeader, IonToolbar, IonTitle, IonContent, IonButton, IonIcon, FormsModule, CurrencyPipe],
  template: `
  <ion-header><ion-toolbar><ion-title>Movimientos TC</ion-title></ion-toolbar></ion-header>
  <ion-content class="bg">
    <div class="container">

      <!-- Configuracion: tarjeta hero como "Me deben" -->
      <div class="card head-card">
        <span class="lbl">Saldo de la tarjeta</span>
        <b class="money big">{{ saldoFinal | currency:'MXN':'symbol':'1.0-0' }}</b>
        <div class="tarjeta-num">
          <span class="lbl">Número de tarjeta</span>
          <input class="num-inp" type="text" [ngModel]="numeroTarjetaDraft" (ngModelChange)="numeroTarjetaDraft=$event"
                 (change)="guardarNumeroTarjeta()" (blur)="guardarNumeroTarjeta()"
                 placeholder="Agregar número" aria-label="Número de tarjeta">
        </div>
        <div class="stats">
          <div class="stat"><span class="lbl">Corte</span><b class="money">día {{cfg.fechaCorte}}</b></div>
          <div class="stat"><span class="lbl">Pago</span><b class="money">día {{cfg.fechaPago}}</b></div>
          <div class="stat"><span class="lbl">PPNGI</span><b class="money">{{cfg.ppngi | currency:'MXN':'symbol':'1.0-0'}}</b></div>
        </div>
        <div style="margin-top:12px;display:flex;justify-content:flex-end">
          <ion-button size="small" class="btn-add" (click)="editConfig()">
            <ion-icon slot="start" name="create-outline" aria-hidden="true"></ion-icon>Editar configuración
          </ion-button>
        </div>
      </div>

      <div class="card">
        <header class="head">
          <div class="panel-title">
            <span class="lbl">Movimientos</span>
            <span class="count">{{ rows.length }} registros</span>
          </div>
          <ion-button size="small" class="btn-add" (click)="openAdd()">
            <ion-icon slot="start" name="add-outline" aria-hidden="true"></ion-icon>Agregar
          </ion-button>
        </header>
        <div class="totals">
          <div class="tot"><span class="lbl">Compras</span><b class="money out">{{ totalCompras | currency:'MXN':'symbol':'1.0-0' }}</b></div>
          <div class="tot"><span class="lbl">Abonos</span><b class="money in">{{ totalAbonos | currency:'MXN':'symbol':'1.0-0' }}</b></div>
          <div class="tot"><span class="lbl">Saldo</span><b class="money">{{ saldoFinal | currency:'MXN':'symbol':'1.0-0' }}</b></div>
        </div>
        <div class="list">
          @for (r of rows; track r.id){
            <div class="li row-click" role="button" tabindex="0"
                 [attr.aria-label]="'Editar movimiento ' + r.descripcion" (click)="edit(r.orig)" (keydown.enter)="edit(r.orig)">
              <div class="li-body">
                <span class="li-title">{{ r.descripcion }}</span>
                <span class="li-sub">{{ fechaCorta(r.fecha) }}</span>
              </div>
              <div class="li-moves">
                @if (r.compras) { <span class="move out">−{{ r.compras | currency:'MXN':'symbol':'1.0-0' }}</span> }
                @if (r.abonos) { <span class="move in">+{{ r.abonos | currency:'MXN':'symbol':'1.0-0' }}</span> }
              </div>
              <span class="li-saldo">{{ r.saldo | currency:'MXN':'symbol':'1.0-0' }}</span>
              <ion-icon class="li-chev" name="chevron-forward-outline" aria-hidden="true"></ion-icon>
            </div>
          }
          @if(rows.length===0){
            <div class="empty">
              <ion-icon name="card-outline" aria-hidden="true"></ion-icon>
              <p>Sin movimientos</p>
              <ion-button size="small" class="btn-add" (click)="openAdd()">Agregar movimiento</ion-button>
            </div>
          }
        </div>
      </div>
    </div>
  </ion-content>
  `,
  styles: [`
  .bg{--background:var(--app-bg)}
  .container{padding:var(--sp-3);max-width:900px;margin:0 auto;display:flex;flex-direction:column;gap:var(--sp-3)}
  .card{background:var(--surface);border-radius:var(--radius-lg);box-shadow:var(--shadow);border:1px solid var(--border);overflow:hidden}

  /* Misma cabecera que en gastos y deudas: etiqueta + cuantos a la
     izquierda y la accion a la derecha */
  .head{display:flex;justify-content:space-between;align-items:center;gap:var(--sp-2);
    padding:var(--sp-3) var(--sp-4);border-bottom:1px solid var(--border-subtle);flex-wrap:wrap}
  .panel-title{display:flex;flex-direction:column;gap:1px;min-width:0}
  .count{font-family:'Nunito', sans-serif;font-size:11px;font-weight:700;color:var(--text-faint)}
  .head ion-button{margin:0;min-height:34px}

  .head-card{padding:12px 14px!important;gap:2px}
  .head-card > .lbl{color:#3f6ea8;font-size:11px;font-weight:800;letter-spacing:.01em}
  .head-card .money.big{margin-top:1px;font-size:30px;line-height:1.15;letter-spacing:-.03em;color:var(--c-primary);
    font-family:var(--font-display);font-weight:900;font-variant-numeric:tabular-nums}
  .tarjeta-num{display:flex;align-items:center;gap:8px;margin-top:8px;padding:7px 9px;
    background:#f5f9ff;border:1px solid #dceeff;border-radius:10px}
  .tarjeta-num .lbl{font-size:9px;font-weight:800;text-transform:uppercase;letter-spacing:.04em;color:#5f7392;white-space:nowrap}
  .tarjeta-num .num-inp{flex:1;min-width:0;border:0;background:transparent;text-align:right;
    font-family:var(--font-display);font-size:14px;font-weight:800;color:var(--c-primary-dark);font-variant-numeric:tabular-nums}
  .tarjeta-num .num-inp::placeholder{color:var(--text-faint);font-family:'Nunito',sans-serif;font-weight:600}
  .tarjeta-num .num-inp:focus-visible{outline:2px solid var(--c-primary);outline-offset:2px;border-radius:6px}
  .head-card .stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:8px;
    padding-top:8px;border-top:1px solid #cfe8ff}
  .head-card .stat{display:flex;flex-direction:column;gap:1px;min-width:0;padding:3px 0;
    background:transparent;border:0;border-bottom:1px solid #dceeff;border-radius:0;box-shadow:none}
  .head-card .stat .lbl{font-size:9px;font-weight:800;text-transform:uppercase;letter-spacing:.04em;color:#5f7392;white-space:nowrap}
  .head-card .stat b.money{font-family:var(--font-display);font-size:14px;font-weight:900;color:var(--c-primary-dark);
    font-variant-numeric:tabular-nums;white-space:nowrap}

  .list{display:flex;flex-direction:column}

  /* Compras y abonos van apilados con signo explicito (+ / −) en vez de
     dos columnas mas un saldo. En mobile se lee mejor y no hay que
     recordar que columna era cada una. */
  .li{display:flex;align-items:center;gap:var(--sp-3);padding:var(--sp-3) var(--sp-4);
    min-height:56px;border-bottom:1px solid var(--border-subtle);text-align:left;width:100%;
    background:transparent;border-left:none;border-right:none;border-top:none;font-family:inherit}
  .li:last-child{border-bottom:none}
  .li-body{display:flex;flex-direction:column;gap:3px;flex:1;min-width:0}
  .li-title{font-size:14px;font-weight:600;color:var(--text-body);overflow-wrap:anywhere}
  .li-sub{font-size:11px;color:var(--text-faint)}
  .li-moves{display:flex;flex-direction:column;align-items:flex-end;gap:2px;flex:none}
  .move{font-size:12px;font-weight:700;white-space:nowrap;font-variant-numeric:tabular-nums}
  .move.in{color:var(--ok)}
  .move.out{color:var(--bad)}
  .li-saldo{font-size:14px;font-weight:800;color:var(--text-strong);white-space:nowrap;
    min-width:88px;text-align:right;flex:none;font-variant-numeric:tabular-nums}
  /* Flecha: la fila se edita al tocarla */
  .li-chev{flex:none;font-size:16px;color:var(--text-faint)}
  .row-click{cursor:pointer;transition:background .15s ease}
  .row-click:hover{background:var(--surface-sunken)}
  .row-click:focus-visible{outline:2px solid var(--accent);outline-offset:-2px}

  /* Totales antes del listado: quedan visibles aunque haya muchos registros */
  .totals{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;
    padding:8px 14px;border-bottom:1px solid var(--border-subtle)}
  .tot{display:flex;flex-direction:column;gap:1px;min-width:0;padding:2px 0}
  .tot .lbl{font-size:9px;font-weight:800;text-transform:uppercase;letter-spacing:.04em;color:var(--c-muted)}
  .tot b{font-family:var(--font-display);font-size:14px;font-weight:900;color:var(--text-strong);
    font-variant-numeric:tabular-nums;white-space:nowrap}
  .tot b.in{color:var(--ok)}
  .tot b.out{color:var(--bad)}

  /* Estado vacio con accion directa */
  .empty{display:flex;flex-direction:column;align-items:center;gap:var(--sp-2);
    padding:var(--sp-6) var(--sp-4);text-align:center}
  .empty ion-icon{font-size:26px;color:var(--text-faint)}
  .empty p{margin:0;font-size:13px;color:var(--text-faint)}
  .empty ion-button{margin:var(--sp-1) 0 0;min-height:36px}

  @media (prefers-reduced-motion: reduce){
    .row-click{transition:none}
  }
  `]
})
export class MovimientosPage {
  cfg = this.budget.getMovConfig();
  numeroTarjetaDraft = this.cfg.numeroTarjeta || '';
  movimientos: any[] = [];
  rows: any[] = [];
  totalCompras = 0;
  totalAbonos = 0;
  saldoFinal = 0;
  constructor(private budget: BudgetService, private modalCtrl: ModalController, private alertCtrl: AlertController, private toastCtrl: ToastController){
    addIcons({ addOutline, cashOutline, eyeOutline, createOutline, chevronForwardOutline, cardOutline });
    this.refresh();
    this.budget.movimientos$.subscribe(()=>this.refresh());
    this.budget.movConfig$.subscribe(c=>{ this.cfg=c; this.numeroTarjetaDraft=c.numeroTarjeta || ''; });
  }
  /** Fechas en ISO a formato local corto, igual que en las otras pestañas. */
  private readonly fmtFecha = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short', year: 'numeric' });
  fechaCorta(iso: string): string {
    if (!iso) return '';
    const d = new Date(iso + 'T00:00:00');
    if (isNaN(d.getTime())) return iso;
    return this.fmtFecha.format(d).replace(/\.$/, '');
  }
  guardarNumeroTarjeta(){
    const numeroTarjeta = String(this.numeroTarjetaDraft || '').trim();
    if (numeroTarjeta === (this.cfg.numeroTarjeta || '')) return;
    this.budget.setMovConfig({ ...this.cfg, numeroTarjeta });
  }
  refresh(){
    this.cfg = this.budget.getMovConfig();
    this.numeroTarjetaDraft = this.cfg.numeroTarjeta || '';
    this.movimientos = this.budget.getMovimientos();
    let saldo = 19800;
    const sorted = [...this.movimientos].sort((a,b)=> a.fecha.localeCompare(b.fecha));
    this.rows = sorted.map(m=>{
      const isSaldoIni = m.descripcion.toLowerCase().includes('saldo inicial');
      if(isSaldoIni){
        saldo = 19800;
        return { ...m, orig:m, saldo };
      }
      saldo = saldo + (Number(m.compras)||0) - (Number(m.abonos)||0);
      return { ...m, orig:m, saldo };
    });
    this.totalCompras = this.rows.reduce((s,m)=>s+(Number(m.compras)||0),0);
    this.totalAbonos = this.rows.reduce((s,m)=>s+(Number(m.abonos)||0),0);
    this.saldoFinal = this.rows.length ? this.rows[this.rows.length-1].saldo : 19800;
  }
  async openAdd(){
    const modal = await this.modalCtrl.create({ component: MovModalComponent });
    await modal.present();
    const { data } = await modal.onWillDismiss();
    if(data && data.descripcion){
      this.budget.addMovimiento({ fecha: data.fecha, descripcion: data.descripcion, compras: data.compras, abonos: data.abonos });
    }
  }
  async edit(m:any){
    const tipo = (Number(m.abonos)||0) > 0 ? 'abono' : 'compras';
    const monto = tipo==='abono' ? m.abonos : m.compras;
    const modal = await this.modalCtrl.create({ component: MovModalComponent, componentProps:{ fecha:m.fecha, descripcion:m.descripcion, tipo, monto, isEdit:true } });
    await modal.present();
    const { data } = await modal.onWillDismiss();
    if(data?.remove){ this.budget.removeMovimiento(m.id); return; }
    if(data && data.descripcion){
      this.budget.updateMovimiento(m.id, { fecha:data.fecha, descripcion:data.descripcion, compras:data.compras, abonos:data.abonos });
    }
  }
  async editConfig(){
    const alert = await this.alertCtrl.create({
      header: 'Configuración',
      inputs: [
        { name:'corte', type:'number', value:String(this.cfg.fechaCorte), placeholder:'Fecha corte' },
        { name:'pago', type:'number', value:String(this.cfg.fechaPago), placeholder:'Fecha pago' },
        { name:'ppngi', type:'number', value:String(this.cfg.ppngi), placeholder:'PPNGI' },
        { name:'numeroTarjeta', type:'text', value:this.cfg.numeroTarjeta || '', placeholder:'Número de tarjeta' },
      ],
      buttons: [
        { text:'Cancelar', role:'cancel' },
        { text:'Guardar', handler: (d)=>{
            this.budget.setMovConfig({ fechaCorte:Number(d.corte)||13, fechaPago:Number(d.pago)||6, ppngi:Number(d.ppngi)||1280, numeroTarjeta:String(d.numeroTarjeta || '').trim() });
            return true;
          }
        }
      ]
    });
    await alert.present();
  }
}
