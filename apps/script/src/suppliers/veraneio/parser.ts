import * as cheerio from "cheerio";

export type ParsedItem = {
  name: string;
  unitCost: number;
  imageUrl: string | null;
  quantity: number;
};

export type ParsedOrder = {
  orderNumber: string | null;
  totalCost: number;
  items: ParsedItem[];
  freightPerItem: number;
  freightTotal: number;
};

/**
 * Parses a Veraneio HTML email body (quoted-printable decoded) into structured order data.
 * Extracts product names, prices, images and calculates per-item freight.
 */
export function parseVeraneioEmail(html: string): ParsedOrder {
  const $ = cheerio.load(html);

  const items: ParsedItem[] = [];

  // Each product row: <td> with image <img>, then <td> with name + price
  $("table.table tbody tr").each((_i, row) => {
    const cells = $(row).children("td");
    if (cells.length < 2) return;

    const imgCell = cells.eq(0);
    const infoCell = cells.eq(1);

    const imgSrc = imgCell.find("img").attr("src") ?? null;

    // Extract product name (first .regular-font p)
    const paragraphs = infoCell.find("p.regular-font");
    const namePara = paragraphs.first().text().trim();
    if (!namePara) return;

    // Extract price from color-green span (e.g. "R$ 14,74")
    const priceText = infoCell.find("span.color-green").last().text().trim();
    const price = parseBrazilianCurrency(priceText);
    if (isNaN(price) || price <= 0) return;

    items.push({
      name: namePara,
      unitCost: price,
      imageUrl: imgSrc,
      quantity: 1,
    });
  });

  // Total from the summary table (large color-green font)
  let totalCost = 0;
  $("strong.color-green, strong").each((_i, el) => {
    const text = $(el).text().trim();
    if (text.includes("R$") && text.includes("de")) {
      // "1x de R$ 280,44" pattern
      const match = text.match(/R\$\s*([\d.,]+)/);
      if (match) {
        const parsed = parseBrazilianCurrency(match[0]);
        if (!isNaN(parsed) && parsed > totalCost) totalCost = parsed;
      }
    }
  });

  // Fallback: sum items
  if (totalCost === 0) {
    totalCost = items.reduce((sum, i) => sum + i.unitCost * i.quantity, 0);
  }

  // Extract order number from email metadata (OrderId header or URL)
  let orderNumber: string | null = null;
  $("a[href]").each((_i, el) => {
    const href = $(el).attr("href") ?? "";
    const match = href.match(/\/pedidos\/(\d+)/);
    if (match) {
      orderNumber = match[1];
      return false; // break
    }
  });

  const itemSum = items.reduce((sum, i) => sum + i.unitCost * i.quantity, 0);
  const freightTotal = Math.max(0, totalCost - itemSum);
  const freightPerItem = items.length > 0 ? freightTotal / items.length : 0;

  return { orderNumber, totalCost, items, freightPerItem, freightTotal };
}

function parseBrazilianCurrency(text: string): number {
  // "R$ 14,74" → 14.74
  const cleaned = text.replace(/R\$\s*/g, "").replace(/\./g, "").replace(",", ".").trim();
  return parseFloat(cleaned);
}
