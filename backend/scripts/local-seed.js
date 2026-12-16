const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

const products = [
  // Existing 10 products — prices updated to INR
  ["Wireless Headphones", "Over-ear Bluetooth wireless headphones", 2499, "https://images.unsplash.com/photo-1505740420928-5e560c06d30e", "Electronics"],
  ["Smart Watch", "Modern smartwatch with fitness tracking", 3999, "https://images.unsplash.com/photo-1523275335684-37898b6baf30", "Electronics"],
  ["Laptop", "Laptop computer for work and entertainment", 54999, "https://images.unsplash.com/photo-1496181133206-80ce9b88a853", "Electronics"],
  ["Running Shoes", "Sports running shoes", 2999, "https://images.unsplash.com/photo-1542291026-7eec264c27ff", "Fashion"],
  ["Backpack", "Everyday travel backpack", 1499, "https://images.unsplash.com/photo-1553062407-98eeb64c6a62", "Accessories"],
  ["Digital Camera", "Digital camera for photography", 42999, "https://images.unsplash.com/photo-1516035069371-29a1b244cc32", "Electronics"],
  ["Sunglasses", "Classic sunglasses", 999, "https://images.unsplash.com/photo-1511499767150-a48a237f0083", "Fashion"],
  ["Coffee Maker", "Home coffee maker", 4999, "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085", "Home"],
  ["Gaming Controller", "Wireless gaming controller", 3999, "https://images.unsplash.com/photo-1592840496694-26d035b52b48", "Gaming"],
  ["Desk Lamp", "Modern desk lamp", 1299, "https://images.unsplash.com/photo-1507473885765-e6ed057f782c", "Home"],

  // 40 new products
  ["Smartphone", "Modern touchscreen smartphone", 18999, "https://images.unsplash.com/photo-1511709268805-7e9042f7c6a0", "Electronics"],
  ["Tablet", "Portable touchscreen tablet", 22999, "https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0", "Electronics"],
  ["Bluetooth Speaker", "Portable Bluetooth speaker", 1999, "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1", "Electronics"],
  ["Mechanical Keyboard", "Mechanical computer keyboard", 3499, "https://images.unsplash.com/photo-1587829741301-dc798b83add3", "Electronics"],
  ["Computer Mouse", "Wireless computer mouse", 899, "https://images.unsplash.com/photo-1527814050087-3793815479db", "Electronics"],
  ["Computer Monitor", "Desktop LED computer monitor", 11999, "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf", "Electronics"],
  ["Power Bank", "Portable mobile power bank", 1499, "https://images.unsplash.com/photo-1609091839311-d5365f9ff1c5", "Electronics"],
  ["Wireless Earbuds", "Compact wireless earbuds", 1799, "https://images.unsplash.com/photo-1606220945770-b5b6c2c55bf1", "Electronics"],
  ["DSLR Camera Lens", "Camera lens for photography", 15999, "https://images.unsplash.com/photo-1617005082133-548c4dd27f35", "Electronics"],
  ["Television", "Large screen smart television", 32999, "https://images.unsplash.com/photo-1593359677879-a4bb92f829d1", "Electronics"],

  ["Men's Casual T-Shirt", "Casual cotton T-shirt", 599, "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab", "Fashion"],
  ["Men's Denim Jacket", "Classic denim jacket", 1999, "https://images.unsplash.com/photo-1523205771623-e0faa4d2813d", "Fashion"],
  ["Women's Handbag", "Everyday women's handbag", 1799, "https://images.unsplash.com/photo-1584917865442-de89df76afd3", "Fashion"],
  ["Women's Dress", "Casual women's dress", 1499, "https://images.unsplash.com/photo-1595777457583-95e059d581b8", "Fashion"],
  ["Formal Shoes", "Men's formal leather shoes", 2499, "https://images.unsplash.com/photo-1614252369475-531eba835eb1", "Fashion"],
  ["Sports T-Shirt", "Lightweight sports T-shirt", 799, "https://images.unsplash.com/photo-1503342217505-b0a15ec3261c", "Sports"],
  ["Baseball Cap", "Casual everyday baseball cap", 499, "https://images.unsplash.com/photo-1588850561407-ed78c282e89b", "Fashion"],
  ["Leather Wallet", "Men's leather wallet", 899, "https://images.unsplash.com/photo-1627123424574-724758594e93", "Accessories"],
  ["Wrist Watch", "Classic analog wrist watch", 2499, "https://images.unsplash.com/photo-1524592094714-0f0654e20314", "Accessories"],
  ["Travel Suitcase", "Hard-shell travel suitcase", 3499, "https://images.unsplash.com/photo-1565026057447-bc90a3dceb87", "Accessories"],

  ["Office Chair", "Ergonomic office chair", 6499, "https://images.unsplash.com/photo-1505843490701-5be5d1b9a0a1", "Furniture"],
  ["Wooden Study Table", "Wooden computer study desk", 5499, "https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd", "Furniture"],
  ["Sofa", "Modern living room sofa", 24999, "https://images.unsplash.com/photo-1555041469-a586c61ea9bc", "Furniture"],
  ["Wall Clock", "Decorative wall clock", 899, "https://images.unsplash.com/photo-1563861826100-9cb868fdbe1c", "Home"],
  ["Bedsheet Set", "Printed cotton bedsheet set", 1299, "https://images.unsplash.com/photo-1631049307264-da0ec9d70304", "Home"],
  ["Water Bottle", "Reusable stainless steel water bottle", 499, "https://images.unsplash.com/photo-1602143407151-7111542de6e8", "Home"],
  ["Dinner Plate Set", "Ceramic dinner plate set", 1499, "https://images.unsplash.com/photo-1603199506016-b9a594b593c0", "Home"],
  ["Cookware Set", "Kitchen cookware set", 2999, "https://images.unsplash.com/photo-1556911220-e15b29be8c8f", "Home"],
  ["Yoga Mat", "Non-slip exercise yoga mat", 799, "https://images.unsplash.com/photo-1592432678016-e910b452f9a2", "Sports"],
  ["Dumbbells", "Home workout dumbbell set", 1299, "https://images.unsplash.com/photo-1583454110551-21f2fa2afe61", "Sports"],

  ["Programming Book", "Programming and software development book", 699, "https://images.unsplash.com/photo-1532012197267-da84d127e765", "Books"],
  ["Notebook Set", "Writing notebooks set", 299, "https://images.unsplash.com/photo-1531346878377-a5be20888e57", "Books"],
  ["Perfume", "Everyday fragrance perfume", 1499, "https://images.unsplash.com/photo-1541643600914-78b084683601", "Beauty"],
  ["Skincare Cream", "Daily skincare moisturizing cream", 499, "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b", "Beauty"],
  ["Makeup Brush Set", "Professional makeup brush set", 799, "https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9", "Beauty"],
  ["Electric Toothbrush", "Rechargeable electric toothbrush", 1999, "https://images.unsplash.com/photo-1559591937-abc1c7c3b6f1", "Beauty"],
  ["Air Fryer", "Electric air fryer for home cooking", 4999, "https://images.unsplash.com/photo-1585515320310-259814833e62", "Home"],
  ["Yoga Blocks", "Pair of foam yoga exercise blocks", 599, "https://images.unsplash.com/photo-1599447292180-45fd84092ef4", "Sports"],
  ["Bluetooth Keyboard", "Compact wireless Bluetooth keyboard", 1499, "https://images.unsplash.com/photo-1587829741301-dc798b83add3", "Electronics"],
  ["Travel Mug", "Insulated reusable stainless steel travel mug", 799, "https://images.unsplash.com/photo-1514228742587-6b1558fcca3d", "Home"]
];

async function main() {
  const categoryMap = {};

  for (const name of [...new Set(products.map(p => p[4]))]) {
    const category = await prisma.category.upsert({
      where: { name },
      update: {},
      create: { name }
    });
    categoryMap[name] = category.id;
  }

  for (let i = 0; i < products.length; i++) {
    const [name, description, price, image, categoryName] = products[i];
    const id = `local-product-${i + 1}`;

    await prisma.product.upsert({
      where: { id },
      update: {
        name,
        description,
        price,
        stockQuantity: 25,
        image,
        categoryId: categoryMap[categoryName]
      },
      create: {
        id,
        name,
        description,
        price,
        stockQuantity: 25,
        image,
        priceId: `local-price-${i + 1}`,
        categoryId: categoryMap[categoryName]
      }
    });

    console.log(`Saved ${i + 1}/50: ${name}`);
  }

  const total = await prisma.product.count();
  console.log(`\nSeed complete. Total products in database: ${total}`);
}

main()
  .catch(error => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
