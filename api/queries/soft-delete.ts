import { eq, and } from 'drizzle-orm'
import type { MySqlTable } from 'drizzle-orm/mysql-core'
import { getDb } from './connection'

/* ------------------------------------------------------------------ */
/*  Soft Delete Helpers                                               */
/* ------------------------------------------------------------------ */

/**
 * Marca un registro como eliminado (soft delete).
 * No elimina físicamente de la base de datos.
 */
export async function softDelete<T extends MySqlTable>(table: T, id: number) {
  const db = getDb()
  return db
    .update(table)
    .set({ active: false } as any)
    .where(eq((table as any).id, id))
}

/**
 * Restaura un registro previamente eliminado.
 */
export async function restoreSoftDelete<T extends MySqlTable>(table: T, id: number) {
  const db = getDb()
  return db
    .update(table)
    .set({ active: true } as any)
    .where(eq((table as any).id, id))
}

/**
 * Elimina permanentemente un registro (hard delete).
 * Usar con precaucion.
 */
export async function hardDelete<T extends MySqlTable>(table: T, id: number) {
  const db = getDb()
  return db.delete(table).where(eq((table as any).id, id))
}

/**
 * Filtro para listar solo registros activos.
 * Uso: db.select().from(table).where(withActive())
 */
export function withActive() {
  return (table: any) => eq(table.active, true)
}

/**
 * Combina una condicion existente con el filtro de activos.
 * Uso: db.select().from(table).where(andActive(eq(table.id, 1)))
 */
export function andActive<T>(condition: T) {
  return and(condition as any, eq((condition as any).active ?? ({} as any), true) as any) as T
}
