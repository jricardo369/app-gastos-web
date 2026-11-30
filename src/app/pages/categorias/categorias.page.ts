import { Component, inject, Input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IonHeader, IonToolbar, IonTitle, IonContent, IonIcon, IonButton, IonButtons, IonInput, IonText, ModalController, AlertController } from '@ionic/angular';
import { Router } from '@angular/router';
import { BudgetService } from '../../core/services/budget.service';
import { addIcons } from 'ionicons';
import { addOutline, chevronBackOutline, createOutline, listOutline } from 'ionicons/icons';
import { Categoria } from '../../core/models/budget.model';

@Component({
  selector: 'app-categoria-modal',
  standalone: true,
  imports: [IonHeader, IonToolbar, IonTitle, IonContent, IonInput, IonText, IonButton, IonButtons, FormsModule],
  template: `
  <ion-header><ion-toolbar><ion-title>{{ isEdit ? 'Editar categoría' : 'Nueva categoría' }}</ion-title><ion-buttons slot="end"><ion-button (click)="cancel()">Cerrar</ion-button></ion-buttons></ion-toolbar></ion-header>
  <ion-content class="ion-padding">
    <div class="field"><ion-input label="Nombre" labelPlacement="stacked" [(ngModel)]="nombre" placeholder="Ej. Mascotas"></ion-input></div>
    <div class="field color-field">
      <span class="lbl">Color</span>
      <div class="color-row">
        <input type="color" [ngModel]="color" (ngModelChange)="color=$event" aria-label="Color de la categoría" />
        <ion-input label="Hex" labelPlacement="stacked" [(ngModel)]="color" placeholder="#a8a4ff"></ion-input>
      </div>
    </div>
    @if(error){ <ion-text color="danger" class="err">{{ error }}</ion-text> }
    <ion-button expand="block" class="btn-add" style="margin-top:20px" (click)="save()">{{ isEdit ? 'Guardar cambios' : 'Agregar categoría' }}</ion-button>
    @if (isEdit && permiteBorrar) {
      <ion-button expand="block" fill="clear" color="danger" (click)="remove()">Eliminar categoría</ion-button>
    }
  </ion-content>
  `,
  styles: [`
    .err{display:block;margin:12px 0 0;font-size:12px;line-height:1.35}
    .color-field{margin-top:12px}
    .color-field .lbl{display:block;font-size:12px;font-weight:700;color:var(--text-muted);margin-bottom:6px}
    .color-row{display:flex;align-items:center;gap:10px}
    .color-row input[type=color]{width:48px;height:48px;flex:none;padding:2px;border:1px solid var(--border);border-radius:12px;background:var(--surface)}
    .color-row ion-input{min-width:0;flex:1}
  `],
})
export class CategoriaModalComponent {
  @Input() isEdit = false;
  @Input() nombre = '';
  @Input() color = '#a8a4ff';
  @Input() permiteBorrar = false;
  error = '';
  private modalCtrl = inject(ModalController);

  cancel() { this.modalCtrl.dismiss(null); }
  save() {
    this.error = '';
    if (!this.nombre.trim()) { this.error = 'Poné un nombre para la categoría'; return; }
    if (!/^#[0-9a-f]{6}$/i.test(this.color)) { this.error = 'Elegí un color válido, por ejemplo #a8a4ff'; return; }
    this.modalCtrl.dismiss({ nombre: this.nombre.trim(), color: this.color.trim() });
  }
  remove() { this.modalCtrl.dismiss({ remove: true }); }
}

@Component({
  selector: 'app-categorias',
  standalone: true,
  imports: [IonHeader, IonToolbar, IonTitle, IonContent, IonIcon, IonButton, IonButtons],
  template: `
  <ion-header class="hdr">
    <ion-toolbar>
      <ion-buttons slot="start">
        <ion-button fill="clear" (click)="back()" aria-label="Volver al perfil">
          <ion-icon name="chevron-back-outline"></ion-icon>
        </ion-button>
      </ion-buttons>
      <ion-title>Categorías</ion-title>
    </ion-toolbar>
  </ion-header>

  <ion-content class="bg">
    <div class="container">
      <div class="card categorias">
        <div class="config-head">
          <span class="lbl">Administrar categorías</span>
          <ion-button size="small" fill="outline" (click)="openCategoriaModal()" aria-label="Agregar categoría">
            <ion-icon slot="start" name="add-outline" aria-hidden="true"></ion-icon> Agregar
          </ion-button>
        </div>
        <p class="config-hint">Creá categorías para usarlas en tus gastos. Las que ya tienen gastos no se pueden borrar.</p>
        <div class="cat-list">
          @for (c of categorias; track c.id) {
            <div class="cat-row">
              <i class="dot" [style.background]="c.color" aria-hidden="true"></i>
              <span class="cat-nombre">{{ c.nombre }}</span>
              <span class="cat-uso">{{ cantidadCategoria(c.id) }} {{ cantidadCategoria(c.id) === 1 ? 'gasto' : 'gastos' }}</span>
              <button type="button" class="cat-accion" (click)="openCategoriaModal(c)" [attr.aria-label]="'Editar ' + c.nombre">
                <ion-icon name="create-outline" aria-hidden="true"></ion-icon>
              </button>
            </div>
          }
        </div>
      </div>
    </div>
  </ion-content>
  `,
  styles: [`
  .bg{--background:var(--app-bg)}
  .container{padding:var(--sp-3);max-width:700px;margin:0 auto;display:flex;flex-direction:column;gap:var(--sp-3)}
  .card{background:var(--surface);border-radius:var(--radius-lg);box-shadow:var(--shadow);border:1px solid var(--border);padding:var(--sp-4)}
  .config-head{display:flex;justify-content:space-between;align-items:flex-start;gap:var(--sp-3);flex-wrap:wrap;margin-bottom:var(--sp-2)}
  .config-hint{margin:0 0 var(--sp-3);font-size:12px;color:var(--text-muted);line-height:1.4}
  .categorias .config-head ion-button{margin:0;min-height:36px}
  .cat-list{display:flex;flex-direction:column}
  .cat-row{display:grid;grid-template-columns:12px minmax(0,1fr) auto 36px;align-items:center;
    gap:var(--sp-2);padding:10px 0;border-bottom:1px solid var(--border-subtle)}
  .cat-row:last-child{border-bottom:none}
  .cat-row .dot{width:10px;height:10px;border-radius:50%;display:inline-block}
  .cat-nombre{font-size:13px;font-weight:700;color:var(--text-body);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .cat-uso{font:700 11px/1 'Nunito',sans-serif;color:var(--text-faint);white-space:nowrap}
  .cat-accion{width:36px;height:36px;display:flex;align-items:center;justify-content:center;
    border:1px solid var(--border);border-radius:var(--radius-sm);background:var(--surface);
    color:var(--text-muted);cursor:pointer}
  .cat-accion:focus-visible{outline:2px solid var(--c-primary);outline-offset:1px}
  `]
})
export class CategoriasPage {
  private budget = inject(BudgetService);
  private router = inject(Router);
  private modalCtrl = inject(ModalController);
  private alertCtrl = inject(AlertController);

  categorias: Categoria[] = this.budget.getCategorias();

  constructor() {
    addIcons({ addOutline, chevronBackOutline, createOutline, listOutline });
    this.budget.categorias$.subscribe(() => { this.categorias = this.budget.getCategorias(); });
  }

  ionViewWillEnter() {
    this.categorias = this.budget.getCategorias();
  }

  back() { this.router.navigateByUrl('/tabs/perfil'); }
  cantidadCategoria(id: string) { return this.budget.cantidadGastosCategoria(id); }

  async openCategoriaModal(categoria?: Categoria) {
    const modal = await this.modalCtrl.create({
      component: CategoriaModalComponent,
      cssClass: 'dialog-modal',
      componentProps: {
        isEdit: !!categoria,
        nombre: categoria?.nombre ?? '',
        color: categoria?.color ?? '#a8a4ff',
        permiteBorrar: !!categoria && this.budget.getCategorias().length > 1 && this.budget.cantidadGastosCategoria(categoria.id) === 0,
      },
    });
    await modal.present();
    const { data } = await modal.onWillDismiss();
    if (!data) return;
    if (data.remove && categoria) {
      await this.avisarErrorCategoria(this.budget.deleteCategoria(categoria.id).error);
      return;
    }
    if (data.remove) return;
    if (categoria) {
      await this.avisarErrorCategoria(this.budget.updateCategoria(categoria.id, { nombre: data.nombre, color: data.color }).error);
      return;
    }
    await this.avisarErrorCategoria(this.budget.addCategoria({ nombre: data.nombre, color: data.color }).error);
  }

  private async avisarErrorCategoria(error?: string) {
    if (!error) { this.categorias = this.budget.getCategorias(); return; }
    const alert = await this.alertCtrl.create({
      header: 'No se pudo guardar',
      message: error,
      buttons: ['Entendido'],
    });
    await alert.present();
  }
}
