import { mistral } from "@ai-sdk/mistral";
import { generateObject } from "ai";
import { z } from "zod";

// Schema per i dati estratti dallo scontrino
const receiptSchema = z.object({
  merchant: z.string().describe("Nome del negozio o commerciante"),
  amount: z.number().describe("Importo totale dello scontrino"),
  currency: z.string().default("EUR").describe("Valuta (default EUR)"),
  date: z.string().describe("Data dello scontrino in formato YYYY-MM-DD"),
  category: z
    .enum(["cibo", "trasporti", "alloggio", "intrattenimento", "ufficio", "altro"])
    .describe("Categoria della spesa"),
  items: z
    .array(
      z.object({
        name: z.string().describe("Nome dell'articolo"),
        quantity: z.number().describe("Quantità"),
        price: z.number().describe("Prezzo unitario"),
      })
    )
    .describe("Lista degli articoli acquistati"),
});

export type ExtractedReceiptData = z.infer<typeof receiptSchema>;

export async function extractReceiptData(
  imageBase64: string
): Promise<ExtractedReceiptData> {
  const today = new Date().toISOString().split("T")[0];

  const { object } = await generateObject({
    model: mistral("pixtral-large-latest"),
    schema: receiptSchema,
    messages: [
      {
        role: "system",
        content: `Sei un assistente specializzato nell'estrazione di dati da scontrini e ricevute italiane.
Analizza l'immagine dello scontrino ed estrai tutte le informazioni rilevanti.
Se non riesci a leggere un campo, usa valori ragionevoli:
- Per il commerciante: "Sconosciuto"
- Per la data: usa "${today}"
- Per la categoria: "altro"
- Per gli items: array vuoto se non leggibili`,
      },
      {
        role: "user",
        content: [
          {
            type: "text",
            text: "Estrai i dati da questo scontrino:",
          },
          {
            type: "image",
            image: imageBase64,
          },
        ],
      },
    ],
  });

  return object;
}
