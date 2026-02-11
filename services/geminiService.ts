
import { GoogleGenAI, Type } from "@google/genai";
import { ExtractedData } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

export const extractGuideData = async (base64Data: string, mimeType: string): Promise<ExtractedData | null> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [
        {
          parts: [
            {
              inlineData: {
                data: base64Data.split(',')[1] || base64Data,
                mimeType: mimeType,
              },
            },
            {
              text: "Analise esta guia de imposto e extraia as informações necessárias para preenchimento de um sistema contábil. Foque no Nome da Entidade, CNPJ, Data de Vencimento, Valor e Tipo do Imposto (ex: DAS, FGTS, ICMS, ISS). Classifique também em uma das categorias: 'imposto', 'taxa', 'contribuicao' ou 'outros'.",
            },
          ],
        },
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            type: { type: Type.STRING, description: "Tipo do imposto (ex: DAS, GPS, FGTS, ICMS)" },
            dueDate: { type: Type.STRING, description: "Data de vencimento no formato YYYY-MM-DD" },
            value: { type: Type.NUMBER, description: "Valor total da guia" },
            cnpj: { type: Type.STRING, description: "CNPJ do contribuinte encontrado na guia" },
            entityName: { type: Type.STRING, description: "Nome da empresa contribuinte" },
            category: { 
              type: Type.STRING, 
              enum: ['imposto', 'taxa', 'contribuicao', 'outros'],
              description: "Categoria da guia" 
            },
          },
          required: ["type", "dueDate", "value", "cnpj", "entityName", "category"],
        },
      },
    });

    if (response.text) {
      return JSON.parse(response.text.trim()) as ExtractedData;
    }
    return null;
  } catch (error) {
    console.error("Erro ao processar guia com Gemini:", error);
    return null;
  }
};
