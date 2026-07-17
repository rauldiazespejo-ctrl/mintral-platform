import { getDb } from "../api/queries/connection";
import { projects, wbsNodes, budgetItems, apuResources, priceAlerts, activities } from "./schema";

export async function seed() {
  const db = getDb();

  // Insert sample projects
  const [p1, p2, p3, p4] = await db.insert(projects).values([
    {
      name: "Proyecto Rajo Norte — Fase II",
      client: "Codelco División El Teniente",
      description: "Ampliación de rajo abierto para extracción de cobre. Incluye movimiento de tierras, obras civiles, instalación de chancado primario.",
      type: "superficie",
      status: "enviado",
      region: "Región del Libertador Bernardo O'Higgins",
      comuna: "Rancagua",
      altitud: "1.800 msnm",
      distanciaSantiago: "120 km",
      turno: "7x7",
      montoTotal: "4.250.000.000",
      fechaLimite: new Date("2025-08-15"),
      fechaInicio: new Date("2025-09-01"),
      createdBy: "admin",
    },
    {
      name: "Mina Subterránea Nueva Victoria",
      client: "Minera Los Pelambres",
      description: "Desarrollo de galerías, chimeneas de ventilación, y estación de bombeo. Faena ubicada a 3.200 msnm.",
      type: "subterranea",
      status: "borrador",
      region: "Región de Coquimbo",
      comuna: "Salamanca",
      altitud: "3.200 msnm",
      distanciaSantiago: "350 km",
      turno: "7x7",
      montoTotal: "8.700.000.000",
      fechaLimite: new Date("2025-09-30"),
      fechaInicio: new Date("2025-11-01"),
      createdBy: "admin",
    },
    {
      name: "Planta Concentradora Los Colorados",
      client: "CAP Minería",
      description: "Ampliación de capacidad de planta concentradora de hierro. Trabajos de estructura, piping, electricidad e instrumentación.",
      type: "industrial",
      status: "ganado",
      region: "Región de Atacama",
      comuna: "Copiapó",
      altitud: "1.200 msnm",
      distanciaSantiago: "800 km",
      turno: "5x2",
      montoTotal: "12.450.000.000",
      fechaLimite: new Date("2025-06-20"),
      fechaInicio: new Date("2025-07-01"),
      createdBy: "admin",
    },
    {
      name: "Infraestructura Camino Acceso Mina",
      client: "BHP Escondida",
      description: "Construcción de 45 km de camino de acceso pavimentado, 2 puentes vehiculares, y señalización vial.",
      type: "obra_civil",
      status: "en_revision",
      region: "Región de Antofagasta",
      comuna: "Antofagasta",
      altitud: "3.050 msnm",
      distanciaSantiago: "1.360 km",
      turno: "7x7",
      montoTotal: "2.180.000.000",
      fechaLimite: new Date("2025-07-10"),
      fechaInicio: new Date("2025-08-15"),
      createdBy: "admin",
    },
  ]).returning({ id: projects.id });

  // Insert WBS nodes for project 1
  const [w1] = await db.insert(wbsNodes).values([
    { projectId: p1.id, code: "1000", name: "Obras Preliminares", type: "capitulo", order: 1 },
    { projectId: p1.id, code: "2000", name: "Movimiento de Tierras", type: "capitulo", order: 2 },
    { projectId: p1.id, code: "3000", name: "Obras Civiles", type: "capitulo", order: 3 },
    { projectId: p1.id, code: "4000", name: "Estructuras Metálicas", type: "capitulo", order: 4 },
    { projectId: p1.id, code: "5000", name: "Equipos y Maquinaria", type: "capitulo", order: 5 },
    { projectId: p1.id, code: "6000", name: "Instalaciones Provisorias", type: "capitulo", order: 6 },
    { projectId: p1.id, code: "7000", name: "Servicios Indirectos", type: "capitulo", order: 7 },
  ]).returning({ id: wbsNodes.id });

  // Insert sub-items
  await db.insert(wbsNodes).values([
    { projectId: p1.id, code: "1000.01", name: "Cerco perimetral", type: "subcapitulo", parentId: w1.id, order: 1 },
    { projectId: p1.id, code: "1000.02", name: "Limpieza de terreno", type: "subcapitulo", parentId: w1.id, order: 2 },
    { projectId: p1.id, code: "2000.01", name: "Excavación en roca", type: "subcapitulo", parentId: w1.id, order: 3 },
  ]);

  // Insert price alerts
  await db.insert(priceAlerts).values([
    { resourceName: "Cemento Portland (saco 42.5 kg)", severity: "alta", currentPrice: "9.850", previousPrice: "8.200", variation: "+20,1%", message: "Aumento significativo por alza de petróleo y transporte", projectId: p1.id },
    { resourceName: "Acero estructural A36 (perfil H)", severity: "alta", currentPrice: "1.245.000", previousPrice: "1.100.000", variation: "+13,2%", message: "Impacto arancelario en importaciones de acero", projectId: p2.id },
    { resourceName: "Combustible diesel (litro)", severity: "media", currentPrice: "1.142", previousPrice: "1.085", variation: "+5,3%", message: "Ajuste mensual IPC combustibles", projectId: p3.id },
    { resourceName: "Ácido sulfúrico (ton)", severity: "alta", currentPrice: "385.000", previousPrice: "290.000", variation: "+32,8%", message: "Restricciones de oferta global", projectId: p4.id },
    { resourceName: "Dinamita EXAN (kg)", severity: "baja", currentPrice: "3.450", previousPrice: "3.380", variation: "+2,1%", message: "Variación dentro de rango normal", projectId: p1.id },
    { resourceName: "Concreto H30 (m³)", severity: "media", currentPrice: "82.500", previousPrice: "75.000", variation: "+10,0%", message: "Alza de insumos cemento y agregados", projectId: p2.id },
    { resourceName: "Jornal oficial minero", severity: "baja", currentPrice: "85.000", previousPrice: "82.000", variation: "+3,7%", message: "Ajuste por inflación anual", projectId: p3.id },
  ]);

  // Insert activities
  await db.insert(activities).values([
    { userName: "Carlos Méndez", action: "creó", description: "Presupuesto inicial para Proyecto Rajo Norte — Fase II", projectId: p1.id },
    { userName: "Ana Rojas", action: "actualizó", description: "Precios unitarios de movimiento de tierras (+12% combustible)", projectId: p1.id },
    { userName: "Carlos Méndez", action: "envió", description: "Licitación a Codelco División El Teniente", projectId: p1.id },
    { userName: "Pedro Vega", action: "creó", description: "Nuevo proyecto: Mina Subterránea Nueva Victoria", projectId: p2.id },
    { userName: "Ana Rojas", action: "ganó", description: "Licitación Planta Concentradora Los Colorados — $12.45B CLP", projectId: p3.id },
    { userName: "Pedro Vega", action: "analizó", description: "Pliego de licitación con IA — 3 riesgos detectados", projectId: p4.id },
    { userName: "Carlos Méndez", action: "generó", description: "APU para 'Excavación zanja roca 3.200 msnm' con IA", projectId: p2.id },
  ]);

  console.log("✅ Seed data inserted successfully");
  console.log(`   ${4} projects`);
  console.log(`   ${7} WBS nodes`);
  console.log(`   ${7} price alerts`);
  console.log(`   ${7} activities`);
}

seed().catch(console.error);
