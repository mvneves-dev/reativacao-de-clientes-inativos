import type { ReactNode } from "react";
import { X } from "lucide-react";

const VAR = {
  primario: "bg-teal-700 text-white hover:bg-teal-800 disabled:bg-stone-300",
  sec: "bg-white text-stone-800 border border-stone-300 hover:bg-stone-50 disabled:text-stone-400",
  perigo: "bg-white text-rose-700 border border-rose-300 hover:bg-rose-50 disabled:text-stone-400",
};

export function Botao({ children, onClick, tipo = "primario", disabled, className = "" }: { children: ReactNode; onClick?: () => void; tipo?: keyof typeof VAR; disabled?: boolean; className?: string }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium transition disabled:cursor-not-allowed ${VAR[tipo]} ${className}`}>
      {children}
    </button>
  );
}

export const entrada = "min-h-11 w-full rounded-lg border border-stone-300 bg-white px-3 text-sm text-stone-900 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100";

export function Campo({ rotulo, children, dica }: { rotulo: string; children: ReactNode; dica?: string }) {
  return (
    <label className="block space-y-1">
      <span className="text-xs font-medium text-stone-600">{rotulo}</span>
      {children}
      {dica && <span className="block text-xs text-stone-500">{dica}</span>}
    </label>
  );
}

export function Cartao({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-xl border border-stone-200 bg-white p-4 shadow-sm ${className}`}>{children}</div>;
}

const CORES: Record<string, string> = {
  verde: "bg-emerald-100 text-emerald-800",
  ambar: "bg-amber-100 text-amber-800",
  laranja: "bg-orange-100 text-orange-800",
  rosa: "bg-rose-100 text-rose-800",
  cinza: "bg-stone-100 text-stone-700",
  azul: "bg-sky-100 text-sky-800",
};
export function Selo({ cor = "cinza", children }: { cor?: string; children: ReactNode }) {
  return <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${CORES[cor]}`}>{children}</span>;
}

export const COR_TEMPO: Record<string, string> = { em_dia: "verde", atrasado: "ambar", esfriando: "laranja", sumido: "rosa" };

export function Titulo({ titulo, texto, children }: { titulo: string; texto?: string; children?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-xl font-semibold text-stone-900 lg:text-2xl">{titulo}</h1>
        {texto && <p className="mt-1 max-w-2xl text-sm text-stone-600">{texto}</p>}
      </div>
      {children}
    </div>
  );
}

export function Vazio({ titulo, texto, children }: { titulo: string; texto: string; children?: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-stone-300 bg-white p-8 text-center">
      <p className="font-medium text-stone-800">{titulo}</p>
      <p className="mx-auto mt-1 max-w-md text-sm text-stone-600">{texto}</p>
      {children && <div className="mt-4 flex justify-center">{children}</div>}
    </div>
  );
}

export function Aviso({ children, cor = "ambar" }: { children: ReactNode; cor?: "ambar" | "azul" }) {
  const c = cor === "azul" ? "border-sky-200 bg-sky-50 text-sky-900" : "border-amber-200 bg-amber-50 text-amber-900";
  return <div className={`rounded-lg border p-3 text-sm ${c}`}>{children}</div>;
}

export function Modal({ titulo, fechar, children }: { titulo: string; fechar: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 lg:items-center" onClick={fechar}>
      <div className="max-h-[92dvh] w-full overflow-auto rounded-t-2xl bg-stone-50 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] lg:max-w-3xl lg:rounded-2xl lg:p-6" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">{titulo}</h2>
          <button type="button" onClick={fechar} aria-label="Fechar" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg hover:bg-stone-200">
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
