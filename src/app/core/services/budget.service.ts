import { inject, Injectable } from '@angular/core';
import { BehaviorSubject, Subject } from 'rxjs';
import { StorageService } from './storage.service';
import { Categoria, Gasto, Imprevisto, Presupuesto, PresupuestoQuincena, IngresoEntry, Dinero, FuenteDinero, Quincena, FiltroQuincena, PagoTC, Deuda, Deudor, Movimiento, MovConfig, ConfigApp, RangoIngreso, RangoPredefinido, ModoGastosReset, TipoPago, TipoGastos, TipoMembresia, BackupSnapshot, PeriodosCerrados } from '../models/budget.model';

const COLOR_CATEGORIA = /^#[0-9a-f]{6}$/i;

const DEFAULT_CATEGORIAS: Categoria[] = [
  { id: 'hogar', nombre: 'Hogar', color: '#a8a4ff' },
  { id: 'escuelas', nombre: 'Escuelas', color: '#ffe18f' },
  { id: 'carro', nombre: 'Carro', color: '#b8a6e8' },
  { id: 'ejercicio', nombre: 'Ejercicio', color: '#7ec8ff' },
  { id: 'credito', nombre: 'Trj crédito', color: '#8ecae6' },
  { id: 'lamarina', nombre: 'La Marina', color: '#7fdb7f' },
  { id: 'adic', nombre: 'Adic.', color: '#ff9aa2' },
  { id: 'impv', nombre: 'Impv.', color: '#ffb07c' },
  { id: 'ahorro', nombre: 'Ahorro', color: '#a8e6a3' },
  { id: 'ropa', nombre: 'Ropa', color: '#d9a0ff' },
];

const DEFAULT_PRESUPUESTO: Presupuesto = {
  q1: { dinero: { efectivo: 13500, vales: 1345, nomina: 0 }, ingresos: [{ id: 'efectivo', concepto: 'Nomina', monto: 13500, saldo: 13500 }, { id: 'vales', concepto: 'Vales', monto: 1345, saldo: 1345 }, { id: 'nomina', concepto: 'Efectivo', monto: 0, saldo: 0 }] },
  q2: { dinero: { efectivo: 13500, vales: 1345, nomina: 0 }, ingresos: [{ id: 'efectivo', concepto: 'Nomina', monto: 13500, saldo: 13500 }, { id: 'vales', concepto: 'Vales', monto: 1345, saldo: 1345 }, { id: 'nomina', concepto: 'Efectivo', monto: 0, saldo: 0 }] },
  men: { dinero: { efectivo: 27000, vales: 1345, nomina: 0 }, ingresos: [{ id: 'efectivo', concepto: 'Nomina', monto: 27000, saldo: 27000 }, { id: 'vales', concepto: 'Vales', monto: 1345, saldo: 1345 }, { id: 'nomina', concepto: 'Efectivo', monto: 0, saldo: 0 }] },
};

/**
 * Gastos de ejemplo, separados por quincena.
 *
 * Para editarlo: cambiá el numero dentro del bloque de la quincena que
 * corresponda y recargá. Q1 y Q2 son bloques independientes, asi que un
 * gasto puede existir en una y no en la otra.
 *
 * Solo se usa cuando no hay nada en localStorage. En cuanto se guarda algo,
 * la app deja de leer esto y usa los datos del dispositivo.
 *
 * Campos: categoriaId, descripcion, previsto, pagado, tipo.
 * Las categorias validas estan en DEFAULT_CATEGORIAS mas arriba.
 */
const GASTOS_Q1_JR: Omit<Gasto, 'id' | 'quincena'>[] = [
  { categoriaId: 'hogar', descripcion: 'Gasolina', previsto: 1400, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Limpieza hogar', previsto: 500, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Comida', previsto: 3200, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Com. fin sem.', previsto: 1000, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Luz', previsto: 250, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Papel baño', previsto: 70, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Pasta y jabon', previsto: 50, pagado: false, tipo: 'fijo' },
  { categoriaId: 'ahorro', descripcion: 'Ahorro', previsto: 0, pagado: false, tipo: 'fijo' },
  { categoriaId: 'escuelas', descripcion: 'Colegiatura Sofi', previsto: 1233, pagado: false, tipo: 'fijo' },
  { categoriaId: 'escuelas', descripcion: 'Colegiatura Rich', previsto: 1233, pagado: false, tipo: 'fijo' },
  { categoriaId: 'carro', descripcion: 'Seguro carro', previsto: 0, pagado: false, tipo: 'fijo' },
  { categoriaId: 'ejercicio', descripcion: 'Ejercicio JR', previsto: 400, pagado: false, tipo: 'fijo' },
  { categoriaId: 'ejercicio', descripcion: 'Ejercicio Sofi', previsto: 500, pagado: false, tipo: 'fijo' },
  { categoriaId: 'ejercicio', descripcion: 'Ejercicio Richi', previsto: 200, pagado: false, tipo: 'fijo' },
  { categoriaId: 'ejercicio', descripcion: 'Creatina', previsto: 100, pagado: false, tipo: 'fijo' },
  { categoriaId: 'credito', descripcion: 'Pago TC', previsto: 1500, pagado: false, tipo: 'fijo' },
  { categoriaId: 'lamarina', descripcion: 'Pago la Marina', previsto: 0, pagado: false, tipo: 'fijo' },
  { categoriaId: 'adic', descripcion: 'Ale', previsto: 600, pagado: false, tipo: 'fijo' },
  { categoriaId: 'adic', descripcion: 'Pago papá', previsto: 0, pagado: false, tipo: 'fijo' },
  { categoriaId: 'adic', descripcion: 'Alianza', previsto: 0, pagado: false, tipo: 'fijo' },
];

const GASTOS_Q2_JR: Omit<Gasto, 'id' | 'quincena'>[] = [
  { categoriaId: 'hogar', descripcion: 'Gasolina', previsto: 1400, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Limpieza hogar', previsto: 500, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Comida', previsto: 3200, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Com. fin sem.', previsto: 1000, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Luz', previsto: 250, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Agua', previsto: 180, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Gas', previsto: 100, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Mnt casa', previsto: 600, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Papel baño', previsto: 70, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Detergentes', previsto: 800, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Pasta y jabon', previsto: 50, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Minoxidil y pastilla', previsto: 180, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Comida Gigi', previsto: 200, pagado: false, tipo: 'fijo' },
  { categoriaId: 'ahorro', descripcion: 'Ahorro', previsto: 0, pagado: false, tipo: 'fijo' },
  { categoriaId: 'ejercicio', descripcion: 'Ejercicio Ale', previsto: 450, pagado: false, tipo: 'fijo' },
  { categoriaId: 'ejercicio', descripcion: 'Creatina', previsto: 100, pagado: false, tipo: 'fijo' },
  { categoriaId: 'ejercicio', descripcion: 'Ejercicio Richi', previsto: 200, pagado: false, tipo: 'fijo' },
  { categoriaId: 'credito', descripcion: 'Pago TC', previsto: 2100, pagado: false, tipo: 'fijo' },
  { categoriaId: 'adic', descripcion: 'Ale', previsto: 600, pagado: false, tipo: 'fijo' },
  { categoriaId: 'adic', descripcion: 'Pago papá', previsto: 0, pagado: false, tipo: 'fijo' },
  { categoriaId: 'adic', descripcion: 'Alianza', previsto: 200, pagado: false, tipo: 'fijo' },
];

/**
 * Gastos de ejemplo, separados por quincena.
 *
 * Para editarlo: cambiá el numero dentro del bloque de la quincena que
 * corresponda y recargá. Q1 y Q2 son bloques independientes, asi que un
 * gasto puede existir en una y no en la otra.
 *
 * Solo se usa cuando no hay nada en localStorage. En cuanto se guarda algo,
 * la app deja de leer esto y usa los datos del dispositivo.
 *
 * Campos: categoriaId, descripcion, previsto, pagado, tipo.
 * Las categorias validas estan en DEFAULT_CATEGORIAS mas arriba.
 */
const GASTOS_Q1: Omit<Gasto, 'id' | 'quincena'>[] = [
  { categoriaId: 'hogar', descripcion: 'Gasolina', previsto: 1400, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Limpieza hogar', previsto: 500, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Comida', previsto: 3200, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Com. fin sem.', previsto: 1000, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Luz', previsto: 250, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Papel baño', previsto: 70, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Pasta y jabon', previsto: 50, pagado: false, tipo: 'fijo' },
  { categoriaId: 'ahorro', descripcion: 'Ahorro', previsto: 0, pagado: false, tipo: 'fijo' },
  { categoriaId: 'escuelas', descripcion: 'Colegiatura Sofi', previsto: 1233, pagado: false, tipo: 'fijo' },
  { categoriaId: 'escuelas', descripcion: 'Colegiatura Rich', previsto: 1233, pagado: false, tipo: 'fijo' },
  { categoriaId: 'carro', descripcion: 'Seguro carro', previsto: 0, pagado: false, tipo: 'fijo' },
  { categoriaId: 'ejercicio', descripcion: 'Ejercicio JR', previsto: 400, pagado: false, tipo: 'fijo' },
  { categoriaId: 'ejercicio', descripcion: 'Ejercicio Sofi', previsto: 500, pagado: false, tipo: 'fijo' },
  { categoriaId: 'ejercicio', descripcion: 'Ejercicio Richi', previsto: 200, pagado: false, tipo: 'fijo' },
  { categoriaId: 'ejercicio', descripcion: 'Creatina', previsto: 100, pagado: false, tipo: 'fijo' },
  { categoriaId: 'credito', descripcion: 'Pago TC', previsto: 1500, pagado: false, tipo: 'fijo' },
  { categoriaId: 'lamarina', descripcion: 'Pago la Marina', previsto: 0, pagado: false, tipo: 'fijo' },
  { categoriaId: 'adic', descripcion: 'Ale', previsto: 600, pagado: false, tipo: 'fijo' },
  { categoriaId: 'adic', descripcion: 'Pago papá', previsto: 0, pagado: false, tipo: 'fijo' },
  { categoriaId: 'adic', descripcion: 'Alianza', previsto: 0, pagado: false, tipo: 'fijo' },
];

const GASTOS_Q2: Omit<Gasto, 'id' | 'quincena'>[] = [
  { categoriaId: 'hogar', descripcion: 'Gasolina', previsto: 1400, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Limpieza hogar', previsto: 500, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Comida', previsto: 3200, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Com. fin sem.', previsto: 1000, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Luz', previsto: 250, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Agua', previsto: 180, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Gas', previsto: 100, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Mnt casa', previsto: 600, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Papel baño', previsto: 70, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Detergentes', previsto: 800, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Pasta y jabon', previsto: 50, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Minoxidil y pastilla', previsto: 180, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Comida Gigi', previsto: 200, pagado: false, tipo: 'fijo' },
  { categoriaId: 'ahorro', descripcion: 'Ahorro', previsto: 0, pagado: false, tipo: 'fijo' },
  { categoriaId: 'ejercicio', descripcion: 'Ejercicio Ale', previsto: 450, pagado: false, tipo: 'fijo' },
  { categoriaId: 'ejercicio', descripcion: 'Creatina', previsto: 100, pagado: false, tipo: 'fijo' },
  { categoriaId: 'ejercicio', descripcion: 'Ejercicio Richi', previsto: 200, pagado: false, tipo: 'fijo' },
  { categoriaId: 'credito', descripcion: 'Pago TC', previsto: 2100, pagado: false, tipo: 'fijo' },
  { categoriaId: 'adic', descripcion: 'Ale', previsto: 600, pagado: false, tipo: 'fijo' },
  { categoriaId: 'adic', descripcion: 'Pago papá', previsto: 0, pagado: false, tipo: 'fijo' },
  { categoriaId: 'adic', descripcion: 'Alianza', previsto: 200, pagado: false, tipo: 'fijo' },
];

/** Arma la lista final con id estable por quincena. */
function seedGastos(): Gasto[] {
  const marcar = (items: Omit<Gasto, 'id' | 'quincena'>[], q: Quincena): Gasto[] =>
    items.map((g, i) => ({ ...g, quincena: q, id: `${q}-${i}-${g.descripcion}` }));
  return [...marcar(GASTOS_Q1, 'Q1'), ...marcar(GASTOS_Q2, 'Q2')];
}

/* ==========================================================================
   Gastos de ejemplo por rango de ingreso y por tipo de pago.

   GASTOS_Q1 / GASTOS_Q2 (los de siempre) son del rango 20-40. Los demas se
   armaron con la misma estructura y montos ajustados al rango: lo que cambia
   es el tama�o de cada bolsa, no las categorias.

   - '8-15'  -> la mitad de lo que trae el rango alto
   - '15-20' -> tres cuartos
   - '20-40' -> los juegos originales
   Cada rango existe partido en dos quincenas (Q1/Q2) y como un solo bloque
   mensual (MEN).
   ========================================================================== */

/** Rango 8-15, quincena 1. */
const GASTOS_Q1_8_15: Omit<Gasto, 'id' | 'quincena'>[] = [
  { categoriaId: 'hogar', descripcion: 'Gasolina', previsto: 700, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Limpieza hogar', previsto: 150, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Comida quincena', previsto: 1800, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Com. fin sem.', previsto: 400, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Luz', previsto: 250, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Papel y jabon', previsto: 90, pagado: false, tipo: 'fijo' },
  { categoriaId: 'ahorro', descripcion: 'Ahorro', previsto: 0, pagado: false, tipo: 'fijo' },
  { categoriaId: 'escuelas', descripcion: 'Colegiatura Sofi', previsto: 900, pagado: false, tipo: 'fijo' },
  { categoriaId: 'ejercicio', descripcion: 'Ejercicio JR', previsto: 300, pagado: false, tipo: 'fijo' },
  { categoriaId: 'credito', descripcion: 'Pago TC', previsto: 900, pagado: false, tipo: 'fijo' },
  { categoriaId: 'adic', descripcion: 'Gastos varios', previsto: 500, pagado: false, tipo: 'fijo' },
];

/** Rango 8-15, quincena 2. */
const GASTOS_Q2_8_15: Omit<Gasto, 'id' | 'quincena'>[] = [
  { categoriaId: 'hogar', descripcion: 'Gasolina', previsto: 700, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Limpieza hogar', previsto: 150, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Comida quincena', previsto: 1800, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Com. fin sem.', previsto: 400, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Agua', previsto: 180, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Gas', previsto: 100, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Mnt casa', previsto: 400, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Detergentes', previsto: 500, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Papel y jabon', previsto: 90, pagado: false, tipo: 'fijo' },
  { categoriaId: 'ahorro', descripcion: 'Ahorro', previsto: 0, pagado: false, tipo: 'fijo' },
  { categoriaId: 'ejercicio', descripcion: 'Ejercicio Ale', previsto: 300, pagado: false, tipo: 'fijo' },
  { categoriaId: 'credito', descripcion: 'Pago TC', previsto: 1200, pagado: false, tipo: 'fijo' },
  { categoriaId: 'adic', descripcion: 'Gastos varios', previsto: 500, pagado: false, tipo: 'fijo' },
];

/** Rango 15-20, quincena 1. */
const GASTOS_Q1_15_20: Omit<Gasto, 'id' | 'quincena'>[] = [
  { categoriaId: 'hogar', descripcion: 'Gasolina', previsto: 1100, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Limpieza hogar', previsto: 200, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Comida P1', previsto: 1600, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Com. fin sem.', previsto: 500, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Luz', previsto: 250, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Papel y jabon', previsto: 120, pagado: false, tipo: 'fijo' },
  { categoriaId: 'ahorro', descripcion: 'Ahorro', previsto: 0, pagado: false, tipo: 'fijo' },
  { categoriaId: 'escuelas', descripcion: 'Colegiatura Sofi', previsto: 1100, pagado: false, tipo: 'fijo' },
  { categoriaId: 'escuelas', descripcion: 'Colegiatura Rich', previsto: 1100, pagado: false, tipo: 'fijo' },
  { categoriaId: 'ejercicio', descripcion: 'Ejercicio JR', previsto: 400, pagado: false, tipo: 'fijo' },
  { categoriaId: 'credito', descripcion: 'Pago TC', previsto: 1200, pagado: false, tipo: 'fijo' },
  { categoriaId: 'adic', descripcion: 'Gastos varios', previsto: 600, pagado: false, tipo: 'fijo' },
];

/** Rango 15-20, quincena 2. */
const GASTOS_Q2_15_20: Omit<Gasto, 'id' | 'quincena'>[] = [
  { categoriaId: 'hogar', descripcion: 'Gasolina', previsto: 1100, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Limpieza hogar', previsto: 200, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Comida P1', previsto: 1600, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Com. fin sem.', previsto: 500, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Agua', previsto: 180, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Gas', previsto: 100, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Mnt casa', previsto: 600, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Detergentes', previsto: 600, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Papel y jabon', previsto: 120, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Minoxidil y pastilla', previsto: 180, pagado: false, tipo: 'fijo' },
  { categoriaId: 'ahorro', descripcion: 'Ahorro', previsto: 0, pagado: false, tipo: 'fijo' },
  { categoriaId: 'ejercicio', descripcion: 'Ejercicio Ale', previsto: 450, pagado: false, tipo: 'fijo' },
  { categoriaId: 'credito', descripcion: 'Pago TC', previsto: 1600, pagado: false, tipo: 'fijo' },
  { categoriaId: 'adic', descripcion: 'Gastos varios', previsto: 600, pagado: false, tipo: 'fijo' },
];

/** Mensual 8-15: un solo bloque con lo de las dos quincenas sumado. */
const GASTOS_MEN_8_15: Omit<Gasto, 'id' | 'quincena'>[] = [
  { categoriaId: 'hogar', descripcion: 'Gasolina', previsto: 1200, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Limpieza hogar', previsto: 300, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Comida del mes', previsto: 3200, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Com. fin sem.', previsto: 700, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Luz', previsto: 500, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Agua', previsto: 180, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Gas', previsto: 100, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Mnt casa', previsto: 400, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Detergentes', previsto: 400, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Papel y jabon', previsto: 180, pagado: false, tipo: 'fijo' },
  { categoriaId: 'ahorro', descripcion: 'Ahorro', previsto: 0, pagado: false, tipo: 'fijo' },
  { categoriaId: 'escuelas', descripcion: 'Colegiatura Sofi', previsto: 1800, pagado: false, tipo: 'fijo' },
  { categoriaId: 'ejercicio', descripcion: 'Ejercicio', previsto: 500, pagado: false, tipo: 'fijo' },
  { categoriaId: 'credito', descripcion: 'Pago TC', previsto: 1600, pagado: false, tipo: 'fijo' },
  { categoriaId: 'adic', descripcion: 'Gastos varios', previsto: 800, pagado: false, tipo: 'fijo' },
];

/** Mensual 15-20. */
const GASTOS_MEN_15_20: Omit<Gasto, 'id' | 'quincena'>[] = [
  { categoriaId: 'hogar', descripcion: 'Gasolina', previsto: 2000, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Limpieza hogar', previsto: 400, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Comida del mes', previsto: 3000, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Com. fin sem.', previsto: 1000, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Luz', previsto: 500, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Agua', previsto: 180, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Gas', previsto: 100, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Mnt casa', previsto: 600, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Detergentes', previsto: 600, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Papel y jabon', previsto: 240, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Minoxidil y pastilla', previsto: 180, pagado: false, tipo: 'fijo' },
  { categoriaId: 'ahorro', descripcion: 'Ahorro', previsto: 0, pagado: false, tipo: 'fijo' },
  { categoriaId: 'escuelas', descripcion: 'Colegiatura Sofi', previsto: 2200, pagado: false, tipo: 'fijo' },
  { categoriaId: 'escuelas', descripcion: 'Colegiatura Rich', previsto: 2200, pagado: false, tipo: 'fijo' },
  { categoriaId: 'ejercicio', descripcion: 'Ejercicio', previsto: 1150, pagado: false, tipo: 'fijo' },
  { categoriaId: 'credito', descripcion: 'Pago TC', previsto: 2400, pagado: false, tipo: 'fijo' },
  { categoriaId: 'adic', descripcion: 'Gastos varios', previsto: 1200, pagado: false, tipo: 'fijo' },
];

/** Mensual 20-40: lo de Q1 y Q2 juntos, sin duplicar lo que solo se paga una vez. */
const GASTOS_MEN_20_40: Omit<Gasto, 'id' | 'quincena'>[] = [
  { categoriaId: 'hogar', descripcion: 'Gasolina', previsto: 2800, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Limpieza hogar', previsto: 500, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Comida P1', previsto: 3200, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Com. fin sem.', previsto: 1000, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Luz', previsto: 500, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Agua', previsto: 180, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Gas', previsto: 100, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Mnt casa', previsto: 600, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Papel y jabon', previsto: 200, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Detergentes', previsto: 800, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Minoxidil y pastilla', previsto: 180, pagado: false, tipo: 'fijo' },
  { categoriaId: 'hogar', descripcion: 'Comida Gigi', previsto: 200, pagado: false, tipo: 'fijo' },
  { categoriaId: 'ahorro', descripcion: 'Ahorro', previsto: 0, pagado: false, tipo: 'fijo' },
  { categoriaId: 'escuelas', descripcion: 'Colegiatura Sofi', previsto: 2466, pagado: false, tipo: 'fijo' },
  { categoriaId: 'escuelas', descripcion: 'Colegiatura Rich', previsto: 2466, pagado: false, tipo: 'fijo' },
  { categoriaId: 'ejercicio', descripcion: 'Ejercicio JR', previsto: 400, pagado: false, tipo: 'fijo' },
  { categoriaId: 'ejercicio', descripcion: 'Ejercicio Sofi', previsto: 500, pagado: false, tipo: 'fijo' },
  { categoriaId: 'ejercicio', descripcion: 'Ejercicio Richi', previsto: 400, pagado: false, tipo: 'fijo' },
  { categoriaId: 'credito', descripcion: 'Pago TC', previsto: 3600, pagado: false, tipo: 'fijo' },
  { categoriaId: 'adic', descripcion: 'Gastos varios', previsto: 1200, pagado: false, tipo: 'fijo' },
];

/** Los juegos de cada rango, partidos en dos quincenas. */
const GASTOS_POR_RANGO: Record<RangoPredefinido, { q1: Omit<Gasto, 'id' | 'quincena'>[]; q2: Omit<Gasto, 'id' | 'quincena'>[]; men: Omit<Gasto, 'id' | 'quincena'>[] }> = {
  '8-15': { q1: GASTOS_Q1_8_15, q2: GASTOS_Q2_8_15, men: GASTOS_MEN_8_15 },
  '15-20': { q1: GASTOS_Q1_15_20, q2: GASTOS_Q2_15_20, men: GASTOS_MEN_15_20 },
  '20-40': { q1: GASTOS_Q1, q2: GASTOS_Q2, men: GASTOS_MEN_20_40 },
};

/**
 * Lo que entra por quincena (o por mes) en cada rango: sirve para los datos de
 * ejemplo de presupuesto e ingresos.
 */
const INGRESO_POR_RANGO: Record<RangoPredefinido, { mes: number; vales: number }> = {
  '8-15': { mes: 12000, vales: 900 },
  '15-20': { mes: 18000, vales: 1200 },
  '20-40': { mes: 27000, vales: 1345 },
};

function rangoPorMonto(monto: number): RangoPredefinido {
  if (monto <= 15000) return '8-15';
  if (monto <= 20000) return '15-20';
  return '20-40';
}

function rangoEfectivo(cfg: ConfigApp): RangoPredefinido {
  return cfg.rango === 'personalizado' ? rangoPorMonto(Number(cfg.montoPersonalizado) || 0) : cfg.rango;
}

/** Los gastos de ejemplo que corresponden a la config elegida. */
function seedGastosConfig(cfg: ConfigApp): Gasto[] {
  const marcar = (items: Omit<Gasto, 'id' | 'quincena'>[], q: Quincena): Gasto[] =>
    items.map((g, i) => ({ ...g, quincena: q, id: `${q}-${i}-${g.descripcion}` }));
  const juegos = GASTOS_POR_RANGO[rangoEfectivo(cfg)];
  return cfg.tipoPago === 'mensual'
    ? marcar(juegos.men, 'MEN')
    : [...marcar(juegos.q1, 'Q1'), ...marcar(juegos.q2, 'Q2')];
}

/** El presupuesto inicial (efectivo / vales / nomina + ingresos) de la config. */
function seedPresupuesto(cfg: ConfigApp): Presupuesto {
  const { mes, vales } = cfg.rango === 'personalizado'
    ? { mes: Number(cfg.montoPersonalizado) || 0, vales: 0 }
    : INGRESO_POR_RANGO[cfg.rango];
  const bloque = (efectivo: number, valesMes: number): PresupuestoQuincena => ({
    dinero: { efectivo, vales: valesMes, nomina: 0 },
    ingresos: [
      { id: 'efectivo', concepto: 'Nomina', monto: efectivo, saldo: efectivo },
      { id: 'vales', concepto: 'Vales', monto: valesMes, saldo: valesMes },
      { id: 'nomina', concepto: 'Efectivo', monto: 0, saldo: 0 },
    ],
  });
  // El periodo que no se usa queda VACIO de verdad: antes le quedaban los vales.
  const vacio: PresupuestoQuincena = { dinero: { efectivo: 0, vales: 0, nomina: 0 }, ingresos: [] };
  // En mensual, Q1 y Q2 quedan vacios: el dinero vive todo en MEN. Y al reves.
  return cfg.tipoPago === 'mensual'
    ? { q1: vacio, q2: { ...vacio, dinero: { ...vacio.dinero }, ingresos: [] }, men: bloque(mes, vales) }
    : { q1: bloque(Math.round(mes / 2), vales), q2: bloque(Math.round(mes / 2), vales), men: vacio };
}

const DEFAULT_CONFIG: ConfigApp = { rango: '20-40', tipoPago: 'quincenas', membresia: 'mensual', tipoGastos: 'previstos' };


const DEFAULT_PAGOS_TC: PagoTC[] = [
  { id: '1', fechaCompra: '2025-11-22', desc: 'TV', monto: 1270, mensualidad: 12, mensualidadPagada: 9, montoTotal: 15240, pagado: false },
  { id: '2', fechaCompra: '2025-11-22', desc: 'SEGURO TV', monto: 239, mensualidad: 12, mensualidadPagada: 9, montoTotal: 2868, pagado: false },
  { id: '3', fechaCompra: '2026-03-04', desc: 'NETFLIX', monto: 119, mensualidad: 1, mensualidadPagada: 0, montoTotal: 119, pagado: false },
  { id: '4', fechaCompra: '2026-03-06', desc: 'MEGACABLE', monto: 619, mensualidad: 1, mensualidadPagada: 0, montoTotal: 619, pagado: false },
  { id: '5', fechaCompra: '2026-03-04', desc: 'DISNEY +', monto: 159, mensualidad: 1, mensualidadPagada: 0, montoTotal: 159, pagado: false },
  { id: '6', fechaCompra: '2026-03-04', desc: 'XBOX GAME-PASS', monto: 220, mensualidad: 1, mensualidadPagada: 0, montoTotal: 219, pagado: false },
  { id: '7', fechaCompra: '2026-03-04', desc: 'GITHUB COPILOT', monto: 185, mensualidad: 1, mensualidadPagada: 0, montoTotal: 185, pagado: false },
  { id: '8', fechaCompra: '2026-03-04', desc: 'NETFLIX MA', monto: 139, mensualidad: 1, mensualidadPagada: 0, montoTotal: 119, pagado: false },
  { id: '9', fechaCompra: '2026-03-30', desc: 'SPOTIFY', monto: 239, mensualidad: 1, mensualidadPagada: 0, montoTotal: 240, pagado: false },
  { id: '10', fechaCompra: '2026-03-30', desc: 'SALDO TELCEL', monto: 200, mensualidad: 1, mensualidadPagada: 0, montoTotal: 200, pagado: false },
];

const DEFAULT_MOVIMIENTOS: Movimiento[] = [
  { id: 'm1', fecha: '2026-03-08', descripcion: 'Saldo inicial', compras: 0, abonos: 0 },
  { id: 'm2', fecha: '2026-03-08', descripcion: 'Inicio', compras: 2.65, abonos: 0 },
  { id: 'm3', fecha: '2026-03-09', descripcion: 'Pago', compras: 0, abonos: 19800 },
  { id: 'm4', fecha: '2026-03-06', descripcion: 'Gasolina', compras: 300, abonos: 0 },
  { id: 'm5', fecha: '2026-03-07', descripcion: 'Ortiz Vera', compras: 147, abonos: 0 },
  { id: 'm6', fecha: '2026-03-10', descripcion: 'Xbox live', compras: 219, abonos: 0 },
];

/**
 * Todas las claves que el servicio escribe en StorageService.
 * Se usan en resetTodo() para borrar todo lo guardado y que el constructor
 * vuelva a leer los defaults. Si se agrega una clave nueva, sumarla aqui.
 */
const KEYS_PERSISTIDAS = [
  'categorias', 'presupuesto', 'gastos', 'imprevistos', 'pagosTC', 'config',
  'deudas', 'deudores', 'deudoresLista', 'movimientos', 'movConfig', 'quincenaActual',
  'periodosCerrados',
] as const;

function migratePresupuesto(raw: any): Presupuesto {
  const base: Presupuesto = { q1: { dinero: { efectivo: 13500, vales: 1345, nomina: 0 }, ingresos: [] }, q2: { dinero: { efectivo: 13500, vales: 1345, nomina: 0 }, ingresos: [] }, men: { dinero: { efectivo: 0, vales: 0, nomina: 0 }, ingresos: [] } };
  const toDinero = (q: any, defecto: Dinero): Dinero => {
    if (q?.dinero) return { ...defecto, ...q.dinero };
    if (q?.efectivo !== undefined || q?.vales !== undefined || q?.nomina !== undefined) {
      return { efectivo: Number(q.efectivo ?? q.nomina ?? 0), vales: Number(q.vales ?? 0), nomina: Number(q.nomina ?? 0) };
    }
    return defecto;
  };
  const idLegacy = (id: string): string => id === 'nomina' ? 'efectivo' : id === 'efectivo' ? 'nomina' : id;
  const toIngresos = (q: any, dinero: Dinero): IngresoEntry[] => {
    const saldoLegacy = (id: string, monto: number): number => id === 'efectivo' ? Number(dinero.efectivo) || 0 : id === 'vales' ? Number(dinero.vales) || 0 : id === 'nomina' ? Number(dinero.nomina) || 0 : monto;
    const tieneDineroViejo = Object.prototype.hasOwnProperty.call(q ?? {}, 'efectivo') || Object.prototype.hasOwnProperty.call(q ?? {}, 'nomina') || Object.prototype.hasOwnProperty.call(q ?? {}, 'vales');
    const crudo: any[] = Array.isArray(q?.ingresos)
      ? q.ingresos
      : tieneDineroViejo
        ? [
            { id: 'efectivo', concepto: 'Nomina', monto: Number(q?.efectivo) || 0 },
            { id: 'vales', concepto: 'Vales', monto: Number(q?.vales) || 0 },
            { id: 'nomina', concepto: 'Efectivo', monto: Number(q?.nomina) || 0 },
          ]
        : [
            { id: 'efectivo', concepto: 'Nomina', monto: Number(dinero.efectivo) || 0 },
            { id: 'vales', concepto: 'Vales', monto: Number(dinero.vales) || 0 },
            { id: 'nomina', concepto: 'Efectivo', monto: Number(dinero.nomina) || 0 },
          ];
    return crudo.map((e: any, i: number) => {
      const idAleatorio = Date.now().toString() + i;
      const id = e?.saldo === undefined ? idLegacy(String(e?.id ?? idAleatorio)) : String(e?.id ?? idAleatorio);
      const monto = Number(e?.monto) || 0;
      const saldo = e?.saldo !== undefined ? Number(e.saldo) || 0 : saldoLegacy(id, monto);
      return { id, concepto: String(e?.concepto ?? 'Ingreso'), monto, saldo };
    });
  };
  const bloque = (q: any, defecto: Dinero): PresupuestoQuincena => {
    const dinero = toDinero(q, defecto);
    return { dinero, ingresos: toIngresos(q, dinero) };
  };
  return {
    q1: bloque(raw?.q1, base.q1.dinero),
    q2: bloque(raw?.q2, base.q2.dinero),
    men: bloque(raw?.men, base.men.dinero),
  };
}

/** Valida una config guardada: si cambian las opciones, cae en el default. */
function migrateConfig(raw: any): ConfigApp {
  const c = raw ?? {};
  const montoPersonalizado = Number(c.montoPersonalizado) || 0;
  const personalizadoValido = c.rango === 'personalizado' && montoPersonalizado > 0;
  const rango: RangoIngreso = personalizadoValido
    ? 'personalizado'
    : ['8-15', '15-20', '20-40'].includes(c.rango) ? c.rango : DEFAULT_CONFIG.rango;
  const tipoPago: TipoPago = c.tipoPago === 'mensual' || c.tipoPago === 'quincenas' ? c.tipoPago : DEFAULT_CONFIG.tipoPago;
  const membresia: TipoMembresia = c.membresia === 'anual' ? 'anual' : 'mensual';
  const tipoGastos: TipoGastos = c.tipoGastos === 'directos' ? 'directos' : 'previstos';
  return { rango, tipoPago, membresia, tipoGastos, ...(rango === 'personalizado' ? { montoPersonalizado } : {}) };
}

function migrarCategorias(raw: any): Categoria[] {
  const defaults = DEFAULT_CATEGORIAS.map(c => ({ ...c }));
  if (!Array.isArray(raw)) return defaults;
  const ids = new Set<string>();
  const nombres = new Set<string>();
  const categorias: Categoria[] = [];
  for (const item of raw) {
    const id = String(item?.id ?? '').trim();
    const nombre = String(item?.nombre ?? '').trim();
    if (!id || !nombre || ids.has(id)) continue;
    const clave = nombre.toLocaleLowerCase('es-MX');
    if (nombres.has(clave)) continue;
    const color = String(item?.color ?? '');
    categorias.push({
      id,
      nombre,
      color: COLOR_CATEGORIA.test(color) ? color : '#ddd',
      ...(typeof item?.icono === 'string' ? { icono: item.icono } : {}),
    });
    ids.add(id);
    nombres.add(clave);
  }
  return categorias.length ? categorias : defaults;
}


@Injectable({ providedIn: 'root' })
export class BudgetService {
  private storage = inject(StorageService);

  private _categorias$ = new BehaviorSubject<Categoria[]>(DEFAULT_CATEGORIAS.map(c => ({ ...c })));
  categorias$ = this._categorias$.asObservable();
  get categorias(): Categoria[] { return this._categorias$.value; }

  private _presupuesto$ = new BehaviorSubject<Presupuesto>(DEFAULT_PRESUPUESTO);
  private _gastos$ = new BehaviorSubject<Gasto[]>([]);
  private _dashboardRefresh$ = new Subject<void>();
  private _imprevistos$ = new BehaviorSubject<Imprevisto[]>([]);
  private _pagosTC$ = new BehaviorSubject<PagoTC[]>(DEFAULT_PAGOS_TC);
  private _deudas$ = new BehaviorSubject<Deuda[]>([]);
  private _deudores$ = new BehaviorSubject<Deudor[]>([{ id: '1', nombre: 'Miguel An...', monto: 360, faltaPago: true }]);

  presupuesto$ = this._presupuesto$.asObservable();
  gastos$ = this._gastos$.asObservable();
  dashboardRefresh$ = this._dashboardRefresh$.asObservable();
  imprevistos$ = this._imprevistos$.asObservable();
  pagosTC$ = this._pagosTC$.asObservable();
  deudas$ = this._deudas$.asObservable();
  deudores$ = this._deudores$.asObservable();
  private _deudoresLista$ = new BehaviorSubject<Deuda[]>([]);
  deudoresLista$ = this._deudoresLista$.asObservable();
  private _movimientos$ = new BehaviorSubject<Movimiento[]>([]);
  movimientos$ = this._movimientos$.asObservable();
  private _movConfig$ = new BehaviorSubject<MovConfig>({fechaCorte:13, fechaPago:6, ppngi:1280, numeroTarjeta:''});
  movConfig$ = this._movConfig$.asObservable();

  private _config$ = new BehaviorSubject<ConfigApp>(DEFAULT_CONFIG);
  config$ = this._config$.asObservable();

  private _quincenaActual$ = new BehaviorSubject<FiltroQuincena>('TODO');
  quincenaActual$!: any;
  getQuincenaActual(): FiltroQuincena { return this._quincenaActual$.value; }
  setQuincenaActual(q: FiltroQuincena) { this._quincenaActual$.next(q); this.storage.set('quincenaActual', q); }

  constructor() {
    this._quincenaActual$ = new BehaviorSubject<FiltroQuincena>(this.storage.get<FiltroQuincena>('quincenaActual', 'TODO'));
    this.quincenaActual$ = this._quincenaActual$.asObservable();
    const cfg = migrateConfig(this.storage.get<any>('config', DEFAULT_CONFIG));
    this._config$.next(cfg);
    const raw = this.storage.get<any>('presupuesto', null);
    const migrated = raw ? migratePresupuesto(raw) : seedPresupuesto(cfg);
    if (JSON.stringify(raw) !== JSON.stringify(migrated)) this.storage.set('presupuesto', migrated);
    this._presupuesto$.next(migrated);

    const rawCategorias = this.storage.get<any>('categorias', null);
    let categorias = migrarCategorias(rawCategorias);
    const rawGastos = this.storage.get<Gasto[] | null>('gastos', null);
    let gastos = rawGastos ? rawGastos.map(g => this.normalizarGasto(g)) : seedGastosConfig(cfg);
    const idsCategorias = new Set(categorias.map(c => c.id));
    const huerfanos = Array.from(new Set(gastos.map(g => g.categoriaId).filter(id => id && !idsCategorias.has(id))));
    if (huerfanos.length) {
      const sinCategoria = categorias.find(c => c.id === 'sin-categoria') ?? { id: 'sin-categoria', nombre: 'Sin categoría', color: '#ddd' };
      if (!categorias.some(c => c.id === sinCategoria.id)) categorias = [...categorias, sinCategoria];
      gastos = gastos.map(g => g.categoriaId === sinCategoria.id || huerfanos.includes(g.categoriaId)
        ? { ...g, categoriaId: sinCategoria.id }
        : g);
    }
    this._categorias$.next(categorias);
    if (JSON.stringify(rawCategorias) !== JSON.stringify(categorias)) this.persistCategorias(categorias);
    this._gastos$.next(gastos);
    if (!rawGastos || JSON.stringify(rawGastos) !== JSON.stringify(gastos)) this.persistGastos(gastos);
    this._imprevistos$.next(this.storage.get<Imprevisto[]>('imprevistos', []));
    const rawPagos = this.storage.get<any[]>('pagosTC', DEFAULT_PAGOS_TC);
    const migratedPagos: PagoTC[] = rawPagos.map((p: any) => {
      if (p.mensualidadPagada !== undefined) return p as PagoTC;
      if (p.mensualidad === 9 && p.montoTotal && p.monto) {
        const total = Math.round(p.montoTotal / p.monto) || 12;
        return { ...p, mensualidad: total, mensualidadPagada: 9 } as PagoTC;
      }
      return { ...p, mensualidadPagada: 0 } as PagoTC;
    });
    if (JSON.stringify(rawPagos) !== JSON.stringify(migratedPagos)) this.storage.set('pagosTC', migratedPagos);
    this._pagosTC$.next(migratedPagos);
    this._deudas$.next(this.storage.get<Deuda[]>('deudas', []));
    this._deudores$.next(this.storage.get<Deudor[]>('deudores', [{ id: '1', nombre: 'Miguel An...', monto: 360, faltaPago: true }]));
    this._deudoresLista$.next(this.storage.get<Deuda[]>('deudoresLista', []));
    this._movimientos$.next(this.storage.get<Movimiento[]>('movimientos', DEFAULT_MOVIMIENTOS));
    const rawMovConfig = this.storage.get<any>('movConfig', null);
    const movConfig: MovConfig = {
      fechaCorte: Number(rawMovConfig?.fechaCorte) || 13,
      fechaPago: Number(rawMovConfig?.fechaPago) || 6,
      ppngi: Number(rawMovConfig?.ppngi) || 1280,
      numeroTarjeta: String(rawMovConfig?.numeroTarjeta ?? ''),
    };
    if (JSON.stringify(rawMovConfig) !== JSON.stringify(movConfig)) this.storage.set('movConfig', movConfig);
    this._movConfig$.next(movConfig);
  }

  private persistCategorias(v: Categoria[]) { this.storage.set('categorias', v); }
  private persistGastos(v: Gasto[]) { this.storage.set('gastos', v); }
  private persistImprevistos(v: Imprevisto[]) { this.storage.set('imprevistos', v); }
  private persistPresupuesto(p: Presupuesto) {
    const bloque = (b: PresupuestoQuincena) => ({ dinero: { ...b.dinero }, ingresos: b.ingresos.map((i: IngresoEntry) => ({ ...i })) });
    const clone: Presupuesto = { q1: bloque(p.q1), q2: bloque(p.q2), men: bloque(p.men) };
    this.storage.set('presupuesto', clone); this._presupuesto$.next(clone);
  }

  getCategorias(): Categoria[] { return this._categorias$.value.map(c => ({ ...c })); }
  nombreCategoria(id: string): string { return this._categorias$.value.find(c => c.id === id)?.nombre ?? 'Sin categoría'; }
  colorCategoria(id: string): string { return this._categorias$.value.find(c => c.id === id)?.color ?? '#ddd'; }
  categoriaExiste(id: string): boolean { return this._categorias$.value.some(c => c.id === id); }
  cantidadGastosCategoria(id: string): number { return this._gastos$.value.filter(g => g.categoriaId === id).length; }

  private validarCategoria(dto: { nombre?: string; color?: string }, id?: string): string | null {
    const nombre = String(dto.nombre ?? '').trim();
    if (!nombre) return 'Poné un nombre para la categoría';
    if (!COLOR_CATEGORIA.test(String(dto.color ?? ''))) return 'Elegí un color válido';
    const clave = nombre.toLocaleLowerCase('es-MX');
    if (this._categorias$.value.some(c => c.id !== id && c.nombre.trim().toLocaleLowerCase('es-MX') === clave)) {
      return 'Ya existe una categoría con ese nombre';
    }
    return null;
  }

  addCategoria(dto: Omit<Categoria, 'id'>): { ok: boolean; error?: string; categoria?: Categoria } {
    const error = this.validarCategoria(dto);
    if (error) return { ok: false, error };
    const categoria: Categoria = {
      id: `cat_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
      nombre: dto.nombre.trim(),
      color: dto.color.trim(),
      ...(dto.icono ? { icono: dto.icono } : {}),
    };
    const next = [...this._categorias$.value, categoria];
    this._categorias$.next(next);
    this.persistCategorias(next);
    return { ok: true, categoria };
  }

  updateCategoria(id: string, patch: Partial<Omit<Categoria, 'id'>>): { ok: boolean; error?: string } {
    const actual = this._categorias$.value.find(c => c.id === id);
    if (!actual) return { ok: false, error: 'No encontramos esa categoría' };
    const candidato = { ...actual, ...patch };
    const error = this.validarCategoria(candidato, id);
    if (error) return { ok: false, error };
    const next = this._categorias$.value.map(c => c.id === id
      ? { ...c, nombre: candidato.nombre.trim(), color: candidato.color.trim() }
      : c);
    this._categorias$.next(next);
    this.persistCategorias(next);
    return { ok: true };
  }

  deleteCategoria(id: string): { ok: boolean; error?: string } {
    if (this._categorias$.value.length <= 1) return { ok: false, error: 'Debe quedar al menos una categoría' };
    if (this.cantidadGastosCategoria(id) > 0) return { ok: false, error: 'No se puede borrar: hay gastos que usan esta categoría' };
    const next = this._categorias$.value.filter(c => c.id !== id);
    if (next.length === this._categorias$.value.length) return { ok: false, error: 'No encontramos esa categoría' };
    this._categorias$.next(next);
    this.persistCategorias(next);
    return { ok: true };
  }

  /** 'Q1' | 'Q2' | 'MEN' -> la clave del presupuesto. Un solo lugar. */
  private clave(q: Quincena): 'q1' | 'q2' | 'men' { return q === 'Q1' ? 'q1' : q === 'Q2' ? 'q2' : 'men'; }
  /** Los periodos que existen segun la config: dos quincenas o el mes. */
  periodos(): Quincena[] { return this._config$.value.tipoPago === 'mensual' ? ['MEN'] : ['Q1', 'Q2']; }

  getPresupuesto(): Presupuesto { return this._presupuesto$.value; }
  getConfig(): ConfigApp { return this._config$.value; }
  /** Membresia elegida: se muestra en el perfil. */
  getMembresia(): TipoMembresia { return this._config$.value.membresia; }

  getIngresos(q: Quincena): IngresoEntry[] { return this.getPresupuesto()[this.clave(q)].ingresos; }
  getIngresoTotal(q: Quincena): number { return this.getIngresos(q).reduce((s, e) => s + (Number(e.monto) || 0), 0); }
  saldoIngreso(e: IngresoEntry): number { return Number(e.saldo ?? e.monto) || 0; }
  getDinero(q: Quincena): Dinero { return this.getPresupuesto()[this.clave(q)].dinero; }
  getDineroTotal(q: Quincena): number { return this.getIngresos(q).reduce((s, e) => s + this.saldoIngreso(e), 0); }
  getMontoByConcepto(q: Quincena, concepto: string): number { const f = this.getIngresos(q).find(e => e.concepto.toLowerCase() === concepto.toLowerCase()); return f ? f.monto : 0; }
  nombreFuente(id: string): string {
    const keys: (keyof Presupuesto)[] = ['q1', 'q2', 'men'];
    for (const key of keys) {
      const e = this._presupuesto$.value[key].ingresos.find(x => x.id === id);
      if (e) return e.concepto;
    }
    return id === 'efectivo' ? 'Efectivo' : id === 'vales' ? 'Vales/Despensa' : id === 'nomina' ? 'Nómina' : id;
  }
  saldoFuente(q: Quincena, fuente: string): number {
    const ingresos = this.getIngresos(q);
    const entry = ingresos.find(x => x.id === fuente)
      ?? ingresos.find(x => x.concepto.toLowerCase() === fuente.toLowerCase());
    return entry ? this.saldoIngreso(entry) : 0;
  }

  updatePresupuesto(p: Presupuesto) { this.persistPresupuesto(p); }
  patchDinero(q: Quincena, patch: Partial<Dinero>) {
    const cur = this.getPresupuesto();
    const target = cur[this.clave(q)].dinero;
    Object.assign(target, { efectivo: patch.efectivo !== undefined ? Number(patch.efectivo) || 0 : target.efectivo, vales: patch.vales !== undefined ? Number(patch.vales) || 0 : target.vales, nomina: patch.nomina !== undefined ? Number(patch.nomina) || 0 : target.nomina });
    this.persistPresupuesto(cur);
  }
  patchPresupuesto(q: Quincena, patch: Partial<Record<string, number>>) { this.patchDinero(q, patch as Partial<Dinero>); }

  addIngreso(q: Quincena, concepto: string, monto: number) {
    const cur = this.getPresupuesto();
    const target = cur[this.clave(q)];
    const valor = Number(monto) || 0;
    target.ingresos.push({ id: Date.now().toString(), concepto: concepto.trim() || 'Ingreso', monto: valor, saldo: valor });
    this.persistPresupuesto(cur);
  }
  updateIngreso(q: Quincena, id: string, patch: Partial<IngresoEntry>) {
    const cur = this.getPresupuesto();
    const target = cur[this.clave(q)];
    const idx = target.ingresos.findIndex(e => e.id === id);
    if (idx < 0) return;
    const actual = target.ingresos[idx];
    const monto = patch.monto !== undefined ? Number(patch.monto) || 0 : actual.monto;
    const saldo = patch.saldo !== undefined ? Number(patch.saldo) || 0 : Math.max(0, this.saldoIngreso(actual) + monto - (Number(actual.monto) || 0));
    target.ingresos[idx] = { ...actual, ...patch, monto, saldo };
    this.persistPresupuesto(cur);
  }
  removeIngreso(q: Quincena, id: string) {
    const cur = this.getPresupuesto();
    const target = cur[this.clave(q)];
    target.ingresos = target.ingresos.filter(e => e.id !== id);
    this.persistPresupuesto(cur);
  }

  /** Mueve dinero de/para una fuente. `delta` es positivo al devolver. */
  private patchFuente(q: Quincena, fuente: string, delta: number) {
    const cur = this.getPresupuesto();
    const bloque = cur[this.clave(q)];
    let idx = bloque.ingresos.findIndex(e => e.id === fuente);
    if (idx < 0) idx = bloque.ingresos.findIndex(e => e.concepto.toLowerCase() === fuente.toLowerCase());
    if (idx < 0 && bloque.ingresos.length) idx = 0;
    const actual = bloque.ingresos[idx];
    if (!actual) return;
    actual.saldo = Math.max(0, this.saldoIngreso(actual) + delta);
    this.persistPresupuesto(cur);
  }

  getGastos(q?: Quincena): Gasto[] { const all = this._gastos$.value; return q ? all.filter(g => g.quincena === q) : all; }
  estadoGasto(g: Gasto): 'Pagado' | 'Parcial' | 'Pendiente' {
    const previsto = Number(g.previsto) || 0;
    if (previsto <= 0) return 'Pendiente';
    const abonado = Number(g.importeReal) || 0;
    if (g.pagado || abonado >= previsto) return 'Pagado';
    if (abonado > 0) return 'Parcial';
    return 'Pendiente';
  }
  private normalizarGasto(g: Gasto): Gasto {
    return { ...g, pagado: this.estadoGasto(g) === 'Pagado' };
  }
  recargarGastos() {
    const raw = this.storage.get<Gasto[] | null>('gastos', null);
    const next = raw ? raw.map(g => this.normalizarGasto(g)) : seedGastosConfig(this._config$.value);
    this._gastos$.next(next);
    if (!raw || JSON.stringify(raw) !== JSON.stringify(next)) this.persistGastos(next);
  }
  addGasto(g: Omit<Gasto, 'id'>) {
    if (!this.categoriaExiste(g.categoriaId)) return;
    const gastado = Number(g.importeReal) || 0;
    const gasto = this.normalizarGasto({ ...g, id: Date.now().toString(), importeReal: gastado, abonos: g.abonos ?? [] } as Gasto);
    const next = [...this._gastos$.value, gasto];
    this._gastos$.next(next); this.persistGastos(next);
    this._dashboardRefresh$.next();
  }
  removeGasto(id: string) { const next = this._gastos$.value.filter(g => g.id !== id); this._gastos$.next(next); this.persistGastos(next); }
  updateGasto(id: string, patch: Partial<Gasto>) {
    if (patch.categoriaId !== undefined && !this.categoriaExiste(patch.categoriaId)) return;
    const next = this._gastos$.value.map(g => {
      if (g.id !== id) return g;
      const updated = { ...g, ...patch };
      if (patch.importeReal !== undefined || patch.previsto !== undefined || patch.pagado !== undefined) {
        return this.normalizarGasto(updated);
      }
      return updated;
    });
    this._gastos$.next(next); this.persistGastos(next);
  }
  registrarAbonoGasto(id: string, monto: number, fuente: FuenteDinero, tipo: 'abono' | 'liquidacion'): boolean {
    const gasto = this._gastos$.value.find(g => g.id === id);
    if (!gasto || monto <= 0) return false;
    const importe = Math.min(Math.max(0, Number(gasto.previsto) || 0), (Number(gasto.importeReal) || 0) + monto);
    const aplicado = Math.max(0, importe - (Number(gasto.importeReal) || 0));
    if (aplicado <= 0) return false;
    const saldo = this.saldoFuente(gasto.quincena, fuente);
    if (saldo < (Number(monto) || 0)) return false;
    const gastoActualizado = this.normalizarGasto({
      ...gasto,
      abonos: [...(gasto.abonos ?? []), { id: `${Date.now()}-${Math.random().toString(16).slice(2)}`, fecha: new Date().toISOString().slice(0, 10), monto: aplicado, fuente, tipo }],
      importeReal: importe,
    } as Gasto);
    this.patchFuente(gasto.quincena, fuente, -aplicado);
    const next = this._gastos$.value.map(g => g.id === id ? gastoActualizado : g);
    this._gastos$.next(next); this.persistGastos(next);
    this._dashboardRefresh$.next();
    return true;
  }
  eliminarAbonoGasto(id: string, abonoId: string) {
    const gasto = this._gastos$.value.find(g => g.id === id);
    const abono = gasto?.abonos?.find(a => a.id === abonoId);
    if (!gasto || !abono) return;
    const abonos = (gasto.abonos ?? []).filter(a => a.id !== abonoId);
    const importeReal = abonos.reduce((s, a) => s + (Number(a.monto) || 0), 0);
    const gastoActualizado = this.normalizarGasto({ ...gasto, abonos, importeReal } as Gasto);
    this.patchFuente(gasto.quincena, abono.fuente, Number(abono.monto) || 0);
    const next = this._gastos$.value.map(g => g.id === id ? gastoActualizado : g);
    this._gastos$.next(next); this.persistGastos(next);
    this._dashboardRefresh$.next();
  }
  limpiarAbonosGasto(id: string) {
    const gasto = this._gastos$.value.find(g => g.id === id);
    if (!gasto) return;
    const devoluciones = (gasto.abonos ?? []).reduce((acc: Record<string, number>, a) => {
      acc[a.fuente] = (acc[a.fuente] || 0) + (Number(a.monto) || 0);
      return acc;
    }, {});
    for (const [fuente, monto] of Object.entries(devoluciones)) this.patchFuente(gasto.quincena, fuente, monto);
    const next = this._gastos$.value.map(g => g.id === id ? { ...g, abonos: [], importeReal: 0, pagado: false } : g);
    this._gastos$.next(next); this.persistGastos(next);
    this._dashboardRefresh$.next();
  }

  getImprevistos(q?: Quincena): Imprevisto[] { const all = this._imprevistos$.value; return q ? all.filter(i => i.quincena === q) : all; }
  recargarImprevistos() {
    const raw = this.storage.get<Imprevisto[] | null>('imprevistos', null);
    const next = raw ?? [];
    this._imprevistos$.next(next);
    if (!raw) this.persistImprevistos(next);
  }
  addImprevisto(i: Omit<Imprevisto, 'id'>): boolean {
    const monto = Number(i.importe) || 0;
    const fuente = i.fuente || this.getIngresos(i.quincena)[0]?.id || '';
    if (!fuente || monto <= 0 || this.saldoFuente(i.quincena, fuente) < monto) return false;
    const imp: Imprevisto = { ...i, id: Date.now().toString(), fuente, importe: monto };
    const next = [...this._imprevistos$.value, imp];
    this._imprevistos$.next(next); this.persistImprevistos(next);
    this.patchFuente(imp.quincena, fuente, -monto);
    this._dashboardRefresh$.next();
    return true;
  }
  toggleImprevisto(id: string) { const next = this._imprevistos$.value.map(x => x.id === id ? { ...x, pagado: !x.pagado } : x); this._imprevistos$.next(next); this.persistImprevistos(next); }
  removeImprevisto(id: string) {
    const imp = this._imprevistos$.value.find(x => x.id === id);
    const next = this._imprevistos$.value.filter(x => x.id !== id);
    this._imprevistos$.next(next); this.persistImprevistos(next);
    if (imp?.fuente) this.patchFuente(imp.quincena, imp.fuente, Number(imp.importe) || 0);
    this._dashboardRefresh$.next();
  }

  getPagosTC() { return this._pagosTC$.value; }
  togglePagoTC(id: string) { const next = this._pagosTC$.value.map(p => p.id === id ? { ...p, pagado: !p.pagado } : p); this._pagosTC$.next(next); this.storage.set('pagosTC', next); }
  addPagoTC(p: Omit<PagoTC, 'id'>) { const np: PagoTC = { ...p, id: Date.now().toString() }; const next = [...this._pagosTC$.value, np]; this._pagosTC$.next(next); this.storage.set('pagosTC', next); }
  updatePagoTC(id: string, patch: Partial<PagoTC>) { const next = this._pagosTC$.value.map(p => p.id === id ? { ...p, ...patch } : p); this._pagosTC$.next(next); this.storage.set('pagosTC', next); }
  removePagoTC(id: string) { const next = this._pagosTC$.value.filter(p => p.id !== id); this._pagosTC$.next(next); this.storage.set('pagosTC', next); }

  getDeudas() { return this._deudas$.value; }
  addDeuda(d: Omit<Deuda, 'id'>) { const nd: Deuda = { ...d, id: Date.now().toString() }; const next = [...this._deudas$.value, nd]; this._deudas$.next(next); this.storage.set('deudas', next); }
  updateDeuda(id: string, patch: Partial<Deuda>) { const next = this._deudas$.value.map(d => d.id === id ? { ...d, ...patch } : d); this._deudas$.next(next); this.storage.set('deudas', next); }
  removeDeuda(id: string) { const next = this._deudas$.value.filter(d => d.id !== id); this._deudas$.next(next); this.storage.set('deudas', next); }

  getDeudores() { return this._deudores$.value; }
  addDeudor(d: Deudor) { const next = [...this._deudores$.value, d]; this._deudores$.next(next); this.storage.set('deudores', next); }
  getDeudoresLista() { return this._deudoresLista$.value; }
  addDeudorLista(d: Omit<Deuda, 'id'>) { const nd: Deuda = { ...d, id: Date.now().toString() }; const next = [...this._deudoresLista$.value, nd]; this._deudoresLista$.next(next); this.storage.set('deudoresLista', next); }
  updateDeudorLista(id: string, patch: Partial<Deuda>) { const next = this._deudoresLista$.value.map(d => d.id === id ? { ...d, ...patch } : d); this._deudoresLista$.next(next); this.storage.set('deudoresLista', next); }
  removeDeudorLista(id: string) { const next = this._deudoresLista$.value.filter(d => d.id !== id); this._deudoresLista$.next(next); this.storage.set('deudoresLista', next); }
  getMovimientos(){ return this._movimientos$.value; }
  addMovimiento(m: Omit<Movimiento,'id'>){ const n: Movimiento={...m, id: Date.now().toString()}; const next=[...this._movimientos$.value, n]; this._movimientos$.next(next); this.storage.set('movimientos', next); }
  updateMovimiento(id:string, patch:Partial<Movimiento>){ const next=this._movimientos$.value.map(x=>x.id===id?{...x,...patch}:x); this._movimientos$.next(next); this.storage.set('movimientos', next); }
  removeMovimiento(id:string){ const next=this._movimientos$.value.filter(x=>x.id!==id); this._movimientos$.next(next); this.storage.set('movimientos', next); }
  getMovConfig(): MovConfig { return this._movConfig$.value; }
  setMovConfig(c: MovConfig){ this._movConfig$.next(c); this.storage.set('movConfig', c); }

  private clonar<T>(valor: T): T { return JSON.parse(JSON.stringify(valor)) as T; }

  getPeriodosCerrados(): PeriodosCerrados { return this.storage.get<PeriodosCerrados>('periodosCerrados', {}); }

  marcarPeriodoCerrado(clave: string): void {
    const cerrados = this.getPeriodosCerrados();
    cerrados[clave] = new Date().toISOString();
    this.storage.set('periodosCerrados', cerrados);
  }

  snapshot(): BackupSnapshot {
    return {
      version: 1,
      categorias: this.clonar(this.getCategorias()),
      presupuesto: this.clonar(this.getPresupuesto()),
      gastos: this.clonar(this.getGastos()),
      imprevistos: this.clonar(this._imprevistos$.value),
      pagosTC: this.clonar(this.getPagosTC()),
      config: this.clonar(this.getConfig()),
      deudas: this.clonar(this.getDeudas()),
      deudores: this.clonar(this.getDeudores()),
      deudoresLista: this.clonar(this.getDeudoresLista()),
      movimientos: this.clonar(this.getMovimientos()),
      movConfig: this.clonar(this.getMovConfig()),
      quincenaActual: this.getQuincenaActual(),
      periodosCerrados: this.clonar(this.getPeriodosCerrados())
    };
  }

  /**
   * Borra todo lo guardado y vuelve a cargar los datos de ejemplo.
   * NO HAY FORMA DE DESHACER: se pierde todo lo capturado a mano.
   *
   * Hace falta porque los seeds (GASTOS_Q1, GASTOS_Q2, DEFAULT_*) solo se leen
   * cuando no hay nada en localStorage. Editar el codigo no cambia lo que ya
   * esta guardado, asi que sin esto no hay manera de aplicar los cambios.
   *
   * @param only Gastos si es true, solo restablece los gastos y las quincenas,
   *                    dejando deudas, deudores y movimientos como estan.
   */
  resetTodo(only?: Gasto[]) {
    if (only) {
      const gastos = only;
      this._gastos$.next(gastos);
      this.persistGastos(gastos);
      return;
    }
    for (const key of KEYS_PERSISTIDAS) this.storage.remove(key);
    // Recarga la pagina para que el constructor del servicio vuelva a leer
    // todo desde los defaults, en vez de intentar reconstruirlo a mano.
    if (typeof window !== 'undefined') window.location.reload();
  }

  /**
   * Restablece con la config que se eligio en el wizard. Los gastos pueden
   * volver a los default, filtrarse por categoria, quedar vacios o conservar
   * los actuales limpios (sin pagos ni abonos).
   * No recarga la pagina: actualiza los observables para que se vea al toque.
   */
  resetConConfig(cfg: ConfigApp, modo: ModoGastosReset = 'default', categoriasSeleccionadas: string[] = []) {
    const limpio = migrateConfig(cfg);
    // En modo "solo directos" no se cargan gastos previstos: equivale a arrancar vacio.
    const modoEfectivo: ModoGastosReset = limpio.tipoGastos === 'directos' ? 'vacio' : modo;
    const gastosActuales = this.clonar(this.getGastos());
    const seleccion = categoriasSeleccionadas.length ? categoriasSeleccionadas : DEFAULT_CATEGORIAS.map(c => c.id);
    this.storage.set('config', limpio);
    this._config$.next(limpio);
    const categorias = modoEfectivo === 'actuales' ? this.getCategorias()
      : modoEfectivo === 'seleccion' ? this.categoriasDefault().filter(c => seleccion.includes(c.id))
      : this.categoriasDefault();
    this._categorias$.next(categorias);
    this.persistCategorias(categorias);
    // Borra lo del usuario y siembra lo que corresponda segun el modo elegido.
    for (const key of ['gastos', 'imprevistos', 'deudas', 'deudores', 'deudoresLista', 'movimientos', 'periodosCerrados'] as const) this.storage.remove(key);
    const defaults = () => this.gastosDefaultPara(limpio);
    const gastos = modoEfectivo === 'default' ? defaults()
      : modoEfectivo === 'seleccion' ? defaults().filter(g => seleccion.includes(g.categoriaId))
      : modoEfectivo === 'vacio' ? []
      : gastosActuales.map(g => this.normalizarGasto({
          ...g,
          previsto: Number(g.previsto) || 0,
          importeReal: 0,
          abonos: [],
          pagado: false,
          quincena: limpio.tipoPago === 'mensual' ? 'MEN' : (g.quincena === 'MEN' ? 'Q1' : g.quincena),
        }));
    this._gastos$.next(gastos); this.persistGastos(gastos);
    this._imprevistos$.next([]); this.persistImprevistos([]);
    this._pagosTC$.next(DEFAULT_PAGOS_TC.map(p => ({ ...p }))); this.storage.set('pagosTC', this._pagosTC$.value);
    this._deudas$.next([]); this.storage.set('deudas', []);
    this._deudores$.next([{ id: '1', nombre: 'Miguel An...', monto: 360, faltaPago: true }]); this.storage.set('deudores', this._deudores$.value);
    this._deudoresLista$.next([]); this.storage.set('deudoresLista', []);
    this._movimientos$.next(DEFAULT_MOVIMIENTOS.map(m => ({ ...m }))); this.storage.set('movimientos', this._movimientos$.value);
    this._movConfig$.next({ fechaCorte: 13, fechaPago: 6, ppngi: 1280, numeroTarjeta: '' }); this.storage.set('movConfig', this._movConfig$.value);
    this.persistPresupuesto(seedPresupuesto(limpio));
    // El periodo activo vuelve al general: si queda en Q2 y ahora es mensual,
    // el dashboard no tendria con que comparar.
    this.setQuincenaActual('TODO');
  }

  /** Categorias de fabrica, para el wizard de restablecimiento. */
  categoriasDefault(): Categoria[] { return DEFAULT_CATEGORIAS.map(c => ({ ...c })); }

  /** Los gastos default de una config, ya con id. */
  gastosDefaultPara(cfg: ConfigApp): Gasto[] { return seedGastosConfig(migrateConfig(cfg)); }

  /** Los defaults de gastos de la config actual, ya con id. */
  gastosPorDefecto(): Gasto[] { return this.gastosDefaultPara(this._config$.value); }

  /**
   * Resumen de los datos de ejemplo de una config, sin aplicarla: sirve para
   * previsualizar en el wizard cuantos gastos y de cuanto son.
   */
  resumenPorConfig(cfg: ConfigApp): { gastos: number; previstos: number } {
    const gastos = seedGastosConfig(migrateConfig(cfg));
    return { gastos: gastos.length, previstos: gastos.reduce((s, g) => s + g.previsto, 0) };
  }

  resumenQuincena(q: Quincena) {
    const gastos = this.getGastos(q);
    const previstos = gastos.reduce((s, g) => s + g.previsto, 0);
    const reales = gastos.reduce((s, g) => s + (Number(g.importeReal) || 0), 0) + this.getImprevistos(q).filter(i => i.pagado).reduce((s, i) => s + i.importe, 0);
    const imprevistos = this.getImprevistos(q).reduce((s, i) => s + i.importe, 0);
    const ingreso = this.getDineroTotal(q);
    const sobrante = ingreso - previstos;
    const pendiente = previstos - reales;
    return { previstos, reales, imprevistos, ingreso, sobrante, pendiente, gastos };
  }

  breakdownCategoria(q: Quincena) {
    const gastos = this.getGastos(q);
    const map = new Map<string, number>();
    gastos.forEach(g => map.set(g.categoriaId, (map.get(g.categoriaId) || 0) + g.previsto));
    return Array.from(map.entries()).map(([id, total]) => ({
      categoria: this._categorias$.value.find(c => c.id === id) ?? { id, nombre: this.nombreCategoria(id), color: this.colorCategoria(id) },
      total, previo: total
    }));
  }
}
