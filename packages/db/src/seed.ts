import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  // Categories
  const categories = await Promise.all([
    prisma.category.upsert({ where: { code: "B" }, update: {}, create: { name: "Brincos & Argolas", code: "B" } }),
    prisma.category.upsert({ where: { code: "A" }, update: {}, create: { name: "Anéis", code: "A" } }),
    prisma.category.upsert({ where: { code: "C" }, update: {}, create: { name: "Colares", code: "C" } }),
    prisma.category.upsert({ where: { code: "P" }, update: {}, create: { name: "Pulseiras", code: "P" } }),
    prisma.category.upsert({ where: { code: "BR" }, update: {}, create: { name: "Braceletes", code: "BR" } }),
    prisma.category.upsert({ where: { code: "PI" }, update: {}, create: { name: "Piercings", code: "PI" } }),
    prisma.category.upsert({ where: { code: "CO" }, update: {}, create: { name: "Correntes", code: "CO" } }),
  ]);

  const catMap = Object.fromEntries(categories.map((c) => [c.code, c]));

  // Supplier: Manual (for CSV data)
  const manualSupplier = await prisma.supplier.upsert({
    where: { id: 1 },
    update: {},
    create: { name: "Manual", type: "manual" },
  });

  // Supplier: Veraneio
  await prisma.supplier.upsert({
    where: { id: 2 },
    update: {},
    create: {
      name: "Veraneio Semijoias",
      type: "email",
      config: {
        from: "nao-responda@yampi-mail.com.br",
        subjectFilter: "Em transporte",
      },
    },
  });

  // Products from CSV (Unika Semijoias-2025)
  const products = [
    { name: "Brinco Coração Cravejado Pequeno", code: "B53", cat: "B", cost: 8.9, margin: 150, sale: 22.25 },
    { name: "Piercing 3 Traço", code: "PI01", cat: "PI", cost: 15.9, margin: 80, sale: 28.62 },
    { name: "Anel Paris", code: "A39", cat: "A", cost: 19.9, margin: 150, sale: 49.75 },
    { name: "Anel Trevinho Cravejado Regulável", code: "A14", cat: "A", cost: 16.9, margin: 150, sale: 42.25 },
    { name: "Trio Argola Losango", code: "B105", cat: "B", cost: 17.9, margin: 150, sale: 44.75 },
    { name: "Argola Craquelada", code: "B143", cat: "B", cost: 12.9, margin: 150, sale: 32.25 },
    { name: "Brinco Disco", code: "B138", cat: "B", cost: 9.9, margin: 150, sale: 24.75 },
    { name: "Argola Brilhosa", code: "B150", cat: "B", cost: 15.9, margin: 150, sale: 39.75 },
    { name: "Trio de Brincos Fundo Do Mar", code: "B112", cat: "B", cost: 10.9, margin: 150, sale: 27.25 },
    { name: "Brinco Coração Folha", code: "B16", cat: "B", cost: 12.9, margin: 115, sale: 27.74 },
    { name: "Brinco Costela de Adão Cravejado", code: "B58", cat: "B", cost: 11.9, margin: 150, sale: 29.75 },
    { name: "Colar Corrente Coração Vazado", code: "C116", cat: "C", cost: 16.9, margin: 150, sale: 42.25 },
    { name: "Argola Quadrada", code: "B92", cat: "B", cost: 13.9, margin: 150, sale: 34.75 },
    { name: "Argola Atena", code: "B11", cat: "B", cost: 15.9, margin: 110, sale: 33.39 },
    { name: "Trio de Argola", code: "B104", cat: "B", cost: 18.9, margin: 150, sale: 47.25 },
    { name: "Pulseira Modelo Baiana", code: "P01", cat: "P", cost: 14.9, margin: 150, sale: 37.25 },
    { name: "Pulseira Dupla Veneziana Com Flor", code: "P54", cat: "P", cost: 15.9, margin: 150, sale: 39.75 },
    { name: "Pulseira Coração Infinito", code: "P38", cat: "P", cost: 14.9, margin: 150, sale: 37.25 },
    { name: "Corrente Veneziana", code: "CO01", cat: "CO", cost: 11.9, margin: 150, sale: 29.75 },
    { name: "Colar Disco", code: "C120", cat: "C", cost: 16.9, margin: 150, sale: 42.25 },
    { name: "Colar Trevo Cravejado Mini", code: "C121", cat: "C", cost: 16.9, margin: 150, sale: 42.25 },
    { name: "Colar Ponto de Luz Pequeno", code: "C01", cat: "C", cost: 17.9, margin: 150, sale: 44.75 },
    { name: "Colar Coração Vazado", code: "C77", cat: "C", cost: 18.9, margin: 150, sale: 48.0 },
    { name: "Bracelete Nó", code: "BR01", cat: "BR", cost: 22.9, margin: 100, sale: 46.0 },
  ];

  for (const p of products) {
    const cat = catMap[p.cat];
    if (!cat) continue;
    const unitProfit = p.cost * (p.margin / 100);
    await prisma.product.upsert({
      where: { code: p.code },
      update: { salePrice: p.sale, profitMargin: p.margin },
      create: {
        name: p.name,
        code: p.code,
        categoryId: cat.id,
        supplierId: manualSupplier.id,
        costPrice: p.cost,
        freightCost: 0,
        salePrice: p.sale,
        profitMargin: p.margin,
        images: [],
        stock: 1,
      },
    });
  }

  // Seed customers from CSV
  const customers = [
    { name: "Palloma", isReseller: true, state: null },
    { name: "Laisa", isReseller: true, state: null },
    { name: "Gilenete", isReseller: false, state: null },
    { name: "Fátima", isReseller: false, state: null },
    { name: "Cecília", isReseller: true, state: null },
    { name: "Renata", isReseller: true, state: null },
    { name: "Juliana", isReseller: true, state: null },
    { name: "Flávia", isReseller: false, state: null },
    { name: "Anna Karolina", isReseller: false, state: null },
    { name: "Patrick", isReseller: true, state: null },
    { name: "Carol", isReseller: false, state: null },
    { name: "Patrícia", isReseller: false, state: "RN" },
    { name: "Vanessa", isReseller: true, state: null },
    { name: "Mônica", isReseller: false, state: null },
    { name: "Awanna", isReseller: true, state: null },
    { name: "Iggor", isReseller: false, state: null },
  ];

  for (const c of customers) {
    const existing = await prisma.customer.findFirst({ where: { name: c.name } });
    if (!existing) {
      await prisma.customer.create({ data: c });
    }
  }

  console.log("Seed concluído com sucesso.");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
