// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router';
import MobileNav from '../components/MobileNav';
import Navbar from '../components/Navbar';

vi.mock('../hooks/useAuth', () => ({
  useAuth: () => ({ user: { name: 'Raúl Díaz', email: 'raul@example.test' } }),
}));

afterEach(cleanup);

function LocationProbe() {
  return <output data-testid="location">{useLocation().pathname}</output>;
}

describe('responsive navigation', () => {
  it('navigates from the primary mobile actions', () => {
    render(<MemoryRouter initialEntries={['/']}><MobileNav /><LocationProbe /></MemoryRouter>);
    fireEvent.click(screen.getByText('Proyectos'));
    expect(screen.getByTestId('location').textContent).toBe('/proyectos');
    fireEvent.click(screen.getByText('Presupuesto'));
    expect(screen.getByTestId('location').textContent).toBe('/presupuesto');
  });

  it('opens the mobile menu and navigates to secondary modules', async () => {
    render(<MemoryRouter initialEntries={['/']}><MobileNav /><LocationProbe /></MemoryRouter>);
    fireEvent.click(screen.getByText('Menú'));
    expect(screen.getByText('Cargar bases')).toBeTruthy();
    fireEvent.click(screen.getByText('Cargar bases'));
    expect(screen.getByTestId('location').textContent).toBe('/cargar-bases');
    fireEvent.click(screen.getByText('Menú'));
    expect(screen.getByText('Cronograma')).toBeTruthy();
    fireEvent.click(screen.getByText('Cronograma'));
    expect(screen.getByTestId('location').textContent).toBe('/cronograma');
    await waitFor(() => expect(screen.queryByText('Herramientas')).toBeNull());
  });

  it('uses the authenticated user initials as a configuration link', () => {
    render(<MemoryRouter initialEntries={['/proyectos']}><Navbar /></MemoryRouter>);
    const profile = screen.getByTitle('Configuración de la cuenta');
    expect(profile.textContent).toContain('RD');
    expect(profile.getAttribute('href')).toBe('/configuracion');
  });
});
