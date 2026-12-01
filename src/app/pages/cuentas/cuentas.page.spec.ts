import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { ModalController, AlertController, ToastController } from '@ionic/angular';
import { CuentasPage } from './cuentas.page';

describe('CuentasPage (me deben)', () => {
  it('refresca el listado al agregar un deudor', async () => {
    localStorage.clear();
    const modal = {
      present: vi.fn().mockResolvedValue(undefined),
      onWillDismiss: vi.fn().mockResolvedValue({ data: { fecha: '2026-01-01', fechaVenc: '', desc: 'Juan', monto: 500 } }),
    };
    TestBed.configureTestingModule({
      imports: [CuentasPage],
      providers: [
        provideRouter([]),
        { provide: ModalController, useValue: { create: vi.fn().mockResolvedValue(modal) } },
        { provide: AlertController, useValue: { create: vi.fn() } },
        { provide: ToastController, useValue: { create: vi.fn() } },
      ],
    });
    const fixture = TestBed.createComponent(CuentasPage);
    const comp = fixture.componentInstance;
    fixture.detectChanges();

    const antes = comp.activos.length;
    await comp.openAdd();

    expect(comp.activos.length).toBe(antes + 1);
    expect(comp.activos.some((d: any) => d.nombre === 'Juan')).toBe(true);
  });
});
