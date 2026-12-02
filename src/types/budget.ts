export interface BathroomInput {
  local: "banheiro";
  tensaoRede: "127V" | "220V";
  distanciaQdcMetros: number;
  chuveiro: {
    possui: boolean;
    potenciaWatts: number;
    circuitoExclusivo: boolean;
  };
  pontos: {
    tomadasTug: number;
    pontosLuz: number;
    tipoInterruptor: "simples" | "paralelo" | "duplo";
  };
  equipamentosExtras: string[];
  conduites: "livres" | "dificuldade_passagem" | "obstruidos";
}

export interface BudgetResult {
  levantamentoMateriais: {
    cabos: string[];
    protecaoEComando: string[];
    consumiveis: string[];
    alertasTecnicos: string[];
  };
  tempoEComplexidade: {
    nivel: "Baixa" | "Média" | "Alta";
    tempoEstimado: string;
    fatoresCriticos: string[];
  };
  propostaOrcamento: {
    resumoEscopo: string;
    condicoesExecucao: string[];
    ressalvasCliente: string[];
  };
}