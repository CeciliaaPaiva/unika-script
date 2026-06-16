import { PrismaClient } from "@unika/db";
import type { ParsedOrder } from "./parser.js";

const prisma = new PrismaClient();

const VERANEIO_SUPPLIER_ID = 2;

export async function saveVeraneioOrder(order: ParsedOrder, rawHtml: string) {
  // Skip duplicate (same orderNumber)
  if (order.orderNumber) {
    const existing = await prisma.purchaseOrder.findFirst({
      where: { orderNumber: order.orderNumber, supplierId: VERANEIO_SUPPLIER_ID },
    });
    if (existing) {
      console.log(`[Veraneio] Pedido ${order.orderNumber} já existe, ignorando.`);
      return;
    }
  }

  // Get or create "Brincos & Argolas" as default category
  const defaultCategory = await prisma.category.findFirst({ where: { code: "B" } });

  const purchaseOrder = await prisma.purchaseOrder.create({
    data: {
      supplierId: VERANEIO_SUPPLIER_ID,
      orderNumber: order.orderNumber,
      totalCost: order.totalCost,
      totalFreight: order.freightTotal,
      status: "received",
      sourceData: { html: rawHtml.substring(0, 5000) }, // store truncated
      items: {
        create: order.items.map((item) => ({
          name: item.name,
          unitCost: item.unitCost,
          freightCost: order.freightPerItem,
          imageUrl: item.imageUrl,
          quantity: item.quantity,
        })),
      },
    },
    include: { items: true },
  });

  // Upsert products for each item
  for (const orderItem of purchaseOrder.items) {
    const originalItem = order.items.find((i) => i.name === orderItem.name);
    if (!originalItem) continue;

    // Try to find existing product by name match
    let product = await prisma.product.findFirst({
      where: { name: { equals: orderItem.name, mode: "insensitive" } },
    });

    if (!product && defaultCategory) {
      // Create new product with 150% default margin
      const costTotal = originalItem.unitCost + order.freightPerItem;
      const salePrice = costTotal * 2.5; // 150% margin over cost
      product = await prisma.product.create({
        data: {
          name: orderItem.name,
          categoryId: defaultCategory.id,
          supplierId: VERANEIO_SUPPLIER_ID,
          costPrice: originalItem.unitCost,
          freightCost: order.freightPerItem,
          salePrice: Math.ceil(salePrice * 100) / 100,
          profitMargin: 150,
          images: orderItem.imageUrl ? [orderItem.imageUrl] : [],
          stock: originalItem.quantity,
        },
      });
    } else if (product) {
      // Update stock and image if missing
      await prisma.product.update({
        where: { id: product.id },
        data: {
          stock: { increment: originalItem.quantity },
          freightCost: order.freightPerItem,
          ...(product.images.length === 0 && orderItem.imageUrl
            ? { images: [orderItem.imageUrl] }
            : {}),
        },
      });
    }

    // Link order item to product
    if (product) {
      await prisma.purchaseOrderItem.update({
        where: { id: orderItem.id },
        data: { productId: product.id },
      });
    }
  }
}
