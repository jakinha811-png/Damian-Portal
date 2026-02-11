
import { Client, TaxGuide, User } from '../types';

// Simulador de latência de rede para parecer um app real conectado
const delay = (ms: number) => new Promise(res => setTimeout(res, ms));

const STORAGE_KEYS = {
  CLIENTS: 'damian_db_clients',
  GUIDES: 'damian_db_guides',
  USER: 'damian_db_auth'
};

export const databaseService = {
  // Clientes
  async getClients(): Promise<Client[]> {
    await delay(600);
    const data = localStorage.getItem(STORAGE_KEYS.CLIENTS);
    return data ? JSON.parse(data) : [
      { id: '1', name: 'Padaria Silva Ltda', cnpj: '12.345.678/0001-90', email: 'contato@padariasilva.com', role: 'client', password: '123' },
      { id: '2', name: 'Oficina do João ME', cnpj: '98.765.432/0001-21', email: 'joao@oficina.com', role: 'client', password: '123' },
    ];
  },

  async saveClient(client: Client): Promise<void> {
    const clients = await this.getClients();
    const updated = [...clients, client];
    localStorage.setItem(STORAGE_KEYS.CLIENTS, JSON.stringify(updated));
  },

  // Guias
  async getGuides(): Promise<TaxGuide[]> {
    await delay(800);
    const data = localStorage.getItem(STORAGE_KEYS.GUIDES);
    return data ? JSON.parse(data) : [];
  },

  async saveGuide(guide: TaxGuide): Promise<void> {
    const guides = await this.getGuides();
    const updated = [guide, ...guides];
    localStorage.setItem(STORAGE_KEYS.GUIDES, JSON.stringify(updated));
  },

  async updateGuideStatus(id: string, status: TaxGuide['status']): Promise<void> {
    const guides = await this.getGuides();
    const updated = guides.map(g => g.id === id ? { ...g, status } : g);
    localStorage.setItem(STORAGE_KEYS.GUIDES, JSON.stringify(updated));
  }
};
