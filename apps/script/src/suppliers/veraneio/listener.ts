import imapSimple from "imap-simple";
import { simpleParser } from "mailparser";
import { parseVeraneioEmail } from "./parser.js";
import { saveVeraneioOrder } from "./save.js";

const SENDER_FILTER = "nao-responda@yampi-mail.com.br";
const SUBJECT_FILTER = "Em transporte";

export async function startVeraneioListener() {
  const config = {
    imap: {
      user: process.env.IMAP_USER!,
      password: process.env.IMAP_PASS!,
      host: process.env.IMAP_HOST ?? "imap.gmail.com",
      port: parseInt(process.env.IMAP_PORT ?? "993"),
      tls: true,
      tlsOptions: { rejectUnauthorized: false },
      authTimeout: 10000,
    },
  };

  console.log("[Veraneio] Conectando ao IMAP...");
  const connection = await imapSimple.connect(config);
  await connection.openBox("INBOX");
  console.log("[Veraneio] Conectado. Buscando e-mails...");

  await processEmails(connection);

  // Poll every 5 minutes
  setInterval(async () => {
    console.log("[Veraneio] Verificando novos e-mails...");
    await processEmails(connection);
  }, 5 * 60 * 1000);
}

async function processEmails(connection: imapSimple.ImapSimple) {
  const searchCriteria = [
    "UNSEEN",
    ["FROM", SENDER_FILTER],
    ["SUBJECT", SUBJECT_FILTER],
  ];

  const fetchOptions = {
    bodies: ["HEADER", "TEXT", ""],
    markSeen: false,
  };

  const messages = await connection.search(searchCriteria, fetchOptions);
  console.log(`[Veraneio] ${messages.length} e-mail(s) encontrado(s).`);

  for (const message of messages) {
    try {
      const allParts = imapSimple.getParts(message.attributes.struct ?? []);
      const bodyPart = allParts.find(
        (p) =>
          p.type === "text" &&
          (p.subtype === "html" || p.subtype === "plain")
      );

      if (!bodyPart) continue;

      const partData = await connection.getPartData(message, bodyPart);
      const parsed = await simpleParser(partData);
      const html = parsed.html || parsed.textAsHtml || "";

      if (!html) continue;

      const order = parseVeraneioEmail(html);
      await saveVeraneioOrder(order, html);

      // Mark as seen
      await connection.addFlags(message.attributes.uid, "\\Seen");
      console.log(`[Veraneio] Pedido ${order.orderNumber ?? "?"} importado. ${order.items.length} itens.`);
    } catch (err) {
      console.error("[Veraneio] Erro ao processar e-mail:", err);
    }
  }
}
