import { Aviso, Cartao, Titulo } from "../components/Ui";

const REGRAS = [
  ["Só entra quem já comprou", "Toda linha importada precisa de pelo menos uma compra com data. Quem nunca comprou, lista comprada e contato de terceiros ficam de fora."],
  ["Nada sai sem aprovação", "Nenhuma mensagem sai sem a aprovação de uma pessoa, uma a uma ou em lote, depois de ler."],
  ["Todo primeiro contato diz como sair", "A primeira mensagem termina com \"se não quiser mais receber, responda SAIR\". Quem sai nunca mais recebe nada, nem se a planilha for importada de novo."],
  ["Quem reclamou fica de fora", "Quem reclamou, pediu reembolso ou está em não incomodar nunca entra em campanha."],
  ["WhatsApp com cuidado", "Disparo em volume só pela API oficial da Meta, com modelo aprovado. Aqui o envio é um por um: o botão abre o WhatsApp com a mensagem pronta e você aperta enviar, no máximo 20 por dia."],
  ["Horário certo", "Envio só de segunda a sexta, das 9h às 19h, e sábado, das 9h às 13h (Brasília). Nunca domingo, feriado ou à noite."],
  ["Mensagem da empresa para o próprio cliente", "Baseada no legítimo interesse de uma relação que já existe. Guarde só o necessário e sempre registre de onde veio a lista."],
];

export default function Ajuda() {
  return (
    <>
      <Titulo titulo="Ajuda" texto="As regras que não se quebram e o que este sistema faz sozinho ou não." />
      <div className="grid gap-3 lg:grid-cols-2">
        {REGRAS.map(([t, x], i) => (
          <Cartao key={t}>
            <p className="font-semibold">{i + 1}. {t}</p>
            <p className="mt-1 text-sm text-stone-700">{x}</p>
          </Cartao>
        ))}
      </div>
      <div className="mt-4 space-y-2">
        <Aviso>Feito à mão: abrir o WhatsApp e apertar enviar, registrar as respostas em Conversas, conferir feriados. Não existe aqui: envio automático, API oficial, e-mail, aviso automático ao dono e robô diário.</Aviso>
        <Aviso cor="azul">As mensagens são montadas por modelos prontos e regras, com os textos de Configurações. Não há I.A externa. O mapa é recalculado toda vez que você abre o sistema.</Aviso>
        <Aviso cor="azul">Formato da planilha: uma linha por venda (nome, telefone, e-mail, data, valor, item) ou uma linha por cliente (nome, telefone, e-mail, última compra, total gasto, número de compras, último item). Salve em CSV.</Aviso>
      </div>
    </>
  );
}
