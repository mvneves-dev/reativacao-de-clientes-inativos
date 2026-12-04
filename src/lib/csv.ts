export function parseCSV(texto: string): string[][] {
  const t = texto.replace(/^\uFEFF/, "");
  const primeira = t.split(/\r?\n/)[0] || "";
  const cont = (s: string) => primeira.split(s).length;
  const sep = cont("\t") > 1 ? "\t" : cont(";") > cont(",") ? ";" : ",";
  const linhas: string[][] = [];
  let cel = "";
  let lin: string[] = [];
  let asp = false;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (asp) {
      if (ch === '"' && t[i + 1] === '"') {
        cel += '"';
        i++;
      } else if (ch === '"') asp = false;
      else cel += ch;
    } else if (ch === '"') asp = true;
    else if (ch === sep) {
      lin.push(cel);
      cel = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && t[i + 1] === "\n") i++;
      lin.push(cel);
      cel = "";
      if (lin.some((x) => x.trim())) linhas.push(lin);
      lin = [];
    } else cel += ch;
  }
  lin.push(cel);
  if (lin.some((x) => x.trim())) linhas.push(lin);
  return linhas;
}

export function parseData(s: string): string | null {
  const t = s.trim();
  let m = t.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/);
  let a: string, me: string, di: string;
  if (m) [, di, me, a] = m;
  else {
    m = t.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return null;
    [, a, me, di] = m;
  }
  const dt = new Date(Number(a), Number(me) - 1, Number(di));
  if (dt.getMonth() !== Number(me) - 1 || Number(a) < 1990) return null;
  return `${a}-${me.padStart(2, "0")}-${di.padStart(2, "0")}`;
}

export function parseValor(s: string): number {
  let t = s.replace(/[^\d.,-]/g, "");
  if (t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
  const n = Number(t);
  return isFinite(n) ? n : 0;
}

export function normTel(s: string): string | undefined {
  let d = s.replace(/\D/g, "");
  if (d.length === 10 || d.length === 11) d = "55" + d;
  return d.length === 12 || d.length === 13 ? (d.startsWith("55") ? d : undefined) : undefined;
}
