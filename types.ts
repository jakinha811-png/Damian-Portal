
export type GuideCategory = 'imposto' | 'taxa' | 'contribuicao' | 'outros';

export interface User {
  id: string;
  name: string;
  role: 'admin' | 'client';
  cnpj?: string;
  email: string;
  password?: string; // For mock login
}

export interface Client extends User {
  role: 'client';
  cnpj: string;
}

export interface TaxGuide {
  id: string;
  clientId: string;
  month: string; // YYYY-MM
  type: string; // e.g., DAS, GPS, FGTS, ICMS
  category: GuideCategory;
  dueDate: string;
  value: number;
  status: 'pending' | 'paid' | 'overdue';
  fileName: string;
  fileData?: string; // base64
  extractedAt: string;
}

export interface ExtractedData {
  type: string;
  dueDate: string;
  value: number;
  cnpj: string;
  entityName: string;
  category: GuideCategory;
}
