import { eq, and } from 'drizzle-orm'
import type { PgTable } from 'drizzle-orm/pg-core'
import { getDb } from './connection'

/* ------------------------------------------------------------------ */
/*  Soft Delete Helpers                                               */
/* ------------------------------------------------------------------ */

export async function softDelete<T extends PgTable>(table: T, id: number) {
  const db = getDb()
  return db
    .update(table)
    .set({ active: false } as any)
    .where(eq((table as any).id, id))
}

export async function restoreSoftDelete<T extends PgTable>(table: T, id: number) {
  const db = getDb()
  return db
    .update(table)
    .set({ active: true } as any)
    .where(eq((table as any).id, id))
}

export async function hardDelete<T extends PgTable>(table: T, id: number) {
  const db = getDb()
  return db.delete(table).where(eq((table as any).id, id))
}

export function withActive() {
  return (table: any) => eq(table.active, true)
}

export function andActive<T>(condition: T) {
  return and(condition as any, eq((condition as any).active ?? ({} as any), true) as any) as T
}
