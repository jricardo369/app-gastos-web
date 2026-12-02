import { Component, inject, ChangeDetectorRef } from '@angular/core';
import { IonHeader, IonToolbar, IonTitle, IonContent, IonIcon, IonButton, IonButtons, ToastController } from '@ionic/angular';
import { CurrencyPipe } from '@angular/common';
import { Router } from '@angular/router';
import { BudgetService } from '../../core/services/budget.service';
import { AuthService } from '../../core/services/auth.service';
import { BackupService } from '../../core/services/backup.service';
import { FiltroQuincena } from '../../core/models/budget.model';
import { addIcons } from 'ionicons';
import { chevronDownOutline, chevronUpOutline, chevronForwardOutline, personCircleOutline, trendingUpOutline, trendingDownOutline, cloudUploadOutline, checkmarkDoneOutline } from 'ionicons/icons';
import pkg from '../../../../package.json';

/** Versión desde package.json: una sola fuente, no se desincroniza. */
const APP_VERSION = pkg['version'];

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [IonHeader, IonToolbar, IonTitle, IonContent, IonIcon, IonButton, IonButtons, CurrencyPipe],
  template: `
  <ion-header class="hdr">
    <ion-toolbar>
      <ion-buttons slot="start">
        <ion-button fill="clear" (click)="go('/tabs/perfil')" aria-label="Ver perfil">
          <ion-icon name="person-circle-outline" aria-hidden="true"></ion-icon>
        </ion-button>
      </ion-buttons>
      <ion-title>
        <div class="title-wrap">
          <span>Dashboard</span><small>{{today}} · v{{version}}</small>
        </div>
      </ion-title>
    </ion-toolbar>
  </ion-header>

  <ion-content class="bg">
    <div class="container">

      <!-- 1. Selector de periodo: decide que muestra todo lo de abajo.
            En modo mensual no hay quincenas que elegir, asi que solo queda
            "Todo el mes". -->
      <div class="seg" role="group" aria-label="Periodo">
        <button type="button" class="seg-btn" [class.on]="quincenaActual==='TODO'" [attr.aria-pressed]="quincenaActual==='TODO'" (click)="setActual('TODO')">Todo el mes</button>
        @if (!esMensual) {
          <button type="button" class="seg-btn" [class.on]="quincenaActual==='Q1'" [attr.aria-pressed]="quincenaActual==='Q1'" (click)="setActual('Q1')">Quincena 1</button>
          <button type="button" class="seg-btn" [class.on]="quincenaActual==='Q2'" [attr.aria-pressed]="quincenaActual==='Q2'" (click)="setActual('Q2')">Quincena 2</button>
        }
      </div>

      <!-- 2. Resumen del periodo: cuanto recibis, cuanto pensabas gastar,
            cuanto gastaste de verdad y cuanto te queda. Los cuatro numeros
            salen del periodo elegido arriba: en "Todo el mes" es la suma de
            Q1+Q2 (o el mes completo), en una quincena es solo esa. -->
      <div class="card resumen" [class.res-cerca]="saldoCercaDeCero" [class.res-neg]="sobranteGlobal < 0">
        <div class="res-hero">
          <span class="lbl res-estado">
            <ion-icon [name]="sobranteGlobal < 0 ? 'trending-down-outline' : 'trending-up-outline'" aria-hidden="true"></ion-icon>
            {{ etiquetaPeriodoPrevisto }}
          </span>
          <b class="res-monto">{{ sobranteGlobal | currency:'MXN':'symbol':'1.0-0' }}</b>
          <span class="count">{{ enModoDirectos ? 'ingreso total − directos' : 'ingreso total − previstos − directos' }}</span>
        </div>

        <button type="button" class="stat-link res-ver" (click)="go('/tabs/ingresos')" aria-label="Ver ingresos">
          Ver ingresos
          <ion-icon name="chevron-forward-outline" aria-hidden="true"></ion-icon>
        </button>

        <!-- Medidor: cuanto de lo recibido ya se gasto. La marca dice donde
             deberia estar el gasto si se cumple lo planeado. -->
        <div class="med" [class.pasado]="gastoRealGlobal > planeadoGlobal" [class.excedido]="gastoRealGlobal > ingresoTotalGlobal">
          <div class="med-track" role="img"
               [attr.aria-label]="'Gastaste el ' + pctReal + '% de lo recibido. Lo planeado marca el ' + pctPlaneado + '%'">
            <div class="med-fill" [style.width.%]="anchoReal"></div>
          </div>
          <div class="med-mark" [style.left.%]="posMarca" aria-hidden="true"></div>
          <div class="med-pie">
            <span class="count">Gastaste {{ gastoRealGlobal | currency:'MXN':'symbol':'1.0-0' }} de {{ ingresoTotalGlobal | currency:'MXN':'symbol':'1.0-0' }} que recibiste</span>
            <span class="count"><i class="med-tick" aria-hidden="true"></i> planeado {{ pctPlaneado }}%</span>
          </div>
        </div>

        <!-- Las cuatro cifras del calculo de arriba, en el mismo orden:
             el ingreso menos lo previsto menos los variables es lo que sobra. -->
        <div class="res-stats">
          <div class="stat stat-ingreso">
            <span class="lbl">Ingreso total</span>
            <b class="money">{{ ingresoTotalGlobal | currency:'MXN':'symbol':'1.0-0' }}</b>
          </div>
          @if (!enModoDirectos) {
            <div class="stat">
              <span class="lbl">Gastos previstos totales</span>
              <b class="money">{{ previstoGlobal | currency:'MXN':'symbol':'1.0-0' }}</b>
            </div>
          }
          <div class="stat">
            <span class="lbl">Gastos directos totales</span>
            <b class="money">{{ imprevistosGlobal | currency:'MXN':'symbol':'1.0-0' }}</b>
          </div>
          @if (!enModoDirectos) {
            <div class="stat">
              <span class="lbl">Gastos reales totales</span>
              <b class="money">{{ gastoRealGlobal | currency:'MXN':'symbol':'1.0-0' }}</b>
            </div>
          }
        </div>
      </div>

      <!-- 3. Detalle por quincena -->
      <span class="section-title">Detalle</span>
      <div class="grid2">
        @for (q of filteredQs; track q) {
        <div class="card q-card" [class.collapsed]="isCollapsed(q)">
          <button class="q-head" (click)="toggleCollapse(q)" [attr.aria-expanded]="!isCollapsed(q)">
            <span class="head-left">
              <ion-icon [name]="isCollapsed(q) ? 'chevron-down-outline' : 'chevron-up-outline'" aria-hidden="true"></ion-icon>
              <span class="lbl">{{ etiquetaQuincena(q) }}</span>
            </span>
            <span class="head-right money">{{ ingreso(q) | currency:'MXN':'symbol':'1.0-0' }}</span>
          </button>
          @if(!isCollapsed(q)){
          <div class="q-body">
            <div class="q-stats">
              @if (enModoDirectos) {
                <div class="stat"><span class="lbl">Gastos directos</span><b class="money">{{ imprevistos(q) | currency:'MXN':'symbol':'1.0-0' }}</b></div>
              } @else {
                <div class="stat"><span class="lbl">Gastos previstos</span><b class="money">{{ previstos(q) | currency:'MXN':'symbol':'1.0-0' }}</b></div>
              }
              @if (!enModoDirectos) {
                <div class="stat"><span class="lbl">Gastado real</span><b class="money">{{ reales(q) | currency:'MXN':'symbol':'1.0-0' }}</b></div>
              }
            </div>
            @if (!enModoDirectos) {
              <div class="progress" role="progressbar" [attr.aria-valuenow]="pct(q)" aria-valuemin="0" aria-valuemax="100"
                   [attr.aria-label]="'Avance del previsto de la ' + etiquetaQuincena(q)">
                <div [style.width.%]="pct(q)"></div>
              </div>
              <span class="usage-rest">{{ pct(q) }}% del previsto</span>
            }

            @if (!enModoDirectos && pendiente(q) > 0) {
              <div class="row"><span>Falta por gastar</span><b>{{ pendiente(q) | currency:'MXN':'symbol':'1.0-0' }}</b></div>
            }

            <!-- Letrero de la quincena. Es la formula de la hoja, tal cual:
                 D3  = lo que traes = suma de los saldos de tus ingresos
                 D12 = saldo total = ingreso total - gastos reales - imprevistos
                 =SI(D3<D12,"FALTA DINERO",SI(D3>D12,"TENGO DE MAS","TODO BIEN"))
                 Abajo se ven las cifras de la cuenta completa, para poder
                 revisarla sin salir a adivinarla. -->
            <div class="flag" [class.flag-sobra]="cuadre(q)==='sobra'" [class.flag-falta]="cuadre(q)==='falta'" [class.flag-ok]="cuadre(q)==='bien'">
              <div class="flag-linea">
                @if (cuadre(q)==='falta') {
                  <span>Falta dinero: {{ (saldoTotal(q) - ingreso(q)) | currency:'MXN':'symbol':'1.0-0' }}</span>
                } @else if (cuadre(q)==='sobra') {
                  <span>Tengo de más: {{ (ingreso(q) - saldoTotal(q)) | currency:'MXN':'symbol':'1.0-0' }}</span>
                } @else {
                  <span>Todo bien</span><b aria-hidden="true">✓</b>
                }
              </div>
              <span class="flag-detalle">
                Saldo total {{ saldoTotal(q) | currency:'MXN':'symbol':'1.0-0' }}
                = ingreso {{ getIngresoTotal(q) | currency:'MXN':'symbol':'1.0-0' }} − gastos reales {{ gastosReales(q) | currency:'MXN':'symbol':'1.0-0' }}
                − directos {{ imprevistos(q) | currency:'MXN':'symbol':'1.0-0' }}
              </span>
            </div>

            <hr class="sep" />
              <div class="money-edit">
                <span class="money-edit-title">Cuanto debo tener en mi bolsillo</span>
                @for (ing of getIngresos(q); track ing.id) {
                  <div class="row">
                    <span>{{ ing.concepto }}</span>
                    <input class="cell-inp num" type="text" [value]="saldoIngreso(ing) | currency:'MXN':'symbol':'1.0-0'" readonly aria-readonly="true" [attr.aria-label]="'Monto disponible de ' + ing.concepto">
                  </div>
                }
                @if (getIngresos(q).length === 0) {
                  <div class="row"><span>Sin ingresos</span><input class="cell-inp num" type="text" value="$0" readonly aria-readonly="true"></div>
                }
                <div class="row money-total">
                  <span>Total</span>
                  <b>{{ ingreso(q) | currency:'MXN':'symbol':'1.0-0' }}</b>
                </div>
              </div>
          </div>
          }
        </div>
        }
      </div>

      <!-- 4. Deudas y deudores: van despues del detalle porque son otra cosa.
            El detalle es el dinero de la quincena; esto es lo que se debe
            fuera del ciclo, asi que no compite con el aviso de cada quincena. -->
      <span class="section-title">Cuentas pendientes</span>
      <div class="grid2">
        <button type="button" class="card sum sum-deuda" (click)="go('/tabs/deudas')">
          <div class="panel-title">
            <span class="lbl">Cuentas por pagar</span>
            <span class="count">{{ pagosPendientesCount }} pagos de tarjeta</span>
          </div>
          <b class="money">{{ (pagosPendientesMonto + deudaMarinaMensual) | currency:'MXN':'symbol':'1.0-0' }}</b>
          <ion-icon class="sum-chev" name="chevron-forward-outline" aria-hidden="true"></ion-icon>
        </button>
        <button type="button" class="card sum sum-deudor" (click)="go('/tabs/deudores')">
          <div class="panel-title">
            <span class="lbl">Me deben</span>
            <span class="count">{{ deudoresLista.length }} personas</span>
          </div>
          <b class="money">{{ deudoresTotal | currency:'MXN':'symbol':'1.0-0' }}</b>
          <ion-icon class="sum-chev" name="chevron-forward-outline" aria-hidden="true"></ion-icon>
        </button>
      </div>

      <!-- 7. Gastos por categoria -->
      @if (!enModoDirectos) {
      <div class="card q-card gastos-card" [class.collapsed]="gastosCollapsed">
        <button class="q-head" (click)="gastosCollapsed=!gastosCollapsed" [attr.aria-expanded]="!gastosCollapsed">
          <span class="head-left">
            <ion-icon [name]="gastosCollapsed ? 'chevron-down-outline' : 'chevron-up-outline'" aria-hidden="true"></ion-icon>
            <span class="lbl">Gastos por categoría</span>
          </span>
          <span class="head-right money">{{ (totalQ1+totalQ2) | currency:'MXN':'symbol':'1.0-0' }}</span>
        </button>
        @if(!gastosCollapsed){
          <div class="q-body">
          @if(esMensual){
            <!-- Modo mensual: una sola columna, el mes completo -->
            <div class="tbl head th-3"><span>Categoría</span><span class="num">Previsto</span><span class="num">Mes</span></div>
            @for (r of rows; track r.cat.id) { @if(r.total>0){
              <div class="tbl th-3">
                <span class="cat"><i [style.background]="r.cat.color" aria-hidden="true"></i>{{r.cat.nombre}}</span>
                <span class="num">{{r.total | currency:'MXN':'symbol':'1.0-0'}}</span>
                <span class="num bold">{{r.total | currency:'MXN':'symbol':'1.0-0'}}</span>
              </div>
            } }
            <div class="tbl total th-3"><span>Total</span><span class="num">{{totalQ1+totalQ2 | currency:'MXN':'symbol':'1.0-0'}}</span><span class="num">{{totalQ1+totalQ2 | currency:'MXN':'symbol':'1.0-0'}}</span></div>
          } @else if(quincenaActual==='TODO'){
            <div class="tbl head"><span>Categoría</span><span class="num">Q1</span><span class="num">Q2</span><span class="num">Total</span></div>
            @for (r of rows; track r.cat.id) {
              <div class="tbl">
                <span class="cat"><i [style.background]="r.cat.color" aria-hidden="true"></i>{{r.cat.nombre}}</span>
                <span class="num">{{r.q1 | currency:'MXN':'symbol':'1.0-0'}}</span>
                <span class="num">{{r.q2 | currency:'MXN':'symbol':'1.0-0'}}</span>
                <span class="num bold">{{r.q1+r.q2 | currency:'MXN':'symbol':'1.0-0'}}</span>
              </div>
            }
            <div class="tbl total"><span>Total</span><span class="num">{{totalQ1 | currency:'MXN':'symbol':'1.0-0'}}</span><span class="num">{{totalQ2 | currency:'MXN':'symbol':'1.0-0'}}</span><span class="num">{{totalQ1+totalQ2 | currency:'MXN':'symbol':'1.0-0'}}</span></div>
          } @else if(quincenaActual==='Q1'){
            <div class="tbl head th-3"><span>Categoría</span><span class="num">Previsto</span><span class="num">Total mes</span></div>
            @for (r of rows; track r.cat.id) { @if(r.q1>0){
              <div class="tbl th-3">
                <span class="cat"><i [style.background]="r.cat.color" aria-hidden="true"></i>{{r.cat.nombre}}</span>
                <span class="num">{{r.q1 | currency:'MXN':'symbol':'1.0-0'}}</span>
                <span class="num bold">{{r.q1+r.q2 | currency:'MXN':'symbol':'1.0-0'}}</span>
              </div>
            } }
            <div class="tbl total th-3"><span>Total</span><span class="num">{{totalQ1 | currency:'MXN':'symbol':'1.0-0'}}</span><span class="num">{{totalQ1+totalQ2 | currency:'MXN':'symbol':'1.0-0'}}</span></div>
          } @else {
            <div class="tbl head th-3"><span>Categoría</span><span class="num">Previsto</span><span class="num">Total mes</span></div>
            @for (r of rows; track r.cat.id) { @if(r.q2>0){
              <div class="tbl th-3">
                <span class="cat"><i [style.background]="r.cat.color" aria-hidden="true"></i>{{r.cat.nombre}}</span>
                <span class="num">{{r.q2 | currency:'MXN':'symbol':'1.0-0'}}</span>
                <span class="num bold">{{r.q1+r.q2 | currency:'MXN':'symbol':'1.0-0'}}</span>
              </div>
            } }
            <div class="tbl total th-3"><span>Total</span><span class="num">{{totalQ2 | currency:'MXN':'symbol':'1.0-0'}}</span><span class="num">{{totalQ1+totalQ2 | currency:'MXN':'symbol':'1.0-0'}}</span></div>
          }
          </div>
        }
      </div>
      }

    </div>
  </ion-content>
  `,
    styles: [`
   /* Cabecera azul solida, como la referencia */
   .hdr ion-toolbar{--background:var(--c-primary);--color:#fff;--border-width:0;box-shadow:0 6px 18px rgba(0,100,250,.22);padding-top:calc(var(--ion-safe-area-top,0px) + 8px);padding-right:4px;padding-bottom:8px;padding-left:4px}
   .hdr ion-button{--color:#fff;--background-hover:rgba(255,255,255,.14);--background-activated:rgba(255,255,255,.22)}
   .hdr ion-icon{font-size:24px;color:#fff}
   .title-wrap{display:flex;flex-direction:column;line-height:1.2}
   .title-wrap span{font-size:22px;font-weight:900;letter-spacing:-.02em;color:#fff}
   .title-wrap small{font-size:11px;color:rgba(255,255,255,.82);font-weight:600}
   .bg{--background:var(--app-bg)}
   .container{padding:16px;max-width:920px;margin:0 auto;display:flex;flex-direction:column;gap:14px}

   .card{background:#fff;border-radius:22px;box-shadow:var(--c-shadow);
     border:1px solid var(--c-border);overflow:hidden;transition:transform .2s ease,box-shadow .2s ease}
   .card:hover{box-shadow:0 12px 30px rgba(15,58,93,.1)}
   .panel-title{display:flex;flex-direction:column;gap:2px;min-width:0}
   .count{font-family:'Nunito',sans-serif;font-size:11px;font-weight:700;color:var(--c-muted);letter-spacing:.01em}
   ion-button{margin:0;min-height:38px;font-weight:800;--border-radius:999px}

   /* Segmento: pastillas separadas, activa azul solida */
   .seg{display:flex;gap:8px;background:transparent;padding:0;border:none;box-shadow:none}
   .seg-btn{
     flex:1;border:1px solid #dbe7f5;background:#fff;cursor:pointer;
     font-family:'Nunito',sans-serif;font-size:13px;font-weight:800;
     color:#47607f;padding:10px 12px;border-radius:999px;min-height:44px;
     box-shadow:0 3px 10px rgba(15,58,93,.04);transition:all .18s ease;
   }
   .seg-btn.on{background:var(--c-primary);color:#fff;border-color:var(--c-primary);box-shadow:0 8px 20px rgba(0,100,250,.3)}
   .seg-btn:focus-visible{outline:2px solid var(--c-primary);outline-offset:2px}

   /* Resumen hero: tarjeta azul claro tipo "Total Balance" */
    .resumen{padding:14px 16px;background:var(--c-primary-bg);border:1px solid #cfe8ff;position:relative;overflow:hidden;
      display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);
      grid-template-areas:"hero stats" "med stats";column-gap:16px;row-gap:8px;align-content:start}
    .res-hero{grid-area:hero;display:flex;align-items:baseline;flex-wrap:wrap;gap:4px 8px;position:relative;min-width:0}
    .res-estado{display:inline-flex;align-items:center;gap:4px;color:var(--c-primary-dark);font-size:10px;font-weight:800;background:#fff;padding:3px 8px;border-radius:999px;box-shadow:0 2px 6px rgba(0,100,250,.08);white-space:nowrap}
    .res-estado ion-icon{font-size:12px}
    .res-monto{font-size:30px;line-height:1.05;letter-spacing:-.03em;color:var(--c-primary);font-weight:900;font-family:var(--font-display);font-variant-numeric:tabular-nums}
    .res-cerca .res-monto{color:#b45309}
    .res-cerca .res-estado{color:#92400e;background:#fef3c7}
    .res-neg .res-monto{color:#dc2626}
    .res-neg .res-estado{color:#b91c1c;background:#fee2e2}
    .resumen .count{color:#3f6ea8;font-size:10px}

    /* Medidor */
    .med{grid-area:med;position:relative;min-width:0}
    .med-track{height:8px;background:#fff;border-radius:999px;overflow:hidden}
    .med-fill{height:100%;background:var(--c-green);border-radius:999px;transition:width .35s ease}
    .med.pasado .med-fill{background:#f59e0b}
    .med.excedido .med-fill{background:#ef4444}
    .med-mark{position:absolute;top:-2px;left:0;width:3px;height:12px;border-radius:2px;background:var(--c-primary);transform:translateX(-1.5px);box-shadow:0 0 0 2px #fff}
    .med-pie{display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap;margin-top:6px}
    .med-pie .count{display:inline-flex;align-items:center;gap:6px;font-weight:700;color:#35507a}
    .med-tick{width:3px;height:10px;background:var(--c-primary);border-radius:2px;display:inline-block;flex:none}

    /* Stats resumen: filas compactas sobre el azul claro */
    .res-stats{grid-area:stats;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:2px 10px;min-width:0;padding-top:38px}
    .res-stats .stat{display:flex;flex-direction:column;gap:1px;min-width:0;padding:3px 0;border-bottom:1px solid #dceeff}
    .res-stats .stat:nth-child(n+3){border-bottom:none}
    .res-stats .stat:nth-child(1) .money,.res-stats .stat:nth-child(2) .money{color:var(--c-primary-dark)}
    .res-stats .stat:nth-child(3) .money,.res-stats .stat:nth-child(4) .money{color:var(--c-green-dark)}
    .res-stats .lbl{font-size:9px;text-transform:uppercase;letter-spacing:.04em;color:#5f7392;font-weight:800}
    .res-stats .money{font-size:14px;font-weight:900;color:var(--c-text);white-space:nowrap}
    .stat-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
    .stat-link{display:inline-flex;align-items:center;gap:2px;min-height:44px;margin:-12px -8px -12px 0;padding:12px 8px;border:none;background:transparent;color:#9c27b0;font:inherit;font-size:8.5px;font-weight:800;text-transform:uppercase;cursor:pointer;border-radius:8px;white-space:nowrap}
    .stat-link ion-icon{font-size:14px}
    .stat-link:hover{background:rgba(156,39,176,.08)}
    .stat-link:focus-visible{outline:2px solid #9c27b0;outline-offset:2px}
    .res-ver{position:absolute;top:8px;right:12px;z-index:2;margin:0;min-height:0;padding:8px 10px;background:#fff;border-radius:999px;box-shadow:0 2px 8px rgba(0,100,250,.12)}
    .res-ver:hover{background:#f3e8ff}
    @media(max-width:600px){.resumen{grid-template-columns:minmax(0,1fr);grid-template-areas:"hero" "med" "stats";padding:12px 14px}
      .res-hero{padding-right:92px}
      .res-stats{margin-top:4px;padding-top:8px;border-top:1px solid #cfe8ff}}

   .usage-rest{color:var(--c-muted);font-size:10px;font-weight:600}
   .section-title{font-family:'Nunito',sans-serif;font-size:11px;font-weight:800;
     letter-spacing:.08em;color:#0064fa;text-transform:uppercase;padding:0 4px;margin-top:4px}

   /* Resumen cuentas / deudores: blancas con acento de color */
    .sum{
      position:relative;display:flex;align-items:center;gap:10px;
      min-height:56px;padding:10px 40px 10px 14px;
      cursor:pointer;background:#fff;border:1px solid var(--c-border);
      border-left:4px solid var(--c-primary);
      border-radius:14px;box-shadow:var(--c-shadow);text-align:left;font-family:inherit;transition:all .2s ease;
    }
    .sum .panel-title{flex:1;min-width:0;gap:1px}
    .sum b{font-size:18px;font-variant-numeric:tabular-nums;letter-spacing:-.02em;font-weight:900;color:var(--c-text);white-space:nowrap}
    .sum:hover{transform:translateY(-2px);box-shadow:0 8px 20px rgba(15,58,93,.11)}
    .sum:focus-visible{outline:2px solid var(--c-primary);outline-offset:2px}
    .sum-chev{position:absolute;top:50%;right:14px;transform:translateY(-50%);font-size:16px;color:#6b93c7}
    .sum-deuda{border-left-color:var(--c-primary)}
    .sum-deuda .lbl{color:var(--c-primary)}
    .sum-deuda b{color:var(--c-primary-dark)}
    .sum-deudor{border-left-color:var(--c-green)}
    .sum-deudor .lbl{color:var(--c-green-dark)}
    .sum-deudor b{color:var(--c-green-dark)}
    .sum .lbl{font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.04em;color:var(--c-muted)}
    .sum .count{font-size:9px}

   .grid2{display:grid;grid-template-columns:1fr 1fr;gap:16px}
   @media(max-width:700px){.grid2{grid-template-columns:1fr}}

   /* Quincenas */
   .q-card{border-radius:16px}
    .q-head{
      width:100%;display:flex;justify-content:space-between;align-items:center;gap:8px;
      min-height:44px;padding:9px 14px;cursor:pointer;border:none;
      border-bottom:1px solid #eef3f9;background:#fff;
      font-family:inherit;text-align:left;transition:background .15s ease;
    }
    .q-head:hover{background:#f7fbff}
    .card.collapsed .q-head{border-bottom:none}
    .q-head:focus-visible{outline:2px solid var(--c-primary);outline-offset:-2px}
    .head-left{display:flex;gap:6px;align-items:center;color:var(--c-primary);font-size:11px;font-weight:800}
    .head-left ion-icon{color:var(--c-primary);font-size:16px}
    .head-right{font-size:16px;font-weight:900;color:var(--c-text)}
    .q-body{padding:10px 14px 12px;display:flex;flex-direction:column;gap:8px;background:#fff}
    .q-body .row{padding:2px 0;font-size:13px;line-height:1.4}
    /* Previsto / real con el mismo formato que el stat "Gastos previstos" del resumen */
    .q-stats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:2px 14px}
    .q-stats .stat{display:flex;flex-direction:column;gap:1px;min-width:0;padding:2px 0 6px;border-bottom:1px solid #eef3f9}
    .q-stats .lbl{font-size:9px;font-weight:800;text-transform:uppercase;letter-spacing:.04em;color:#5f7392;white-space:nowrap}
    .q-stats .money{font-size:14px;font-weight:900;color:var(--c-text);white-space:nowrap}
    .q-stats .stat:first-child .money{color:var(--c-primary-dark)}
    .q-stats .stat:last-child .money{color:var(--c-green-dark)}
    .q-body .progress{height:6px}
    .sep{border:none;border-top:1px solid #eef3f9;margin:8px 0}

    .money-edit{display:flex;flex-direction:column;gap:2px}
    .money-edit-title{font-size:13px;font-weight:600;letter-spacing:.04em;color:#7b701c;padding:2px 0}
    .money-edit .cell-inp{
      width:auto;min-height:0;text-align:right;font-size:13px;font-weight:800;font-variant-numeric:tabular-nums;color:var(--c-text);
      background:transparent;border:0;border-radius:0;padding:0;font-family:inherit;
    }
    .money-edit .cell-inp:focus-visible{outline:2px solid var(--c-primary);outline-offset:2px}
    .money-total{margin-top:4px;padding-top:8px;border-top:1px dashed #91beff}
    .money-total b{font-size:16px;font-variant-numeric:tabular-nums;font-weight:900;color:var(--c-primary)}

    /* Flags */
    .flag{display:flex;flex-direction:column;gap:2px;margin-top:8px;padding:8px 10px;
      border-radius:12px;font-size:12px;font-weight:700;border:1px solid #dbeafe;background:#f8fbff}
    .flag-linea{display:flex;justify-content:space-between;align-items:center;gap:8px}
    .flag-linea span{font-weight:800;font-size:13px}
    .flag b{font-variant-numeric:tabular-nums;font-weight:800}
    .flag-detalle{font-size:10px;font-weight:600;line-height:1.45;color:#486581}
    .flag-sobra{background:#fff8e6;color:#92400e;border-color:#fde68a}
    .flag-falta{background:#fff1f2;color:#be123c;border-color:#fecdd3}
    .flag-ok{background:#edf8ee;color:var(--c-green-dark);border-color:#b7ddb7}

     /* Gastos por categoría: tema azul para separarlo del resumen */
    .gastos-card .head-left .lbl{color:#DE5B2D}
    .gastos-card .tbl.head{background:var(--c-primary-bg);color:var(--c-primary-dark);border-color:#cfe8ff}
    .gastos-card .tbl.total{background:#d9ecff;color:#003f9e;border-color:#b7d9fb}

    .tbl{display:grid;grid-template-columns:1.3fr .7fr .7fr .8fr;gap:8px;padding:7px 8px;
      border-bottom:1px solid #f1f5fa;font-size:12px;align-items:center;border-radius:10px}
    .tbl:hover:not(.head):not(.total){background:#f8fbff}
    .tbl .num{text-align:right;font-variant-numeric:tabular-nums;font-weight:700;color:#17365d}
    .tbl.th-3{grid-template-columns:1.3fr .85fr .85fr}
    .tbl.head{font-size:10px;font-weight:800;color:var(--c-green-dark);background:var(--c-green-bg);
      border-radius:10px;padding:7px 8px;border:1px solid #d8ecd8;letter-spacing:.02em;text-transform:uppercase}
    .tbl.total{font-weight:900;background:var(--c-primary-bg);border-radius:10px;
      border:1px solid #cfe8ff;margin-top:8px;padding:8px;color:var(--c-primary-dark)}
     .cat{display:flex;align-items:center;gap:6px;min-width:0;font-weight:700;color:#243b53}
     .cat i{width:10px;height:10px;border-radius:50%;display:inline-block;flex:none;box-shadow:0 1px 3px rgba(15,58,93,.1)}
    .bold{font-weight:900;color:var(--c-primary-dark)}


   .cell-inp{width:100%;border:1px solid #cfe0ff;border-radius:12px;padding:9px 10px;font-size:13px;background:#fbfdff;font-family:inherit;color:var(--c-text);font-weight:600}
   .cell-inp.num{text-align:right;font-variant-numeric:tabular-nums}
   .cell-inp:focus-visible{outline:none;border-color:var(--c-primary);box-shadow:0 0 0 3px rgba(0,100,250,.12)}

   .lbl{font-size:12px;font-weight:800;color:#486581}
   .money{font-variant-numeric:tabular-nums}

   @media (prefers-reduced-motion: reduce){
      .seg-btn,.sum,.med-fill,.card{transition:none}
   }
   `]
})
export class DashboardPage {
  private budget = inject(BudgetService);
  private auth = inject(AuthService);
  private backup = inject(BackupService);
  private router = inject(Router);
  private toastCtrl = inject(ToastController);
  private cdr = inject(ChangeDetectorRef);


  today = new Date().toLocaleDateString('es-MX', { weekday: 'short', day: '2-digit', month: 'short' });
  readonly version = APP_VERSION;
  userName = 'Peter';
  presupuesto = this.budget.getPresupuesto();
  pagosTC = this.budget.getPagosTC();
  deudas: any[] = [];
  deudoresLista: any[] = [];
  deudores = this.budget.getDeudores();
  deudaTotal = 0;
  totalLa = 0;
  deudaMarinaMensual = 0;
  deudoresTotal = 0;
  pagosPendientesCount = 0;
  pagosPendientesMonto = 0;
  pagosPendientesTotal = 0;
  rows: any[] = [];
  totalQ1 = 0; totalQ2 = 0;
  quincenaActual: FiltroQuincena = 'TODO';
  collapsed: Record<string, boolean> = { Q1: false, Q2: false, MEN: false };
  gastosCollapsed = true;
  /** En modo mensual no hay quincenas: los periodos son el mes completo. */
  get esMensual(): boolean { return this.budget.getConfig().tipoPago === 'mensual'; }
  get enModoDirectos(): boolean { return this.budget.getConfig().tipoGastos === 'directos'; }
  get filteredQs(): string[] {
    if (this.quincenaActual !== 'TODO') return [this.quincenaActual];
    return this.budget.periodos();
  }
  private manualToggle = new Set<string>();

  constructor() {
    addIcons({ chevronDownOutline, chevronUpOutline, chevronForwardOutline, personCircleOutline, trendingUpOutline, trendingDownOutline, cloudUploadOutline, checkmarkDoneOutline });
    const u = this.auth.currentUser(); if (u) this.userName = u.nombre;
    this.quincenaActual = this.budget.getQuincenaActual();
    this.periodoValido();
    this.applyAutoCollapse();
    this.refresh();
    this.budget.gastos$.subscribe(() => { this.refresh(); this.cdr.markForCheck(); });
    this.budget.categorias$.subscribe(() => { this.refresh(); this.cdr.markForCheck(); });
    this.budget.dashboardRefresh$.subscribe(() => { this.refresh(); this.cdr.markForCheck(); });
    this.budget.imprevistos$.subscribe(() => this.refresh());
    this.budget.presupuesto$.subscribe(p => { this.presupuesto = p; this.refresh(); });
    this.budget.config$.subscribe(() => { this.periodoValido(); this.applyAutoCollapse(); this.refresh(); });
    this.budget.quincenaActual$.subscribe((q: any) => { this.quincenaActual = q; this.applyAutoCollapse(); });
  }
  /**
   * Si el periodo elegido ya no existe (por ejemplo quedo en "Quincena 2" y se
   * restablecio con tipo de pago mensual), se vuelve a "Todo el mes".
   */
  private periodoValido() {
    if (this.quincenaActual !== 'TODO' && !this.budget.periodos().includes(this.quincenaActual as any)) {
      this.quincenaActual = 'TODO';
      this.budget.setQuincenaActual('TODO');
    }
  }
  ionViewWillEnter() { this.refresh(); this.cdr.markForCheck(); }
  refresh() {
    this.presupuesto = this.budget.getPresupuesto();
    const cats = this.budget.categorias;
    // `total` suma todos los gastos del mes de esa categoria: en modo mensual
    // es la unica columna, en quincenas sirve para el "Total mes".
    this.rows = cats.map(c => {
      const q1 = this.budget.getGastos('Q1').filter(g => g.categoriaId === c.id).reduce((s, g) => s + g.previsto, 0);
      const q2 = this.budget.getGastos('Q2').filter(g => g.categoriaId === c.id).reduce((s, g) => s + g.previsto, 0);
      const men = this.budget.getGastos('MEN').filter(g => g.categoriaId === c.id).reduce((s, g) => s + g.previsto, 0);
      return { cat: c, q1, q2, men, total: this.esMensual ? men : q1 + q2 };
    }).filter(r => r.total);
    this.totalQ1 = this.rows.reduce((s, r) => s + r.q1, 0);
    this.totalQ2 = this.rows.reduce((s, r) => s + r.q2, 0);
    this.pagosTC = this.budget.getPagosTC();
    this.deudas = this.budget.getDeudas();
    this.deudoresLista = this.budget.getDeudoresLista();
    this.deudoresTotal = this.deudoresLista.filter((d:any)=> !(d.pagados>0 && d.pagados>=d.pagos)).reduce((s:any,d:any)=>s+(Number(d.saldo)||0),0);
    this.totalLa = this.deudas.reduce((s:any,d:any)=>s+(Number(d.saldo)||0),0);
    this.deudaMarinaMensual = this.deudas.reduce((s:any,d:any)=>s+(Number(d.mensualidad)||0),0);
    this.pagosPendientesCount = this.pagosTC.filter((p:any)=>!p.pagado).length;
    this.pagosPendientesMonto = this.pagosTC.filter((p:any)=>!p.pagado).reduce((s:any,p:any)=>s+(Number(p.monto)||0),0);
    this.pagosPendientesTotal = this.pagosTC.filter((p:any)=>!p.pagado).reduce((s:any,p:any)=>s+(Number(p.montoTotal)||0),0);
    this.deudores = this.budget.getDeudores();
    // 'Me deben' se calcula sobre la lista de deudores (los que me deben a mi),
    // no sobre deudores[], que son las deudas que yo debo. Antes se mezclaban.
    this.deudoresTotal = this.deudoresLista
      .filter((d: any) => !(d.pagados > 0 && d.pagados >= d.pagos))
      .reduce((s: any, d: any) => s + (Number(d.saldo) || 0), 0);
  }
  getIngresos(q: string) { return this.budget.getIngresos(q as any); }
  saldoIngreso(ing: any) { return Number(ing.saldo ?? ing.monto) || 0; }
  getIngresoTotal(q: string) { return this.budget.getIngresoTotal(q as any); }
  ingreso(q: string) { return this.budget.getDineroTotal(q as any); }
  previstos(q: any) { return this.budget.resumenQuincena(q).previstos; }
  reales(q: any) { return this.budget.resumenQuincena(q).reales; }
  pendiente(q: any) { return this.budget.resumenQuincena(q).pendiente; }
  pct(q: any) { const r = this.budget.resumenQuincena(q); return r.previstos ? Math.round((r.reales / r.previstos) * 100) : 0; }
  isCollapsed(q: string) { return !!this.collapsed[q]; }
  go(url: string) { this.router.navigateByUrl(url); }

  /** "Q1" -> "Quincena 1", "Q2" -> "Quincena 2", "MEN" -> "Todo el mes". */
  etiquetaQuincena(q: string): string {
    if (q === 'Q1') return 'Quincena 1';
    if (q === 'Q2') return 'Quincena 2';
    return 'Todo el mes';
  }

  /**
   * Agregados del periodo activo. El veredicto de arriba tiene que sumar
   * lo mismo que muestran las tarjetas de abajo, si no el usuario ve dos
   * numeros distintos para la misma pregunta.
   */
  get ingresoTotalGlobal(): number {
    return this.filteredQs.reduce((s, q) => s + this.getIngresoTotal(q), 0);
  }
  get gastoRealGlobal(): number {
    return this.filteredQs.reduce((s, q) => s + this.reales(q), 0);
  }
  get previstoGlobal(): number {
    return this.filteredQs.reduce((s, q) => s + this.previstos(q), 0);
  }
  /** Los variables (imprevistos) del periodo: pagados o no, tambien salen del bolsillo. */
  get imprevistosGlobal(): number {
    return this.filteredQs.reduce((s, q) => s + this.budget.getImprevistos(q as any).reduce((t, i: any) => t + (Number(i.importe) || 0), 0), 0);
  }
  /**
   * "Cuanto sobra": el INGRESO total del periodo menos lo previsto menos los
   * variables. Es el numero grande de la tarjeta de resumen, y por eso arriba
   * se ven las tres cifras que lo forman, en ese mismo orden.
   */
  get sobranteGlobal(): number {
    return this.ingresoTotalGlobal - this.previstoGlobal - this.imprevistosGlobal;
  }
  /**
   * Letrero de la quincena. Es la formula de la hoja, tal cual:
   *   D3  = lo que traes = saldo de los ingresos (el bolsillo)
   *   D12 = saldo total = ingreso total - gastos reales - gastos imprevistos
   *   =SI(D3<D12,"FALTA DINERO",SI(D3>D12,"TENGO DE MAS","TODO BIEN"))
   * Una sola funcion decide los tres casos, asi el mensaje y el color no se
   * pueden desfasar.
   * OJO con los nombres: `ingreso(q)` de este componente es el dinero del
   * bolsillo; el ingreso total sale de getIngresoTotal(q).
   */
  cuadre(q: any): 'falta' | 'sobra' | 'bien' {
    const D3 = this.ingreso(q);
    const D12 = this.saldoTotal(q);
    if (D3 < D12) return 'falta';
    if (D3 > D12) return 'sobra';
    return 'bien';
  }
  /**
   * D12 de la formula: saldo total = ingreso total - gastos reales - gastos
   * imprevistos. O sea, cuanto dinero deberia haber en el bolsillo.
   * "Gastos reales" son SOLO los gastos marcados como pagados: los imprevistos
   * ya pagados no se cuentan aca porque se descuentan completos abajo, y si
   * se restaran en los dos lados se descontarian dos veces.
   */
  saldoTotal(q: any): number {
    return this.getIngresoTotal(q) - this.gastosReales(q) - this.imprevistos(q);
  }
  /** Los gastos reales: lo gastado hasta ahora (importeReal), sin imprevistos. */
  gastosReales(q: any): number {
    return this.budget.getGastos(q).reduce((s: number, g: any) => s + (Number(g.importeReal) || 0), 0);
  }
  /** Los variables (imprevistos) de la quincena: pagados o no, tambien salen del bolsillo. */
  imprevistos(q: any): number {
    return this.budget.getImprevistos(q).reduce((s, i: any) => s + (Number(i.importe) || 0), 0);
  }
  /** "Te sobra el mes" / "Te sobra la Quincena 1", o "No te alcanza" si es negativo. */
  get etiquetaPeriodoPrevisto(): string {
    const periodo = this.quincenaActual === 'TODO'
      ? 'el mes'
      : this.etiquetaQuincena(this.quincenaActual) === 'Todo el mes' ? 'el mes' : `${this.etiquetaQuincena(this.quincenaActual)}`;
    const articulo = periodo === 'el mes' ? periodo : `la ${periodo}`;
    return this.sobranteGlobal < 0 ? `No te alcanza ${articulo}` : `Te sobra ${articulo}`;
  }
  /**
   * Cerca de cero: el saldo es menor al 5% del ingreso, o es exactamente
   * cero. Por debajo de ese umbral el saldo es real pero no alcanza para
   * nada, asi que conviene avisarlo antes de que se haga negativo. Solo
   * aplica cuando no es negativo; si ya es negativo va rojo.
   */
  get saldoCercaDeCero(): boolean {
    if (this.sobranteGlobal < 0) return false;
    return this.sobranteGlobal < this.ingresoTotalGlobal * 0.05;
  }
  /** Cuanto de lo recibido ya se gasto, en %: el numero bajo el medidor. */
  get pctReal(): number {
    return this.ingresoTotalGlobal ? Math.round((this.gastoRealGlobal / this.ingresoTotalGlobal) * 100) : 0;
  }
  /** Ancho de la barra: el % real, sin pasarse de 100. */
  get anchoReal(): number { return Math.min(100, this.pctReal); }
  /** Lo planeado: lo previsto mas los variables. Es lo que se deberia gastar. */
  get planeadoGlobal(): number {
    return this.previstoGlobal + this.imprevistosGlobal;
  }
  /** Donde deberia estar el gasto si se cumple lo planeado: la marca. */
  get pctPlaneado(): number {
    return this.ingresoTotalGlobal ? Math.round((this.planeadoGlobal / this.ingresoTotalGlobal) * 100) : 0;
  }
  /** Posicion de la marca, siempre visible dentro de la barra. */
  get posMarca(): number { return Math.min(99, Math.max(1, this.pctPlaneado)); }
  toggleCollapse(q: string) { this.collapsed[q] = !this.collapsed[q]; if (this.collapsed[q]) this.manualToggle.add(q); else this.manualToggle.delete(q); }
  setActual(q: FiltroQuincena) { this.budget.setQuincenaActual(q); this.manualToggle.clear(); this.applyAutoCollapse(); }
  /**
   * Colapso automatico: con "Todo el mes" se ven todos los periodos; al elegir
   * uno, el otro se cierra para que no compita. En modo mensual solo hay uno,
   * asi que nunca se cierra.
   */
  private applyAutoCollapse() {
    const periodos = this.budget.periodos();
    const abiertos: Record<string, boolean> = {};
    for (const q of periodos) abiertos[q] = this.quincenaActual === 'TODO' ? false : this.quincenaActual !== q;
    // Lo que el usuario abrio o cerro a mano se respeta.
    if (this.quincenaActual !== 'TODO') {
      for (const q of periodos) {
        if (this.manualToggle.has(q)) abiertos[q] = !!this.collapsed[q];
      }
    }
    this.collapsed = abiertos;
  }
  async sincronizar(): Promise<void> {
    try {
      await this.backup.sincronizar();
      await this.aviso('Respaldo enviado');
    } catch (error) {
      await this.aviso(error instanceof Error ? error.message : 'No se pudo sincronizar el respaldo.', 'danger');
    }
  }

  async cerrarPeriodo(): Promise<void> {
    const periodo = this.quincenaActual === 'TODO' ? (this.esMensual ? 'MEN' : 'TOTAL') : this.quincenaActual;
    this.budget.marcarPeriodoCerrado(`${new Date().toISOString().slice(0, 7)}-${periodo}`);
    await this.sincronizar();
  }

  private async aviso(mensaje: string, color: 'success' | 'danger' = 'success'): Promise<void> {
    const toast = await this.toastCtrl.create({ message: mensaje, duration: 2500, color, position: 'bottom' });
    await toast.present();
  }
}
