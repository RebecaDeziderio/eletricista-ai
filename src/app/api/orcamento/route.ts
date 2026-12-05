import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { BathroomInput } from "@/types/budget";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const CANDIDATE_MODELS = [
  "gemini-2.5-flash",
  "gemini-2.5-flash-lite",
  "gemini-2.0-flash",
  "gemini-2.0-flash-lite",
];

export async function POST(request: Request) {
  try {
    const body: BathroomInput = await request.json();

    const prompt = `
Você é um engenheiro e eletricista especialista em instalações elétricas residenciais no Brasil (NBR 5410).
Analise os dados de troca de fiação de um BANHEIRO e gere um retorno técnico e comercial preciso para ajudar o eletricista a montar seu orçamento.

Dados recebidos:
${JSON.stringify(body, null, 2)}

Regras obrigatórias:
1. Calcule a metragem aproximada dos cabos considerando ida/volta, distância até o QDC e margem de segurança de 15% para pontas e curvas.
2. Dimensione bitolas compatíveis com a tensão e a potência do chuveiro (ex.: circuito exclusivo para chuveiro elétrico) e lembre da importância de aterramento e dispositivo DR por ser área molhada.
3. Considere o estado dos conduítes para definir a complexidade e o tempo estimado.
4. Responda EXCLUSIVAMENTE em JSON válido, sem markdown, seguindo exatamente esta estrutura:
{
"levantamentoMateriais": {
"cabos": ["item com bitola, cor sugerida e metragem"],
"protecaoEComando": ["disjuntores, DR, interruptores e tomadas"],
"consumiveis": ["fita isolante, conectores, guia/lubrificante se necessário"],
"alertasTecnicos": ["pontos críticos de norma e segurança"]
},
"tempoEComplexidade": {
"nivel": "Baixa | Média | Alta",
"tempoEstimado": "faixa de horas ou diárias",
"fatoresCriticos": ["motivos que impactam o tempo"]
},
"propostaOrcamento": {
"resumoEscopo": "texto claro para apresentar ao cliente",
"condicoesExecucao": ["etapas incluídas no serviço"],
"ressalvasCliente": ["imprevistos não cobertos, como quebra de alvenaria por conduíte entupido"]
}
}
`;

    let lastError: unknown = null;

    for (const model of CANDIDATE_MODELS) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: prompt,
          config: {
            responseMimeType: "application/json",
          },
        });

        if (response.text) {
          const parsedData = JSON.parse(response.text);
          return NextResponse.json({ ...parsedData, modeloUtilizado: model });
        }
      } catch (err) {
        lastError = err;
      }
    }

    console.error("Todos os modelos falharam:", lastError);
    return NextResponse.json(
      { error: "Nenhum modelo disponível respondeu para esta chave." },
      { status: 500 }
    );
  } catch (error) {
    console.error("Erro ao gerar orçamento:", error);
    return NextResponse.json(
      { error: "Não foi possível gerar o orçamento. Verifique a chave da API." },
      { status: 500 }
    );
  }
}