import { and, desc, eq } from "drizzle-orm";
import { budgetItems, historicalPrices } from "../../db/schema";
import { getDb } from "../queries/connection";

interface EnrichResult {
  total: number;
  enriched: number;
  pendingRealData: number;
  noReference: number;
  details: Array<{
    itemId: number;
    description: string;
    status: string;
    matchedPrice: string | null;
    source: string | null;
  }>;
}

function similarity(a: string, b: string): number {
  const an = a.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const bn = b.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const wordsA = new Set(an.split(/\s+/).filter(w => w.length > 2));
  const wordsB = new Set(bn.split(/\s+/).filter(w => w.length > 2));
  if (!wordsA.size || !wordsB.size) return 0;
  const intersection = [...wordsA].filter(w => wordsB.has(w)).length;
  return intersection / Math.max(wordsA.size, wordsB.size);
}

export async function enrichBudgetWithHistoricalPrices(
  projectId: number,
  organizationId: number,
): Promise<EnrichResult> {
  const db = getDb();

  const items = await db.select().from(budgetItems).where(
    and(
      eq(budgetItems.projectId, projectId),
      eq(budgetItems.validationStatus, "pendiente_revision"),
    ),
  );

  if (!items.length) {
    return { total: 0, enriched: 0, pendingRealData: 0, noReference: 0, details: [] };
  }

  const prices = await db.select().from(historicalPrices).where(
    and(
      eq(historicalPrices.organizationId, organizationId),
      eq(historicalPrices.validationStatus, "aprobado"),
    ),
  ).orderBy(desc(historicalPrices.observedAt));

  const details: EnrichResult["details"] = [];
  let enriched = 0;
  let pending = 0;
  let noRef = 0;

  for (const item of items) {
    const descWords = item.description?.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "") ?? "";
    const itemUnit = item.unit?.toLowerCase().trim();

    let bestMatch: (typeof prices)[0] | null = null;
    let bestScore = 0;

    for (const price of prices) {
      const priceName = price.resourceName.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      const priceUnit = price.unit?.toLowerCase().trim();

      const nameScore = similarity(descWords, priceName);
      const unitBonus = itemUnit && priceUnit && itemUnit === priceUnit ? 0.2 : 0;
      const score = nameScore + unitBonus;

      if (score > bestScore && score >= 0.5) {
        bestScore = score;
        bestMatch = price;
      }
    }

    if (bestMatch && bestScore >= 0.5) {
      await db.update(budgetItems).set({
        unitPrice: bestMatch.price,
        currency: bestMatch.currency,
        totalPrice: item.quantity !== null
          ? String(Number(item.quantity) * Number(bestMatch.price))
          : null,
        source: `Precio histórico (${Math.round(bestScore * 100)}% similitud) · ${bestMatch.source}`,
        validationStatus: "pendiente_revision",
        updatedAt: new Date(),
      }).where(eq(budgetItems.id, item.id));
      enriched++;
      details.push({
        itemId: item.id,
        description: item.description ?? "",
        status: "enriched",
        matchedPrice: `${bestMatch.currency} ${bestMatch.price}`,
        source: bestMatch.source,
      });
    } else if (item.unit && item.quantity !== null) {
      // Tiene unidad y cantidad pero no hay precio histórico
      pending++;
      details.push({
        itemId: item.id,
        description: item.description ?? "",
        status: "pending_real_data",
        matchedPrice: null,
        source: null,
      });
    } else {
      // Sin unidad ni cantidad — no se puede valorizar
      noRef++;
      details.push({
        itemId: item.id,
        description: item.description ?? "",
        status: "no_reference",
        matchedPrice: null,
        source: null,
      });
    }
  }

  return { total: items.length, enriched, pendingRealData: pending, noReference: noRef, details };
}
