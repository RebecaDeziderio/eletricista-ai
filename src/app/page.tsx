"use client";

import { useState, type FormEvent, type ReactNode } from "react";

/* ===== PREÇOS DE EXEMPLO (R$) - ajuste conforme sua região ===== */
const CABO: Record<number, number> = { 1.5: 2.2, 2.5: 3.5, 4: 5.8, 6: 8.5, 10: 15, 16: 24, 25: 38 };
const PRECO = {
  disjuntor1P: 18, disjuntor2P: 55, dr: 180, tomada: 22, luz: 15,
  intSimples: 18, intDuplo: 28, intParalelo: 22,
  exaustor: 160, ducha: 220, espelho: 350, toalheiro: 400,
  eletroduto: 6, consumiveis: 40,
  maoPonto: 60, maoCircuito: 120, maoMetro: 8,
};

/* Capacidade de condução (A): cobre/PVC, método B1, 2 condutores carregados */
const AMPACIDADE: [number, number][] = [[1.5, 17.5], [2.5, 24], [4, 32], [6, 41], [10, 57], [16, 76], [25, 101]];
const DISJUNTORES = [10, 16, 20, 25, 32, 40, 50, 63, 70, 80];

function dimensionar(va: number, tensao: number, metros: number, secaoMin: number) {
  const corrente = va / tensao;
  const disjuntor = DISJUNTORES.find((d) => d >= corrente);
  if (!disjuntor) return null;
  for (const [secao, iz] of AMPACIDADE) {
    const queda = ((2 * metros * corrente * 0.0214) / secao / tensao) * 100;
    if (secao >= secaoMin && iz >= disjuntor && queda <= 4) return { corrente, disjuntor, secao, queda };
  }
  return null;
}

type Dados = {
  tensao: number; distancia: number; chuveiro: boolean; potencia: number; exclusivo: boolean;
  tomadas: number; luzes: number; interruptor: string;
  exaustor: boolean; ducha: boolean; espelho: boolean; toalheiro: boolean; conduite: string;
};
type Item = { nome: string; qtd: number; un: string; preco: number };

function calcular(d: Dados) {
  const itens: Item[] = [];
  const avisos: string[] = [];
  const circuitos: { nome: string; corrente: number; disjuntor: number; secao: number; queda: number }[] = [];
  const add = (nome: string, qtd: number, un: string, preco: number) => {
    if (qtd > 0) itens.push({ nome, qtd, un, preco });
  };
  const metros = Math.ceil(d.distancia * 1.1);

  const circuito = (nome: string, va: number, secaoMin: number) => {
    const r = dimensionar(va, d.tensao, d.distancia, secaoMin);
    if (!r) {
      avisos.push(`${nome}: carga ou distância fora do limite deste simulador. Consulte um profissional.`);
      return false;
    }
    circuitos.push({ nome, ...r });
    const vivos = d.tensao === 220 ? "fases" : "fase e neutro";
    add(`Cabo ${r.secao} mm² (${vivos}) - ${nome}`, metros * 2, "m", CABO[r.secao]);
    add(`Cabo ${r.secao} mm² verde (terra) - ${nome}`, metros, "m", CABO[r.secao]);
    add(`Disjuntor ${d.tensao === 220 ? "bipolar" : "monopolar"} ${r.disjuntor} A - ${nome}`, 1, "un",
      d.tensao === 220 ? PRECO.disjuntor2P : PRECO.disjuntor1P);
    return true;
  };

  const vaLuz = d.luzes * 100 + (d.exaustor ? 100 : 0) + (d.espelho ? 50 : 0);
  if (vaLuz > 0) circuito("Iluminação", vaLuz, 1.5);

  const vaTomadas = Math.min(d.tomadas, 3) * 600 + Math.max(d.tomadas - 3, 0) * 100 + (d.toalheiro ? 150 : 0);
  if (vaTomadas > 0) circuito("Tomadas", vaTomadas, 2.5);

  if (d.chuveiro) {
    circuito("Chuveiro", d.potencia, 4);
    if (!d.exclusivo) avisos.push("O chuveiro exige circuito exclusivo (NBR 5410). Ele foi incluído no orçamento.");
    if (d.tensao === 127) avisos.push("Chuveiro em 127 V gera corrente muito alta. Avalie a possibilidade de usar 220 V.");
  }
  if (d.ducha) {
    circuito("Ducha higiênica", 4600, 4);
    avisos.push("Ducha higiênica calculada com 4.600 W. Confirme a potência no manual do aparelho.");
  }

  if (circuitos.length > 0) {
    const maior = Math.max(...circuitos.map((c) => c.disjuntor));
    // um DR por circuito, com corrente nominal igual ou superior à do disjuntor
    circuitos.forEach((c) => {
      const nominal = [25, 40, 63, 80].find((n) => n >= c.disjuntor)!;
      add(`DR 30 mA ${nominal} A - ${c.nome}`, 1, "un", PRECO.dr);
    });
    if (maior >= 50) avisos.push("Verifique se o padrão de entrada e o QDC suportam esta carga.");
  }

  add("Tomada 2P+T completa", d.tomadas, "un", PRECO.tomada);
  add("Ponto de luz (soquete/plafon)", d.luzes, "un", PRECO.luz);
  if (d.luzes > 0) {
    if (d.interruptor === "paralelo") add("Interruptor paralelo", 2, "un", PRECO.intParalelo);
    else if (d.interruptor === "duplo") add("Interruptor duplo", 1, "un", PRECO.intDuplo);
    else add("Interruptor simples", 1, "un", PRECO.intSimples);
    const retornos = d.interruptor === "simples" ? 1 : d.interruptor === "duplo" ? 2 : 3;
    add("Cabo 1,5 mm² (retornos, estimativa)", retornos * 6, "m", CABO[1.5]);
  }
  if (d.exaustor) add("Exaustor", 1, "un", PRECO.exaustor);
  if (d.ducha) add("Ducha higiênica elétrica", 1, "un", PRECO.ducha);
  if (d.espelho) add("Espelho com LED", 1, "un", PRECO.espelho);
  if (d.toalheiro) add("Aquecedor de toalhas", 1, "un", PRECO.toalheiro);
  if (d.conduite === "obstruido") {
    add("Eletroduto novo", metros, "m", PRECO.eletroduto);
    avisos.push("Conduítes obstruídos: quebra e acabamento de alvenaria não estão inclusos.");
  }
  if (circuitos.length > 0) add("Consumíveis (fita, conectores etc.)", 1, "vb", PRECO.consumiveis);

  const fator = d.conduite === "obstruido" ? 1.7 : d.conduite === "dificil" ? 1.3 : 1;
  const complexidade = fator === 1.7 ? "Alta" : fator === 1.3 ? "Média" : "Baixa";
  const pontos = d.tomadas + d.luzes + [d.chuveiro, d.exaustor, d.ducha, d.espelho, d.toalheiro].filter(Boolean).length;
  const materiais = itens.reduce((s, i) => s + i.qtd * i.preco, 0);
  const mao = circuitos.length === 0 ? 0 :
    (pontos * PRECO.maoPonto + circuitos.length * PRECO.maoCircuito + metros * PRECO.maoMetro) * fator;
  return { itens, avisos, circuitos, complexidade, materiais, mao, total: materiais + mao };
}

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const num = (v: number) => v.toLocaleString("pt-BR", { maximumFractionDigits: 1 });

const CSS = `
.app{max-width:760px;margin:0 auto;padding:24px 16px;font-family:system-ui,sans-serif;background:#fff;color:#16202e}
.app h1{font-size:28px;font-weight:700;margin:0}
.app h2{font-size:18px;font-weight:700;margin:20px 0 8px}
.app fieldset{border:1px solid #d5dbe3;border-radius:10px;padding:14px;margin:14px 0}
.app label{display:block;margin:8px 0}
.app input[type=number],.app select{width:100%;padding:9px;border:1px solid #b8c1cd;border-radius:7px;background:#fff;color:#16202e}
.app button{background:#0b5fff;color:#fff;border:0;border-radius:8px;padding:12px 18px;font-weight:600;cursor:pointer}
.app table{width:100%;border-collapse:collapse;font-size:14px}
.app th,.app td{border-bottom:1px solid #e1e6ed;padding:6px;text-align:left}
.app .aviso{background:#fff6d6;border-radius:8px;padding:10px;margin:8px 0}
.app .rolagem{overflow-x:auto}
@media print{.app form,.app button{display:none}}
`;

const inicial: Dados = {
  tensao: 127, distancia: 10, chuveiro: true, potencia: 5500, exclusivo: true,
  tomadas: 2, luzes: 1, interruptor: "simples",
  exaustor: false, ducha: false, espelho: false, toalheiro: false, conduite: "livre",
};

export default function Page() {
  const [d, setD] = useState<Dados>(inicial);
  const [res, setRes] = useState<ReturnType<typeof calcular> | null>(null);
  const set = <K extends keyof Dados>(k: K, v: Dados[K]) => { setD({ ...d, [k]: v }); setRes(null); };

  const enviar = (e: FormEvent) => { e.preventDefault(); setRes(calcular(d)); };

  const numero = (k: "distancia" | "tomadas" | "luzes", rotulo: string, min: number, max: number) => (
    <label>{rotulo}
      <input type="number" required min={min} max={max} value={Number.isNaN(d[k]) ? "" : d[k]}
        onChange={(e) => set(k, e.target.valueAsNumber)} />
    </label>
  );
  const marcar = (k: "chuveiro" | "exclusivo" | "exaustor" | "ducha" | "espelho" | "toalheiro", rotulo: ReactNode) => (
    <label><input type="checkbox" checked={d[k]} onChange={(e) => set(k, e.target.checked)} /> {rotulo}</label>
  );

  return (
    <main className="app">
      <style>{CSS}</style>
      <h1>OrçaElétrica IA</h1>
      <p>Levantamento de materiais, complexidade e proposta técnica para troca de fiação de banheiro.</p>

      <form onSubmit={enviar}>
        <fieldset>
          <legend>1. Rede</legend>
          <label>Tensão
            <select value={d.tensao} onChange={(e) => set("tensao", Number(e.target.value))}>
              <option value={127}>127 V</option><option value={220}>220 V</option>
            </select>
          </label>
          {numero("distancia", "Distância até o QDC (metros)", 1, 60)}
        </fieldset>
        <fieldset>
          <legend>2. Chuveiro</legend>
          {marcar("chuveiro", "Possui chuveiro elétrico")}
          {d.chuveiro && <>
            <label>Potência
              <select value={d.potencia} onChange={(e) => set("potencia", Number(e.target.value))}>
                {[5500, 6800, 7500, 7800].map((p) => <option key={p} value={p}>{p.toLocaleString("pt-BR")} W</option>)}
              </select>
            </label>
            {marcar("exclusivo", "Circuito exclusivo até o QDC")}
          </>}
        </fieldset>
        <fieldset>
          <legend>3. Pontos</legend>
          {numero("tomadas", "Tomadas (TUG)", 0, 10)}
          {numero("luzes", "Pontos de luz", 0, 10)}
          <label>Interruptor
            <select value={d.interruptor} onChange={(e) => set("interruptor", e.target.value)}>
              <option value="simples">Simples</option><option value="duplo">Duplo</option>
              <option value="paralelo">Paralelo (three-way)</option>
            </select>
          </label>
        </fieldset>
        <fieldset>
          <legend>4. Equipamentos extras</legend>
          {marcar("exaustor", "Exaustor")}
          {marcar("ducha", "Ducha higiênica elétrica")}
          {marcar("espelho", "Espelho com LED")}
          {marcar("toalheiro", "Aquecedor de toalhas")}
        </fieldset>
        <fieldset>
          <legend>5. Conduítes</legend>
          <select value={d.conduite} onChange={(e) => set("conduite", e.target.value)}>
            <option value="livre">Livres e passáveis</option>
            <option value="dificil">Com dificuldade de passagem</option>
            <option value="obstruido">Obstruídos ou danificados</option>
          </select>
        </fieldset>
        <button type="submit">Gerar Levantamento e Orçamento</button>
      </form>

      {res && (
        <section aria-live="polite">
          <h2>Proposta técnica</h2>
          <p>Rede {d.tensao} V, {d.distancia} m até o QDC. Complexidade: <strong>{res.complexidade}</strong>.</p>
          {res.avisos.map((a) => <p className="aviso" key={a}>{a}</p>)}
          <h2>Circuitos</h2>
          <div className="rolagem"><table>
            <thead><tr><th>Circuito</th><th>Corrente</th><th>Cabo</th><th>Disjuntor</th><th>Queda de tensão</th></tr></thead>
            <tbody>{res.circuitos.map((c) => (
              <tr key={c.nome}><td>{c.nome}</td><td>{num(c.corrente)} A</td><td>{num(c.secao)} mm²</td>
                <td>{c.disjuntor} A</td><td>{num(c.queda)}%</td></tr>
            ))}</tbody>
          </table></div>
          <h2>Materiais</h2>
          <div className="rolagem"><table>
            <thead><tr><th>Item</th><th>Qtd.</th><th>Unitário</th><th>Subtotal</th></tr></thead>
            <tbody>{res.itens.map((i) => (
              <tr key={i.nome}><td>{i.nome}</td><td>{i.qtd} {i.un}</td><td>{brl(i.preco)}</td><td>{brl(i.qtd * i.preco)}</td></tr>
            ))}</tbody>
          </table></div>
          <p>Materiais: {brl(res.materiais)}<br />Mão de obra: {brl(res.mao)}</p>
          <h2>Total estimado: {brl(res.total)}</h2>
          <p><small>Estimativa acadêmica com preços de exemplo e cálculo simplificado (não considera agrupamento
            de circuitos nem temperatura). A execução deve ser validada por um profissional habilitado.</small></p>
          <button type="button" onClick={() => window.print()}>Imprimir ou salvar em PDF</button>
        </section>
      )}
    </main>
  );
}
