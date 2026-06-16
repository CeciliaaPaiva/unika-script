import "dotenv/config";
import { startVeraneioListener } from "./suppliers/veraneio/listener.js";

async function main() {
  console.log("=== Unika Script Service ===");

  if (!process.env.IMAP_USER || !process.env.IMAP_PASS) {
    console.error("IMAP_USER e IMAP_PASS não configurados no .env");
    console.log("Configure o .env e reinicie. Saindo.");
    process.exit(1);
  }

  await startVeraneioListener();
  console.log("Serviço iniciado. Aguardando e-mails...");
}

main().catch((err) => {
  console.error("Erro fatal:", err);
  process.exit(1);
});
