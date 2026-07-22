import { expect, test } from '@playwright/test';

test('autentica, crea un proyecto real y abre el control de licitación', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Correo administrador').fill('e2e@mintral.local');
  await page.getByLabel('Contraseña').fill('MintralE2E!2026');
  await page.getByRole('button', { name: 'Ingresar a Mintral' }).click();
  await expect(page).toHaveURL('/');
  await page.getByRole('link', { name: 'Proyectos' }).click();
  await page.getByRole('button', { name: 'Nuevo Proyecto' }).click();
  await page.getByPlaceholder('Nombre del proyecto').fill(`Proyecto E2E ${Date.now()}`);
  await page.getByPlaceholder('Cliente').fill('Mandante verificado');
  await page.getByRole('button', { name: 'Crear proyecto' }).click();
  await expect(page.getByText('Mandante verificado')).toBeVisible();
  await page.getByRole('link', { name: 'Licitacion' }).click();
  await expect(page.getByRole('heading', { name: 'Control de licitación' })).toBeVisible();
  await expect(page.getByText('Puerta G1')).toBeVisible();
  await expect(page.getByText('Puerta G2')).toBeVisible();
  await expect(page.getByText('Puerta G3')).toBeVisible();
});
