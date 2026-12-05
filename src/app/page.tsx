"use client";

import React, { useState } from "react";

interface ResultadoOrcamento {
  levantamentoMateriais: {
    cabos: string[];
    protecaoEComando: string[];
    consumiveis: string[];
    alertasTecnicos: string[];
  };
  tempoEComplexidade: {
    nivel: string;
    tempoEstimado: string;
    fatoresCriticos: string[];
  };
  propostaOrcamento: {
    resumoEscopo: string;
    condicoesExecucao: string[];
    ressalvasCliente: string[];
  };
}

function gerarOrcamentoLocal(dados: {
  tensao: number;
  potenciaChuveiro: number;
  distanciaQdc: number;
  tomadas: number;
  pontosLuz: number;
  interruptor: string;
  extras: string[];
  conduites: string;
}): ResultadoOrcamento {
  const corrente = dados.potenciaChuveiro / (dados.tensao || 220);

  let bitolaChuveiro = "4 mm²";
  let disjuntorChuveiro = "32A bipolar";
  if (corrente > 36) {
    bitolaChuveiro = "10 mm²";
    disjuntorChuveiro = "50A bipolar";
  } else if (corrente > 28) {
    bitolaChuveiro = "6 mm²";
    disjuntorChuveiro = "40A bipolar";
  }

  const distanciaBase = Math.max(dados.distanciaQdc || 8, 4);
  const metragemChuveiro = Math.ceil(distanciaBase * 2 * 1.15);
  const pontosSecundarios =
    Math.max(dados.tomadas, 0) +
    Math.max(dados.pontosLuz, 0) +
    dados.extras.length;
  const metragemCircuitos = Math.ceil(
    (distanciaBase * 1.5 + pontosSecundarios * 4) * 1.15
  );

  const obstruido = dados.conduites.toLowerCase().includes("obstru");
  const nivel = obstruido
    ? "Alta"
    : dados.extras.length >= 2
      ? "Média"
      : "Baixa";

  const tempoEstimado = obstruido
    ? "1 a 2 diárias (8h a 16h)"
    : nivel === "Média"
      ? "6h a 10h (1 diária)"
      : "4h a 6h";

  return {
    levantamentoMateriais: {
      cabos: [
        `Cabo flexível ${bitolaChuveiro} (fase e neutro) — ~${metragemChuveiro} m cada (inclui 15% de margem)`,
        `Cabo flexível ${bitolaChuveiro} verde/amarelo (terra) — ~${metragemChuveiro} m (inclui 15% de margem)`,
        `Cabo flexível 2,5 mm² (tomadas TUG, iluminação e retorno) — ~${metragemCircuitos} m (inclui 15% de margem)`,
      ],
      protecaoEComando: [
        `Disjuntor termomagnético ${disjuntorChuveiro} para circuito exclusivo do chuveiro (${dados.potenciaChuveiro}W / ${dados.tensao}V)`,
        "Interruptor DR (30 mA) para proteção em área molhada conforme NBR 5410",
        "Disjuntor monopolar de 16A ou 20A para tomadas e iluminação do banheiro",
        `${dados.tomadas} tomada(s) 2P+T, ${dados.pontosLuz} ponto(s) de luz e interruptor (${dados.interruptor})`,
      ],
      consumiveis: [
        "Fita isolante antichama e conectores de derivação/torção",
        "Sonda passa-fio e gel lubrificante para passagem de cabos",
        "Anilhas de identificação, abraçadeiras e buchas/parafusos",
      ],
      alertasTecnicos: [
        "Manter circuito exclusivo do QDC até o chuveiro sem emendas no percurso (NBR 5410).",
        "Garantir aterramento e proteção DR em área molhada.",
        obstruido
          ? "Atenção: conduítes obstruídos ou danificados podem exigir abertura localizada na parede."
          : "Verificar espaço livre e barramento no QDC antes da instalação.",
      ],
    },
    tempoEComplexidade: {
      nivel,
      tempoEstimado,
      fatoresCriticos: [
        `Estado dos conduítes: ${dados.conduites}`,
        `Distância até o QDC: ${dados.distanciaQdc} m`,
        `Equipamentos extras selecionados: ${
          dados.extras.length > 0 ? dados.extras.join(", ") : "Nenhum"
        }`,
      ],
    },
    propostaOrcamento: {
      resumoEscopo: `Troca de fiação do banheiro (${dados.tensao}V, chuveiro de ${dados.potenciaChuveiro}W), dimensionada segundo a NBR 5410 com margem de 15% de segurança e previsão de proteção DR e aterramento.`,
      condicoesExecucao: [
        "Desligamento seguro da energia e teste de ausência de tensão antes de iniciar.",
        "Lançamento da nova fiação, conexões no QDC/pontos e testes finais de funcionamento.",
        "Organização e limpeza básica do local após a conclusão.",
      ],
      ressalvasCliente: [
        "Quebra de piso/azulejo ou alvenaria por conduíte totalmente bloqueado não está incluída sem avaliação prévia.",
        "Troca de quadro geral ou adequações estruturais fora do escopo são orçadas à parte.",
      ],
    },
  };
}

const OPCOES_EXTRAS = [
  "Exaustor",
  "Ducha higiênica elétrica",
  "Espelho com LED",
  "Aquecedor de toalhas",
];

export default function HomePage() {
  const [tensao, setTensao] = useState<number>(220);
  const [potenciaChuveiro, setPotenciaChuveiro] = useState<number>(6800);
  const [distanciaQdc, setDistanciaQdc] = useState<number>(10);
  const [tomadas, setTomadas] = useState<number>(1);
  const [pontosLuz, setPontosLuz] = useState<number>(1);
  const [interruptor, setInterruptor] = useState<string>("Simples");
  const [extras, setExtras] = useState<string[]>(["Ducha higiênica elétrica"]);
  const [conduites, setConduites] = useState<string>(
    "Obstruídos ou danificados (risco de quebra)"
  );
  const [resultado, setResultado] = useState<ResultadoOrcamento | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  function toggleExtra(item: string) {
    setExtras((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  }

  function handleGerar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);

    try {
      const orcamento = gerarOrcamentoLocal({
        tensao,
        potenciaChuveiro,
        distanciaQdc,
        tomadas,
        pontosLuz,
        interruptor,
        extras,
        conduites,
      });
      setResultado(orcamento);
    } catch {
      setErro("Não foi possível gerar o orçamento. Confira os campos preenchidos.");
    }
  }

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 p-4 md:p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <header className="space-y-1">
          <h1 className="text-2xl md:text-3xl font-bold text-white">
            OrçaElétrica — Levantamento e Orçamento (Banheiro)
          </h1>
          <p className="text-sm text-slate-400">
            Cálculo técnico baseado na NBR 5410 com margem de 15% nos cabos.
          </p>
        </header>

        <form
          onSubmit={handleGerar}
          className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-5"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">
                Tensão (V)
              </label>
              <select
                value={tensao}
                onChange={(e) => setTensao(Number(e.target.value))}
                className="w-full rounded-lg bg-slate-800 border border-slate-700 px-3 py-2 text-white"
              >
                <option value={220}>220V</option>
                <option value={127}>127V</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                Potência do chuveiro (W)
              </label>
              <select
                value={potenciaChuveiro}
                onChange={(e) => setPotenciaChuveiro(Number(e.target.value))}
                className="w-full rounded-lg bg-slate-800 border border-slate-700 px-3 py-2 text-white"
              >
                <option value={5500}>5.500W</option>
                <option value={6800}>6.800W</option>
                <option value={7500}>7.500W</option>
                <option value={7800}>7.800W</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                Distância até o QDC (m)
              </label>
              <input
                type="number"
                min={1}
                max={200}
                value={distanciaQdc}
                onChange={(e) => setDistanciaQdc(Number(e.target.value))}
                className="w-full rounded-lg bg-slate-800 border border-slate-700 px-3 py-2 text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">
                Tomadas (TUG)
              </label>
              <input
                type="number"
                min={0}
                max={20}
                value={tomadas}
                onChange={(e) => setTomadas(Number(e.target.value))}
                className="w-full rounded-lg bg-slate-800 border border-slate-700 px-3 py-2 text-white"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                Pontos de luz
              </label>
              <input
                type="number"
                min={0}
                max={20}
                value={pontosLuz}
                onChange={(e) => setPontosLuz(Number(e.target.value))}
                className="w-full rounded-lg bg-slate-800 border border-slate-700 px-3 py-2 text-white"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                Interruptor
              </label>
              <select
                value={interruptor}
                onChange={(e) => setInterruptor(e.target.value)}
                className="w-full rounded-lg bg-slate-800 border border-slate-700 px-3 py-2 text-white"
              >
                <option value="Simples">Simples</option>
                <option value="Paralelo (Tree-way)">Paralelo (Tree-way)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">
              Equipamentos extras
            </label>
            <div className="flex flex-wrap gap-2">
              {OPCOES_EXTRAS.map((item) => {
                const ativo = extras.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggleExtra(item)}
                    className={`px-3 py-1.5 rounded-lg text-sm border transition ${
                      ativo
                        ? "bg-amber-500/20 border-amber-400 text-amber-300 font-medium"
                        : "bg-slate-800 border-slate-700 text-slate-300"
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Estado dos conduítes
            </label>
            <select
              value={conduites}
              onChange={(e) => setConduites(e.target.value)}
              className="w-full rounded-lg bg-slate-800 border border-slate-700 px-3 py-2 text-white"
            >
              <option value="Livres e passáveis">Livres e passáveis</option>
              <option value="Parcialmente obstruídos">
                Parcialmente obstruídos
              </option>
              <option value="Obstruídos ou danificados (risco de quebra)">
                Obstruídos ou danificados (risco de quebra)
              </option>
            </select>
          </div>

          <button
            type="submit"
            className="w-full py-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold transition cursor-pointer"
          >
            Gerar Levantamento e Orçamento
          </button>
        </form>

        {erro && (
          <div className="p-4 rounded-lg bg-red-950/70 border border-red-700 text-red-200">
            {erro}
          </div>
        )}

        {resultado && (
          <section className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-4">
              <div>
                <h2 className="text-xl font-bold text-white">
                  Levantamento e Proposta Gerada
                </h2>
                <p className="text-sm text-slate-400">
                  {resultado.propostaOrcamento.resumoEscopo}
                </p>
              </div>
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                Complexidade: {resultado.tempoEComplexidade.nivel} •{" "}
                {resultado.tempoEComplexidade.tempoEstimado}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-2">
                <h3 className="font-semibold text-amber-300">Cabos</h3>
                <ul className="list-disc list-inside text-sm text-slate-200 space-y-1">
                  {resultado.levantamentoMateriais.cabos.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2">
                <h3 className="font-semibold text-amber-300">
                  Proteção e Comando
                </h3>
                <ul className="list-disc list-inside text-sm text-slate-200 space-y-1">
                  {resultado.levantamentoMateriais.protecaoEComando.map(
                    (item, idx) => (
                      <li key={idx}>{item}</li>
                    )
                  )}
                </ul>
              </div>

              <div className="space-y-2">
                <h3 className="font-semibold text-amber-300">Consumíveis</h3>
                <ul className="list-disc list-inside text-sm text-slate-200 space-y-1">
                  {resultado.levantamentoMateriais.consumiveis.map(
                    (item, idx) => (
                      <li key={idx}>{item}</li>
                    )
                  )}
                </ul>
              </div>

              <div className="space-y-2">
                <h3 className="font-semibold text-amber-300">
                  Alertas Técnicos
                </h3>
                <ul className="list-disc list-inside text-sm text-slate-200 space-y-1">
                  {resultado.levantamentoMateriais.alertasTecnicos.map(
                    (item, idx) => (
                      <li key={idx}>{item}</li>
                    )
                  )}
                </ul>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-4 border-t border-slate-800">
              <div className="space-y-2">
                <h3 className="font-semibold text-white">
                  Condições de Execução
                </h3>
                <ul className="list-disc list-inside text-sm text-slate-300 space-y-1">
                  {resultado.propostaOrcamento.condicoesExecucao.map(
                    (item, idx) => (
                      <li key={idx}>{item}</li>
                    )
                  )}
                </ul>
              </div>

              <div className="space-y-2">
                <h3 className="font-semibold text-white">
                  Ressalvas ao Cliente
                </h3>
                <ul className="list-disc list-inside text-sm text-slate-300 space-y-1">
                  {resultado.propostaOrcamento.ressalvasCliente.map(
                    (item, idx) => (
                      <li key={idx}>{item}</li>
                    )
                  )}
                </ul>
              </div>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}