import { describe, expect, it } from "vitest";
import { extractTenderFactsLocally } from "../lib/local-tender-extractor";

describe("local tender extraction", () => {
  it("extracts sourced facts without inventing economic values", () => {
    const pages = Array.from({ length: 22 }, () => "");
    pages[0] = "N° CDA-015-2026 Servicio de mantención mecánica de equipos de prechancado, chancador primario hipógeno y equipos asociados. BASES TÉCNICAS PARA LICITACIÓN";
    pages[2] = "Teck Carmen de Andacollo. La faena se ubica en Andacollo a 57 km al sur de La Serena, cuya cota máxima es 1.010 msnm. La operación de la planta concentradora es continua durante los 365 días del año las 24 horas";
    pages[11] = "La prestación tendrá una duración de 60 meses. ALTERNATIVA A: turnos de 12 horas para mantención preventiva y 24 horas para programada. ALTERNATIVA B: régimen 5x2 con cinco mecánicos y un soldador. DIA CERO y jornada de 12 horas con todo el personal involucrado";
    pages[17] = "9. ASPECTOS EN PREVENCIÓN DE RIESGOS Y MEDIO AMBIENTE Golpeado por Atrapado por Caída distinto nivel Peligro de incendio";
    pages[19] = "14. MEDICION Cumplimiento del plan de mantenimiento Ordenes de trabajo Rechazadas (OT Rechazadas/OT ejecutadas) × 100 Mensual % ≥ 95% Satisfacción del Mandante Escala 1 a 5 ≥ 4,5%";
    pages[20] = "Trabajos con Reprocesos (Trabajos con reproceso/trabajos ejecutados) X 100 Mensual % 100% 15. ESTRUCTURA PROPUESTA TÉCNICA OBJETIVOS ALCANCE METODOLOGÍA DE TRABAJO CALIDAD DETALLE DE HH POR ACTIVIDAD CARTA GANTT ORGANIGRAMA";

    const result = extractTenderFactsLocally(pages);
    expect(result.facts).toEqual(expect.arrayContaining([
      expect.objectContaining({ entityType: "proyecto", fieldName: "codigo", valueJson: "CDA-015-2026", sourcePage: 1 }),
      expect.objectContaining({ entityType: "contrato", fieldName: "duracion_meses", valueJson: 60, sourcePage: 12 }),
      expect.objectContaining({ entityType: "alternativa_contractual", fieldName: "alternativa_a", sourcePage: 12 }),
      expect.objectContaining({ entityType: "alternativa_contractual", fieldName: "alternativa_b", sourcePage: 12 }),
    ]));
    expect(result.issues.filter(issue => issue.category === "dato_no_informado")).toHaveLength(5);
    expect(result.issues).toEqual(expect.arrayContaining([expect.objectContaining({ category: "bloqueo_valorizacion", severity: "critica" })]));
    expect(JSON.stringify(result.facts)).not.toMatch(/precioUnitario|jornal|tarifa/);
  });

  it("does not classify an unrelated document as a tender", () => {
    expect(extractTenderFactsLocally(["Acta de reunión sin información de licitación"])).toEqual({ facts: [], issues: [] });
  });

  it("extracts generic tender identity, obligations and currency outside the CDA format", () => {
    const result = extractTenderFactsLocally([
      "TÉRMINOS DE REFERENCIA\nCódigo: RFP-MIN-2026-44\nNombre del servicio: Mantención integral de planta\nMandante: Compañía Minera Norte\nDuración: 24 meses\nMoneda: USD\nEl contratista deberá entregar un plan HSEQ aprobado antes de movilizar.",
    ]);
    expect(result.facts).toEqual(expect.arrayContaining([
      expect.objectContaining({ entityType: "proyecto", fieldName: "codigo", valueJson: "RFP-MIN-2026-44" }),
      expect.objectContaining({ entityType: "proyecto", fieldName: "nombre", valueJson: "Mantención integral de planta" }),
      expect.objectContaining({ entityType: "valor_economico", fieldName: "moneda", valueJson: "USD" }),
      expect.objectContaining({ entityType: "requisito_general" }),
    ]));
    expect(result.issues).not.toEqual(expect.arrayContaining([expect.objectContaining({ description: expect.stringContaining("moneda: no informado") })]));
    expect(result.issues).toEqual(expect.arrayContaining([expect.objectContaining({ category: "bloqueo_valorizacion" })]));
  });
});
