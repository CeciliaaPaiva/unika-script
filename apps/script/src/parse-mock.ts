/**
 * Test script: parses the mock email-veraneio.txt file without IMAP connection.
 * Usage: pnpm --filter script parse-mock
 */
import "dotenv/config";
import { readFileSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import { parseVeraneioEmail } from "./suppliers/veraneio/parser.js";
import { saveVeraneioOrder } from "./suppliers/veraneio/save.js";

const __dirname = dirname(fileURLToPath(import.meta.url));

// Look for email-veraneio.txt in project root
const emailPath = join(__dirname, "../../../../email-veraneio.txt");
const raw = readFileSync(emailPath, "utf-8");

// Extract HTML body from raw email (after blank line separator)
const bodyStart = raw.indexOf("<!DOCTYPE html");
const html = bodyStart >= 0 ? raw.slice(bodyStart) : raw;

// Decode quoted-printable (replace =\r\n soft line breaks, =XX hex codes)
const decoded = html
  .replace(/=\r?\n/g, "")
  .replace(/=([0-9A-Fa-f]{2})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));

console.log("Parsing email-veraneio.txt...\n");
const order = parseVeraneioEmail(decoded);

console.log("Order Number:", order.orderNumber);
console.log("Total Cost:  R$", order.totalCost.toFixed(2));
console.log("Freight Total: R$", order.freightTotal.toFixed(2));
console.log("Freight/item:  R$", order.freightPerItem.toFixed(2));
console.log(`Items (${order.items.length}):`);
order.items.forEach((item, i) => {
  console.log(`  ${i + 1}. ${item.name} — R$ ${item.unitCost.toFixed(2)}`);
  if (item.imageUrl) console.log(`     Image: ${item.imageUrl.split("/").pop()}`);
});

// Save to DB if DATABASE_URL is set
if (process.env.DATABASE_URL) {
  console.log("\nSalvando no banco...");
  await saveVeraneioOrder(order, decoded);
  console.log("Salvo!");
} else {
  console.log("\n(DATABASE_URL não configurado — apenas parse, sem salvar)");
}
