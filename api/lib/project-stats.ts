type ProjectCost = { montoTotal: string | null; costoReal: string | null };

export function calculateCostTracking(projects: ProjectCost[]) {
  const comparable = projects.filter((project) => project.costoReal !== null);
  const totalCostoReal = comparable.reduce((sum, project) => sum + Number(project.costoReal ?? 0), 0);
  const totalEstimadoComparable = comparable.reduce((sum, project) => sum + Number(project.montoTotal ?? 0), 0);
  const desviacionCosto = totalCostoReal - totalEstimadoComparable;
  return {
    totalCostoReal,
    totalEstimadoComparable,
    proyectosConCostoReal: comparable.length,
    desviacionCosto,
    desviacionPorcentaje: totalEstimadoComparable > 0
      ? Math.round((desviacionCosto / totalEstimadoComparable) * 1000) / 10
      : null,
  };
}
