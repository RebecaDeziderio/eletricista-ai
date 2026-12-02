"use client";

import { useState } from "react";
import { BathroomInput, BudgetResult } from "@/types/budget";

const COMODOS = [
  { id: "banheiro", nome: "Banheiro", ativo: true },
  { id: "quarto", nome: "Quarto (em breve)", ativo: false },
  { id: "sala", nome: "Sala (em breve)", ativo: false },
  { id: "cozinha", nome: "Cozinha (em breve)", ativo: false },
  { id: "externa", nome: "Área externa (em breve)", ativo: false },
];

const EXTRAS_OPCOES = [
  "Exaustor",
  "Ducha higiênica elétrica",
  "Espelho com LED",
  "Aquecedor de toalhas",
];

export default function Home() {
  const [tensaoRede, setTensaoRede] = useState<"127V" | "220V">("220V");
  const [distanciaQdc, setDistanciaQdc] = useState<number>(10);
  const [possuiChuveiro, setPossuiChuveiro] = useState<boolean>(true);
  const [potenciaChuveiro, setPotenciaChuveiro] = useState<number>(6800);
  const [circuitoExclusivo, setCircuitoExclusivo] = useState<boolean>(true);
  const [tomadasTug, setTomadasTug] = useState<number>(1);
  const [pontosLuz, setPontosLuz] = useState<number>(1);
  const [tipoInterruptor, setTipoInterruptor] = useState<"simples" | "paralelo" | "duplo">("simples");
  const [extras, setExtras] = useState<string[]>([]);
  const [conduites, setConduites] = useState<"livres" | "dificuldade_passagem" | "obstruidos">("livres");

  const [loading, setLoading] = useState(false);
  const [resultado, setResultado] = useState<BudgetResult | null>(null);
  const [erro, setErro] = useState("");

  function toggleExtra(item: string) {
    setExtras((prev) =>
      prev.includes(item) ? prev.filter((i) => i !== item) : [...prev, item]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErro("");
    setResultado(null);

    const payload: BathroomInput = {
      local: "banheiro",
      tensaoRede,
      distanciaQdcMetros: distanciaQdc,
      chuveiro: {
        possui: possuiChuveiro,
        potenciaWatts: possuiChuveiro ? potenciaChuveiro : 0,
        circuitoExclusivo: possuiChuveiro ? circuitoExclusivo : false,
      },
      pontos: {
        tomadasTug,
        pontosLuz,
        tipoInterruptor,
      },
      equipamentosExtras: extras,
      conduites,
    };

    try {
      const res = await fetch("/api/orcamento", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro na requisição");
      setResultado(data);
    } catch (err: unknown) {
      setErro(err instanceof Error ? err.message : "Erro ao processar orçamento.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 p-4 md:p-8">
      <div className="max-w-3xl mx-auto space-y-6">
        <header>
          <h1 className="text-2xl md:text-3xl font-bold text-amber-400">
            OrçaElétrica IA
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Levantamento de materiais, complexidade e proposta técnica para troca de fiação.
          </p>
        </header>

        {/* Seletor de Local */}
        <section className="flex flex-wrap gap-2">
          {COMODOS.map((c) => (
            <button
              key={c.id}
              type="button"
              disabled={!c.ativo}
              className={`px-4 py-2 rounded-lg text-sm font-medium border ${
                c.ativo
                  ? "bg-amber-500 text-slate-950 border-amber-400"
                  : "bg-slate-900 text-slate-500 border-slate-800 cursor-not-allowed"
              }`}
            >
              {c.nome}
            </button>
          ))}
        </section>

        {/* Formulário do Banheiro */}
        <form onSubmit={handleSubmit} className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-6">
          {/* 1 e 2: Tensão e Distância */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">1. Tensão da rede</label>
              <select
                value={tensaoRede}
                onChange={(e) => setTensaoRede(e.target.value as "127V" | "220V")}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5"
              >
                <option value="127V">127V</option>
                <option value="220V">220V</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                2. Distância aproximada até o QDC (metros)
              </label>
              <input
                type="number"
                min={1}
                max={100}
                value={distanciaQdc}
                onChange={(e) => setDistanciaQdc(Number(e.target.value))}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5"
              />
            </div>
          </div>

          {/* 3: Chuveiro */}
          <div className="border-t border-slate-800 pt-4 space-y-3">
            <label className="flex items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={possuiChuveiro}
                onChange={(e) => setPossuiChuveiro(e.target.checked)}
                className="accent-amber-500"
              />
              3. Possui chuveiro elétrico
            </label>

            {possuiChuveiro && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pl-6">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Potência (Watts)</label>
                  <select
                    value={potenciaChuveiro}
                    onChange={(e) => setPotenciaChuveiro(Number(e.target.value))}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5"
                  >
                    <option value={5500}>5.500W</option>
                    <option value={6800}>6.800W</option>
                    <option value={7500}>7.500W</option>
                    <option value={7800}>7.800W</option>
                  </select>
                </div>

                <div className="flex items-center">
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={circuitoExclusivo}
                      onChange={(e) => setCircuitoExclusivo(e.target.checked)}
                      className="accent-amber-500"
                    />
                    Circuito exclusivo até o QDC
                  </label>
                </div>
              </div>
            )}
          </div>

          {/* 4: Pontos do banheiro */}
          <div className="border-t border-slate-800 pt-4 space-y-3">
            <p className="text-sm font-medium">4. Pontos do banheiro</p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Tomadas (TUG)</label>
                <input
                  type="number"
                  min={0}
                  max={10}
                  value={tomadasTug}
                  onChange={(e) => setTomadasTug(Number(e.target.value))}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Pontos de luz</label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={pontosLuz}
                  onChange={(e) => setPontosLuz(Number(e.target.value))}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Interruptor</label>
                <select
                  value={tipoInterruptor}
                  onChange={(e) =>
                    setTipoInterruptor(e.target.value as "simples" | "paralelo" | "duplo")
                  }
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5"
                >
                  <option value="simples">Simples</option>
                  <option value="duplo">Duplo</option>
                  <option value="paralelo">Paralelo (Three-way)</option>
                </select>
              </div>
            </div>
          </div>

          {/* 5: Equipamentos extras */}
          <div className="border-t border-slate-800 pt-4 space-y-2">
            <p className="text-sm font-medium">5. Equipamentos extras</p>
            <div className="flex flex-wrap gap-2">
              {EXTRAS_OPCOES.map((item) => {
                const selecionado = extras.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggleExtra(item)}
                    className={`px-3 py-1.5 rounded-lg text-xs border ${
                      selecionado
                        ? "bg-amber-500/20 border-amber-400 text-amber-300"
                        : "bg-slate-800 border-slate-700 text-slate-300"
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 6: Conduítes */}
          <div className="border-t border-slate-800 pt-4 space-y-2">
            <label className="block text-sm font-medium">6. Estado dos conduítes</label>
            <select
              value={conduites}
              onChange={(e) =>
                setConduites(
                  e.target.value as "livres" | "dificuldade_passagem" | "obstruidos"
                )
              }
              className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5"
            >
              <option value="livres">Livres e passáveis</option>
              <option value="dificuldade_passagem">Com dificuldade de passagem (curvas/apertados)</option>
              <option value="obstruidos">Obstruídos ou danificados (risco de quebra)</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold py-3 rounded-lg transition disabled:opacity-50"
          >
            {loading ? "Gerando análise técnica..." : "Gerar Levantamento e Orçamento"}
          </button>
        </form>

        {erro && (
          <div className="bg-red-950 border border-red-800 text-red-200 p-4 rounded-xl text-sm">
            {erro}
          </div>
        )}

        {/* Exibição das 3 Entregas */}
        {resultado && (
          <section className="space-y-4">
            {/* Entrega 1: Materiais */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-3">
              <h2 className="text-lg font-bold text-amber-400">1. Levantamento de Materiais</h2>
              <div>
                <h3 className="text-xs uppercase text-slate-400 font-semibold">Cabos</h3>
                <ul className="list-disc pl-5 text-sm space-y-1 mt-1">
                  {resultado.levantamentoMateriais.cabos.map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="text-xs uppercase text-slate-400 font-semibold">Proteção e Comando</h3>
                <ul className="list-disc pl-5 text-sm space-y-1 mt-1">
                  {resultado.levantamentoMateriais.protecaoEComando.map((p, i) => (
                    <li key={i}>{p}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="text-xs uppercase text-slate-400 font-semibold">Consumíveis</h3>
                <ul className="list-disc pl-5 text-sm space-y-1 mt-1">
                  {resultado.levantamentoMateriais.consumiveis.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>
              <div className="bg-amber-950/40 border border-amber-800/60 p-3 rounded-lg">
                <h3 className="text-xs uppercase text-amber-300 font-semibold">Alertas Técnicos</h3>
                <ul className="list-disc pl-5 text-sm text-amber-100 space-y-1 mt-1">
                  {resultado.levantamentoMateriais.alertasTecnicos.map((a, i) => (
                    <li key={i}>{a}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Entrega 2: Tempo e Complexidade */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-2">
              <h2 className="text-lg font-bold text-amber-400">2. Estimativa de Tempo e Complexidade</h2>
              <p className="text-sm">
                <strong>Complexidade:</strong> {resultado.tempoEComplexidade.nivel} |{" "}
                <strong>Tempo estimado:</strong> {resultado.tempoEComplexidade.tempoEstimado}
              </p>
              <ul className="list-disc pl-5 text-sm text-slate-300 space-y-1">
                {resultado.tempoEComplexidade.fatoresCriticos.map((f, i) => (
                  <li key={i}>{f}</li>
                ))}
              </ul>
            </div>

            {/* Entrega 3: Proposta Estruturada */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-3">
              <h2 className="text-lg font-bold text-amber-400">3. Proposta Estruturada de Orçamento</h2>
              <p className="text-sm text-slate-200">{resultado.propostaOrcamento.resumoEscopo}</p>
              <div>
                <h3 className="text-xs uppercase text-slate-400 font-semibold">Condições e Etapas</h3>
                <ul className="list-disc pl-5 text-sm space-y-1 mt-1">
                  {resultado.propostaOrcamento.condicoesExecucao.map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="text-xs uppercase text-slate-400 font-semibold">Ressalvas para o Cliente</h3>
                <ul className="list-disc pl-5 text-sm text-slate-300 space-y-1 mt-1">
                  {resultado.propostaOrcamento.ressalvasCliente.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}