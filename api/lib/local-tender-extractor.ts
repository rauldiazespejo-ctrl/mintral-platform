export type FactDraft = {
  entityType: string;
  fieldName: string;
  valueJson: unknown;
  sourcePage: number;
  sourceSection?: string;
  evidenceExcerpt: string;
  confidence: string;
};

export type IssueDraft = {
  sourcePage?: number;
  category: string;
  severity: "informativa" | "advertencia" | "critica";
  description: string;
  originalValue?: string;
};

export type LocalTenderExtraction = {
  facts: FactDraft[];
  issues: IssueDraft[];
};

function excerpt(text: string, matchIndex: number, length = 500) {
  const start = Math.max(0, matchIndex - 100);
  return text.slice(start, Math.min(text.length, matchIndex + length)).replace(/\s+/g, " ").trim();
}

function findFact(
  pages: string[],
  pattern: RegExp,
  entityType: string,
  fieldName: string,
  value: (match: RegExpMatchArray) => unknown,
  sourceSection?: string,
  confidence = "0.9900",
): FactDraft | null {
  for (let index = 0; index < pages.length; index += 1) {
    const match = pages[index].match(pattern);
    if (match?.index !== undefined) {
      return {
        entityType,
        fieldName,
        valueJson: value(match),
        sourcePage: index + 1,
        sourceSection,
        evidenceExcerpt: excerpt(pages[index], match.index),
        confidence,
      };
    }
  }
  return null;
}

function matchingExcerpt(page: string, pattern: RegExp) {
  const match = page.match(pattern);
  return match?.index === undefined ? null : excerpt(page, match.index);
}

export function extractTenderFactsLocally(pages: string[]): LocalTenderExtraction {
  const facts: FactDraft[] = [];
  const issues: IssueDraft[] = [];
  const fullText = pages.join("\n");
  if (!/bases t[eé]cnicas|t[eé]rminos de referencia|especificaciones t[eé]cnicas|solicitud de propuesta|\bRFP\b|CDA-\d{3}-\d{4}/i.test(fullText)) return { facts, issues };
  const add = (fact: FactDraft | null) => { if (fact) facts.push(fact); };

  // Generic, source-preserving rules apply to any supported tender format.
  // Client-specific rules below only add higher-confidence facts when present.
  add(findFact(pages, /(?:c[oó]digo|proceso|licitaci[oó]n|RFP)\s*(?:n[°ºo.]|:|-)?\s*([A-Z0-9][A-Z0-9._/-]{3,})/i, "proyecto", "codigo", match => match[1].toUpperCase(), "Identificación", "0.8500"));
  add(findFact(pages, /(?:nombre del (?:proyecto|servicio)|objeto|servicio)\s*:\s*([^\n]{5,250})/i, "proyecto", "nombre", match => match[1].trim(), "Identificación", "0.8200"));
  add(findFact(pages, /(?:mandante|cliente|entidad contratante)\s*:\s*([^\n]{3,200})/i, "proyecto", "mandante", match => match[1].trim(), "Identificación", "0.8200"));
  add(findFact(pages, /(?:duraci[oó]n|plazo contractual)\s*(?:estimad[oa])?\s*(?::|de)?\s*(\d{1,4})\s*(d[ií]as|meses|a[nñ]os)/i, "contrato", "duracion", match => ({ cantidad: Number(match[1]), unidad: match[2].toLowerCase() }), "Plazo", "0.8500"));
  add(findFact(pages, /(?:fecha (?:l[ií]mite|de cierre|de presentaci[oó]n))\s*:\s*([^\n]{5,100})/i, "proyecto", "fecha_presentacion_original", match => match[1].trim(), "Calendario", "0.8000"));
  add(findFact(pages, /(?:moneda|currency)\s*:\s*(CLP|USD|EUR|UF)\b/i, "valor_economico", "moneda", match => match[1].toUpperCase(), "Condiciones económicas", "0.9500"));
  add(findFact(pages, /(?:monto contractual|presupuesto referencial|valor estimado)\s*:\s*(CLP|USD|EUR|UF)?\s*([\d.,]+)/i, "valor_economico", "monto_original", match => ({ moneda: match[1]?.toUpperCase() ?? null, valorOriginal: match[2] }), "Condiciones económicas", "0.8500"));

  let genericRequirementIndex = 0;
  for (let pageIndex = 0; pageIndex < pages.length && genericRequirementIndex < 100; pageIndex += 1) {
    const candidates = pages[pageIndex].split(/(?<=[.;])\s+|\n+/).map(value => value.replace(/\s+/g, " ").trim())
      .filter(value => value.length >= 25 && value.length <= 700 && /\b(deber[aá]n?|obligatorio|se exige|debe contar|ser[aá] requisito)/i.test(value));
    for (const candidate of candidates.slice(0, 20)) {
      genericRequirementIndex += 1;
      facts.push({ entityType: "requisito_general", fieldName: `requisito_${genericRequirementIndex}`, valueJson: candidate, sourcePage: pageIndex + 1, sourceSection: "Obligaciones detectadas", evidenceExcerpt: candidate, confidence: "0.7500" });
    }
  }

  add(findFact(pages, /CDA-\d{3}-\d{4}/i, "proyecto", "codigo", match => match[0].toUpperCase(), "Portada"));
  add(findFact(
    pages,
    /Servicio de mantenci[oó]n mec[aá]nica de equipos de\s+prechancado[\s\S]{0,220}?equipos asociados/i,
    "proyecto",
    "nombre",
    match => match[0].replace(/\s+/g, " ").trim(),
    "Portada",
  ));
  add(findFact(pages, /Teck Carmen de Andacollo|Teck CDA/i, "proyecto", "mandante", () => "Teck Carmen de Andacollo (Teck CDA)", "Introducción"));
  add(findFact(
    pages,
    /faena se ubica en Andacollo[\s\S]{0,180}?1\.010\s*msnm/i,
    "proyecto",
    "ubicacion",
    match => match[0].replace(/\s+/g, " ").trim(),
    "1. Introducción",
  ));
  add(findFact(pages, /duraci[oó]n de\s+(60)\s+meses/i, "contrato", "duracion_meses", match => Number(match[1]), "3.1 Duración del contrato"));
  add(findFact(pages, /operaci[oó]n de la planta concentradora es continua durante los 365 d[ií]as del a[nñ]o las 24 horas/i, "operacion", "continuidad", () => ({ diasAnuales: 365, horasDiarias: 24 }), "1. Introducción"));

  const alternativeAPattern = /ALTERNATIVA A:[\s\S]{0,850}?(?=ALTERNATIVA B:)/i;
  const alternativeBPattern = /ALTERNATIVA B:[\s\S]{0,650}?(?=DIA CERO|3\.4|$)/i;
  add(findFact(pages, alternativeAPattern, "alternativa_contractual", "alternativa_a", match => ({ nombre: "Alternativa A", descripcion: match[0].replace(/\s+/g, " ").trim(), seleccionada: false }), "3.3 Días y horarios"));
  add(findFact(pages, alternativeBPattern, "alternativa_contractual", "alternativa_b", match => ({ nombre: "Alternativa B", descripcion: match[0].replace(/\s+/g, " ").trim(), seleccionada: false }), "3.3 Días y horarios"));
  add(findFact(pages, /DIA CERO[\s\S]{0,650}?personal involucrado/i, "alternativa_contractual", "dia_cero", match => match[0].replace(/\s+/g, " ").trim(), "3.3 Días y horarios"));

  const roleNames = ["Administrador de contrato", "APR", "Mecánico M1", "Mecánico M2", "Ayudante Mecánico", "Mecánico soldador", "Chofer", "Planificador de Mantenimiento", "Bodeguero / Logístico"];
  const rolesStartPage = pages.findIndex((page, index) => index > 5 && /3\.5\s+DEFINICION DE CARGOS/i.test(page));
  if (rolesStartPage >= 0) {
    for (const name of roleNames) {
      for (let pageIndex = rolesStartPage; pageIndex < Math.min(pages.length, rolesStartPage + 5); pageIndex += 1) {
        const start = pages[pageIndex].toLowerCase().indexOf(name.toLowerCase());
        if (start >= 0) {
          facts.push({ entityType: "cargo", fieldName: "requisito", valueJson: { cargo: name }, sourcePage: pageIndex + 1, sourceSection: "3.5 Definición de cargos", evidenceExcerpt: excerpt(pages[pageIndex], start, 360), confidence: "0.9000" });
          break;
        }
      }
    }
  }

  const equipmentDefinitions = [
    { pattern: /Camioneta\s+2\s+Camioneta 4x4/i, name: "Camioneta 4x4", quantity: 2 },
    { pattern: /Camión de carga\s+liviana[\s\S]{0,80}?\s1\s+Camión/i, name: "Camión de carga liviana equivalente a 3/4", quantity: 1 },
    { pattern: /Camión de carga\s+liviana acondicionado[\s\S]{0,80}?\s1\s+Camión/i, name: "Camión de carga liviana acondicionado como pañol móvil", quantity: 1 },
  ];
  for (const equipment of equipmentDefinitions) {
    add(findFact(pages, equipment.pattern, "equipo_aportado", "cantidad", () => ({ equipo: equipment.name, cantidad: equipment.quantity }), "7.2 Aportes contratista", "0.9800"));
  }

  const riskNames = ["Golpeado por", "Atrapado por", "Caída distinto nivel", "Caída mismo nivel", "Shock eléctrico", "Exposición a ruido", "Electrocución", "Exposición a proyecciones", "Exposición a fuentes radioactivas", "Peligro de explosión", "Peligro de incendio"];
  const riskPage = pages.findIndex((page, index) => index > 5 && /ASPECTOS EN PREVENCI[ÓO]N DE RIESGOS Y MEDIO AMBIENTE/i.test(page));
  if (riskPage >= 0) {
    for (const risk of riskNames) {
      const start = pages[riskPage].toLowerCase().indexOf(risk.toLowerCase());
      if (start >= 0) facts.push({ entityType: "riesgo_hseq", fieldName: "peligro", valueJson: risk, sourcePage: riskPage + 1, sourceSection: "9. Prevención de riesgos y medio ambiente", evidenceExcerpt: excerpt(pages[riskPage], start, 180), confidence: "0.9900" });
    }
  }

  add(findFact(pages, /reporte de trabajo[\s\S]{0,500}?48 horas/i, "entregable", "plazo_reporte", () => ({ maximoHoras: 48 }), "11. Libro de obra y reporte de control"));
  add(findFact(pages, /Estado de Pago Mensual[\s\S]{0,380}?registro fotogr[aá]fico del antes y despu[eé]s/i, "entregable", "informe_tecnico_mensual", match => match[0].replace(/\s+/g, " ").trim(), "10. Informe técnico"));

  const kpiNames = [
    "Cumplimiento del plan de mantenimiento",
    "Cumplimiento Acuerdos de Nivel de Servicio",
    "Ordenes de trabajo Rechazadas",
    "Entrega de Informes en Plazo",
    "Cumplimiento de Permiso de Trabajo",
    "Disponibilidad de Herramientas Críticas",
    "Satisfacción del Mandante",
    "Cumplimiento del Personal Comprometido",
    "Trabajos con Reprocesos",
  ];
  for (const name of kpiNames) {
    for (let pageIndex = 0; pageIndex < pages.length; pageIndex += 1) {
      const start = pages[pageIndex].toLowerCase().indexOf(name.toLowerCase());
      if (start >= 0) {
        facts.push({ entityType: "kpi", fieldName: "definicion_original", valueJson: { nombre: name }, sourcePage: pageIndex + 1, sourceSection: "14. Medición conformidad con el servicio", evidenceExcerpt: excerpt(pages[pageIndex], start, 420), confidence: "0.9000" });
        break;
      }
    }
  }

  const proposalItems = ["OBJETIVOS", "ALCANCE", "METODOLOGÍA DE TRABAJO", "CALIDAD", "PRODUCTIVIDAD", "DETALLE DE HH POR ACTIVIDAD", "SUBCONTRATOS", "CARTA GANTT", "ORGANIGRAMA", "CURRICULUM PERSONAL CLAVE PROPUESTO", "PLAZO DE IMPLEMENTACIÓN", "DESMOVILIZACIÓN DEL SERVICIO"];
  for (const name of proposalItems) {
    for (let pageIndex = 0; pageIndex < pages.length; pageIndex += 1) {
      const start = pages[pageIndex].toUpperCase().indexOf(name);
      if (start >= 0 && pageIndex >= 20) {
        facts.push({ entityType: "requisito_propuesta", fieldName: "item", valueJson: name, sourcePage: pageIndex + 1, sourceSection: "15. Estructura propuesta técnica", evidenceExcerpt: excerpt(pages[pageIndex], start, 300), confidence: "0.9700" });
        break;
      }
    }
  }

  const maintenancePattern = /(?:Mantencion|Mantención)\s+(?:preventiva|Preventiva|programada|Programada)[^\n]*/g;
  for (let pageIndex = 3; pageIndex < Math.min(pages.length, 11); pageIndex += 1) {
    const matches = pages[pageIndex].matchAll(maintenancePattern);
    for (const match of matches) {
      facts.push({ entityType: "actividad_mantenimiento", fieldName: "encabezado", valueJson: match[0].replace(/\s+/g, " ").trim(), sourcePage: pageIndex + 1, sourceSection: "2.3 Alcance del servicio", evidenceExcerpt: excerpt(pages[pageIndex], match.index ?? 0, 380), confidence: "0.8500" });
    }
  }

  const missingEconomicFields = [
    ...(!facts.some(fact => fact.entityType === "valor_economico" && fact.fieldName === "monto_original") ? ["monto contractual"] : []),
    "precios unitarios",
    ...(!facts.some(fact => fact.entityType === "valor_economico" && fact.fieldName === "moneda") ? ["moneda"] : []),
    "HH cuantificadas",
    ...(!facts.some(fact => fact.fieldName === "fecha_presentacion_original") ? ["fecha exacta de inicio"] : []),
  ];
  for (const field of missingEconomicFields) {
    issues.push({ category: "dato_no_informado", severity: "informativa", description: `${field}: no informado en la fuente; debe permanecer nulo hasta contar con evidencia autorizada.` });
  }

  const issueRules = [
    { pattern: /Ordenes de trabajo Rechazadas[\s\S]{0,180}?≥?\s*95%/i, page: 20, description: "La meta de órdenes de trabajo rechazadas parece incompatible con la fórmula; conservar valor original y consultar al mandante." },
    { pattern: /Trabajos con Reprocesos[\s\S]{0,150}?100%/i, page: 21, description: "La meta de trabajos con reprocesos figura como 100%; requiere confirmación del mandante." },
    { pattern: /Satisfacci[oó]n del Mandante[\s\S]{0,130}?4,5%/i, page: 20, description: "La satisfacción se define en escala 1 a 5 pero la meta aparece como porcentaje." },
    { pattern: /mantenci[oó]n de áreas verdes/i, page: 15, description: "Se menciona mantención de áreas verdes dentro de un servicio mecánico; validar aplicabilidad." },
  ];
  for (const rule of issueRules) {
    const pageText = pages[rule.page - 1] ?? "";
    const originalValue = matchingExcerpt(pageText, rule.pattern);
    if (originalValue) issues.push({ sourcePage: rule.page, category: "consistencia_fuente", severity: "advertencia", description: rule.description, originalValue });
  }

  if (!facts.some(fact => fact.entityType === "valor_economico" && fact.fieldName !== "moneda")) {
    issues.push({ category: "bloqueo_valorizacion", severity: "critica", description: "La fuente no contiene precios, tarifas o moneda verificables. Presupuesto, APU y predicción deben permanecer bloqueados." });
  }

  return { facts, issues };
}
