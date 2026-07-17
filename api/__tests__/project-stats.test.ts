import { describe, expect, it } from "vitest";
import { calculateCostTracking } from "../lib/project-stats";

describe("project cost tracking", () => {
  it("compares only projects with an explicitly recorded actual cost", () => {
    expect(calculateCostTracking([
      { montoTotal: "1000.00", costoReal: "1125.50" },
      { montoTotal: "500.00", costoReal: "450.00" },
      { montoTotal: "9000.00", costoReal: null },
    ])).toEqual({
      totalCostoReal: 1575.5,
      totalEstimadoComparable: 1500,
      proyectosConCostoReal: 2,
      desviacionCosto: 75.5,
      desviacionPorcentaje: 5,
    });
  });

  it("does not invent a percentage when no estimated baseline exists", () => {
    expect(calculateCostTracking([{ montoTotal: null, costoReal: "200.00" }]).desviacionPorcentaje).toBeNull();
  });
});
