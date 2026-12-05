import { NextResponse } from "next/server";
import { BathroomInput } from "@/types/budget";

function calcularMetragem(distanciaQdc: number, pontos: number) {
  const base = Math.max(distanciaQdc || 8, 4) * 2 + pontos * 4;
  return Math.ceil(base * 1.15);
}

function dimensionarBitolaChuveiro(potenciaWatts: number, tensao: number) {
  const corrente = potenciaWatts / (tensao || 220);
  if (corrente > 36) return { bitola: "10 mm²", disjuntor: "50A bipolar" };
  if (corrente > 28) return { bitola: "6 mm²", disjuntor: "40A bipolar" };
  return { bitola: "4 mm²", disjuntor: "32A bipolar" };
}

export async function POST(request: Request) {
  try {
    const raw = (await request.json()) as Record<string, unknown>;
    const body = raw as BathroomInput;

    const tensao = Number(raw.tensao ?? raw.voltagem ?? 220) || 220;
    const potencia = Number(raw.potenciaChuveiro ?? raw.potencia ?? 6800) || 6800;
    const distancia = Number(raw.distanciaQdc ?? raw.distancia ?? 10) || 10;
    const tomadas = Number(raw.tomadas ?? raw.tug ?? 1) || 1;
    const luzes = Number(raw.pontosLuz ?? raw.iluminacao ?? 1) || 1;
    const extrasCount = Array.isArray(raw.equipamentosExtras)
      ? raw.equipamentosExtras.length
      : 0;
    const estadoConduites = String(
      raw.estadoConduites ?? raw.conduites ?? "Livres e passáveis"
    );

    const chuveiro = dimensionarBitolaChuveiro(potencia, tensao);
    const metragemChuveiro = calcularMetragem(distancia, 1);
    const metragemCircuitos = calcularMetragem(distancia, tomadas + luzes + extrasCount);

    const obstruido = estadoConduites.toLowerCase().includes("obstru");
    const nivel = obstruido ? "Alta" : extrasCount > 1 ? "Média" : "Baixa";
    const tempoEstimado = obstruido
      ? "1 a 2 diárias (8h a 16h)"
      : nivel === "Média"
        ? "6h a 10h (1 diária)"
        : "4h a 6h";

    const resultado = {
      levantamentoMateriais: {
        cabos: [
          `Cabo flexível ${chuveiro.bitola} (fase e neutro) - ~${metragemChuveiro} m cada (inclui 15% de margem)`,
          `Cabo flexível ${chuveiro.bitola} verde/amarelo (terra) - ~${metragemChuveiro} m (inclui 15% de margem)`,
          `Cabo flexível 2,5 mm² (tomadas TUG e pontos de luz/retorno) - ~${metragemCircuitos} m (inclui 15% de margem)`,
        ],
        protecaoEComando: [
          `Disjuntor termomagnético ${chuveiro.disjuntor} para circuito exclusivo do chuveiro (${potencia}W / ${tensao}V)`,
          "Interruptor DR (30 mA) obrigatório para proteção contra choques em área molhada",
          "Disjuntor monopolar de 16A ou 20A para tomadas e iluminação do banheiro",
          `${tomadas} tomada(s) 2P+T e conjunto de interruptor compatível com os pontos previstos`,
        ],
        consumiveis: [
          "Fita isolante antichama de boa qualidade e conectores de torção/wago",
          "Sonda passa-fio e gel lubrificante para passagem de cabos nos conduítes",
          "Abraçadeiras, anilhas de identificação e buchas/parafusos de fixação",
        ],
        alertasTecnicos: [
          "Circuito exclusivo do QDC até o chuveiro conforme NBR 5410, sem emendas no percurso.",
          "Aterramento contínuo e proteção DR são essenciais em área molhada e chuveiro elétrico.",
          obstruido
            ? "Conduítes obstruídos ou danificados exigem avaliação local antes de fechar valores de quebra de alvenaria."
            : "Confirmar se o barramento e espaço livre no QDC suportam os novos disjuntores e DR.",
        ],
      },
      tempoEComplexidade: {
        nivel,
        tempoEstimado,
        fatoresCriticos: [
          `Estado dos conduítes: ${estadoConduites}`,
          `Distância estimada até o QDC: ${distancia} m`,
          `Quantidade de pontos e extras: ${tomadas} tomada(s), ${luzes} ponto(s) de luz e ${extrasCount} equipamento(s) extra(s)`,
        ],
      },
      propostaOrcamento: {
        resumoEscopo: `Substituição completa da fiação do banheiro (${tensao}V, chuveiro de ${potencia}W), com dimensionamento conforme NBR 5410, margem de 15% nos cabos e previsão de proteção DR e aterramento.`,
        condicoesExecucao: [
          "Desligamento seguro e conferência de tensão antes do início dos serviços.",
          "Passagem da nova fiação, ligação no QDC e testes de continuidade, polaridade e funcionamento.",
          "Limpeza básica da área de trabalho ao final da instalação.",
        ],
        ressalvasCliente: [
          "Não inclui quebra de piso/azulejo ou reconstrução de alvenaria caso haja conduíte totalmente esmagado/sem passagem.",
          "Não inclui troca de quadro de distribuição antigo ou reforma estrutural fora do escopo combinado.",
          "Materiais extras solicitados no decorrer da obra serão combinados à parte.",
        ],
      },
      dadosRecebidos: body,
    };

    return NextResponse.json(resultado);
  } catch (error) {
    console.error("Erro ao gerar orçamento:", error);
    return NextResponse.json(
      { error: "Não foi possível processar os dados do orçamento." },
      { status: 500 }
    );
  }
}