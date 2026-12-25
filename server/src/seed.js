import bcrypt from 'bcryptjs';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { Category } from './models/Category.js';
import { Product } from './models/Product.js';
import { StockMovement } from './models/StockMovement.js';
import { Supplier } from './models/Supplier.js';
import { User } from './models/User.js';

async function seed() {
  await connectDatabase();

  const existingProducts = await Product.estimatedDocumentCount();
  if (existingProducts > 0) {
    console.log('Database already contains products. Skipping seed.');
    await disconnectDatabase();
    return;
  }

  // 1. Users
  const adminPasswordHash = await bcrypt.hash('Admin123!', 12);
  const staffPasswordHash = await bcrypt.hash('Staff123!', 12);

  const admin =
    (await User.findOne({ email: 'admin@stockflow.local' })) ||
    (await User.create({
      name: 'Elena Vance',
      email: 'admin@stockflow.local',
      passwordHash: adminPasswordHash,
      role: 'admin',
    }));

  const staff =
    (await User.findOne({ email: 'staff@stockflow.local' })) ||
    (await User.create({
      name: 'Marcus Chen',
      email: 'staff@stockflow.local',
      passwordHash: staffPasswordHash,
      role: 'staff',
    }));

  // 2. Categories
  const categoryData = [
    { name: 'Electronics', description: 'Computers, peripherals, networking, and barcode gear.' },
    { name: 'Packaging', description: 'Shipping cartons, mailers, stretch wrap, and labels.' },
    { name: 'Hardware', description: 'Fasteners, shelving brackets, tools, and safety fixtures.' },
    { name: 'Office Supplies', description: 'Everyday stationery, toner cartridges, and desk essentials.' },
    { name: 'Accessories', description: 'Cables, adapters, cases, and warehouse wearable accessories.' },
  ];

  const categories = {};
  for (const data of categoryData) {
    const doc = await Category.findOneAndUpdate(
      { name: data.name },
      { $setOnInsert: data },
      { upsert: true, new: true }
    );
    categories[data.name] = doc._id;
  }

  // 3. Suppliers
  const supplierData = [
    {
      name: 'NorthStar Supply Co.',
      contactPerson: 'Rachel Kim',
      email: 'orders@northstarsupply.example',
      phone: '+1 (555) 234-8890',
      address: '420 Harbor Industrial Pkwy, Seattle, WA',
      notes: 'Primary vendor for electronics and peripherals. Net-30 terms.',
    },
    {
      name: 'Metro Packaging Inc.',
      contactPerson: 'David Alvarez',
      email: 'sales@metropackaging.example',
      phone: '+1 (555) 412-6610',
      address: '890 Freight Line Blvd, Chicago, IL',
      notes: 'Fast bulk delivery for cartons and thermal labels.',
    },
    {
      name: 'Apex Components Ltd.',
      contactPerson: 'Priya Nair',
      email: 'support@apexcomponents.example',
      phone: '+1 (555) 709-3345',
      address: '1750 Commerce Dr, Austin, TX',
      notes: 'Warehouse hardware and industrial tools supplier.',
    },
    {
      name: 'Summit Office Direct',
      contactPerson: 'Tomoko Sato',
      email: 'accounts@summitoffice.example',
      phone: '+1 (555) 890-1204',
      address: '62 Greenway Ave, Denver, CO',
      notes: 'Monthly recurring office supplies distributor.',
    },
  ];

  const suppliers = {};
  for (const data of supplierData) {
    const doc = await Supplier.findOneAndUpdate(
      { name: data.name },
      { $setOnInsert: data },
      { upsert: true, new: true }
    );
    suppliers[data.name] = doc._id;
  }

  // 4. Products
  const productData = [
    {
      sku: 'EL-SCAN-101',
      name: 'Wireless Barcode Scanner',
      description: '2D handheld Bluetooth & USB scanner with charging cradle.',
      category: categories.Electronics,
      supplier: suppliers['NorthStar Supply Co.'],
      costPrice: 52.0,
      sellingPrice: 89.99,
      quantity: 38,
      reorderLevel: 12,
      unit: 'pcs',
    },
    {
      sku: 'EL-PRNT-204',
      name: 'Thermal Shipping Label Printer',
      description: 'High-speed 4x6 direct thermal desktop label printer.',
      category: categories.Electronics,
      supplier: suppliers['NorthStar Supply Co.'],
      costPrice: 118.0,
      sellingPrice: 189.0,
      quantity: 6,
      reorderLevel: 10,
      unit: 'pcs',
    },
    {
      sku: 'PK-BOX-440',
      name: 'Corrugated Box 18x14x10',
      description: 'Heavy-duty single-wall kraft shipping cartons (bundle).',
      category: categories.Packaging,
      supplier: suppliers['Metro Packaging Inc.'],
      costPrice: 1.45,
      sellingPrice: 2.8,
      quantity: 420,
      reorderLevel: 120,
      unit: 'pcs',
    },
    {
      sku: 'PK-LBL-090',
      name: 'Thermal Labels 4x6 (Roll of 500)',
      description: 'Smudge-resistant adhesive shipping labels compatible with Zebra & Munbyn.',
      category: categories.Packaging,
      supplier: suppliers['Metro Packaging Inc.'],
      costPrice: 7.5,
      sellingPrice: 14.99,
      quantity: 14,
      reorderLevel: 25,
      unit: 'rolls',
    },
    {
      sku: 'PK-TAPE-310',
      name: 'Reinforced Kraft Packing Tape',
      description: 'Water-activated fiberglass reinforced carton sealing tape.',
      category: categories.Packaging,
      supplier: suppliers['Metro Packaging Inc.'],
      costPrice: 4.2,
      sellingPrice: 8.5,
      quantity: 0,
      reorderLevel: 30,
      unit: 'rolls',
    },
    {
      sku: 'HW-RACK-510',
      name: 'Steel Pallet Rack Bracket',
      description: 'Powder-coated 4-bolt beam support bracket rated to 1,200 lb.',
      category: categories.Hardware,
      supplier: suppliers['Apex Components Ltd.'],
      costPrice: 11.25,
      sellingPrice: 21.5,
      quantity: 84,
      reorderLevel: 20,
      unit: 'pcs',
    },
    {
      sku: 'HW-GLOV-088',
      name: 'Cut-Resistant Warehouse Gloves',
      description: 'ANSI A4 nitrile-coated grip gloves (Size L).',
      category: categories.Hardware,
      supplier: suppliers['Apex Components Ltd.'],
      costPrice: 4.8,
      sellingPrice: 9.99,
      quantity: 9,
      reorderLevel: 15,
      unit: 'pairs',
    },
    {
      sku: 'HW-KNIF-042',
      name: 'Auto-Retract Safety Utility Knife',
      description: 'Ergonomic box cutter with ceramic safety blade.',
      category: categories.Hardware,
      supplier: suppliers['Apex Components Ltd.'],
      costPrice: 6.4,
      sellingPrice: 13.5,
      quantity: 52,
      reorderLevel: 15,
      unit: 'pcs',
    },
    {
      sku: 'OF-TONR-702',
      name: 'Laser Printer Toner Cartridge (Black)',
      description: 'High-yield 6,000-page replacement black toner cartridge.',
      category: categories['Office Supplies'],
      supplier: suppliers['Summit Office Direct'],
      costPrice: 34.0,
      sellingPrice: 62.0,
      quantity: 0,
      reorderLevel: 6,
      unit: 'pcs',
    },
    {
      sku: 'OF-PAPR-100',
      name: 'Multipurpose Copy Paper (Ream)',
      description: 'Letter size 20 lb bright white paper, 500 sheets.',
      category: categories['Office Supplies'],
      supplier: suppliers['Summit Office Direct'],
      costPrice: 4.5,
      sellingPrice: 8.25,
      quantity: 95,
      reorderLevel: 25,
      unit: 'reams',
    },
    {
      sku: 'AC-CABL-305',
      name: 'USB-C Braided Data Cable 2m',
      description: 'Fast-charge 100W braided cable for handheld terminals.',
      category: categories.Accessories,
      supplier: suppliers['NorthStar Supply Co.'],
      costPrice: 5.9,
      sellingPrice: 14.99,
      quantity: 64,
      reorderLevel: 20,
      unit: 'pcs',
    },
    {
      sku: 'AC-DOCK-119',
      name: 'Tablet Mounting Arm (Clamp)',
      description: 'Articulating aluminum clamp mount for packing station tablets.',
      category: categories.Accessories,
      supplier: suppliers['NorthStar Supply Co.'],
      costPrice: 28.0,
      sellingPrice: 54.0,
      quantity: 4,
      reorderLevel: 8,
      unit: 'pcs',
    },
  ];

  const createdProducts = await Product.insertMany(productData);
  const bySku = new Map(createdProducts.map((p) => [p.sku, p]));

  // 5. Realistic movement history over the last 13 days
  const daysAgo = (n, hour = 10) => {
    const d = new Date();
    d.setUTCHours(hour, 15, 0, 0);
    d.setUTCDate(d.getUTCDate() - n);
    return d;
  };

  const sampleMovements = [
    { sku: 'PK-BOX-440', movementType: 'in', quantity: 250, quantityChange: 250, previousQuantity: 220, resultingQuantity: 470, reason: 'PO restock from Metro Packaging', reference: 'PO-2026-412', user: admin._id, timestamp: daysAgo(12, 9) },
    { sku: 'EL-SCAN-101', movementType: 'in', quantity: 20, quantityChange: 20, previousQuantity: 24, resultingQuantity: 44, reason: 'Quarterly replenishment', reference: 'PO-2026-415', user: admin._id, timestamp: daysAgo(11, 14) },
    { sku: 'PK-BOX-440', movementType: 'out', quantity: 50, quantityChange: -50, previousQuantity: 470, resultingQuantity: 420, reason: 'Customer fulfillment batch', reference: 'SO-8831', user: staff._id, timestamp: daysAgo(10, 11) },
    { sku: 'OF-PAPR-100', movementType: 'in', quantity: 60, quantityChange: 60, previousQuantity: 45, resultingQuantity: 105, reason: 'Monthly office supply drop', reference: 'PO-2026-418', user: staff._id, timestamp: daysAgo(9, 13) },
    { sku: 'EL-PRNT-204', movementType: 'out', quantity: 4, quantityChange: -4, previousQuantity: 10, resultingQuantity: 6, reason: 'Dispatched to East hub', reference: 'TR-1042', user: staff._id, timestamp: daysAgo(8, 10) },
    { sku: 'PK-TAPE-310', movementType: 'out', quantity: 18, quantityChange: -18, previousQuantity: 18, resultingQuantity: 0, reason: 'Peak dispatch consumption', reference: 'SO-8894', user: staff._id, timestamp: daysAgo(7, 16) },
    { sku: 'HW-RACK-510', movementType: 'in', quantity: 40, quantityChange: 40, previousQuantity: 44, resultingQuantity: 84, reason: 'Warehouse expansion stock', reference: 'PO-2026-429', user: admin._id, timestamp: daysAgo(6, 8) },
    { sku: 'EL-SCAN-101', movementType: 'out', quantity: 8, quantityChange: -8, previousQuantity: 44, resultingQuantity: 36, reason: 'Retail order shipment', reference: 'SO-8920', user: staff._id, timestamp: daysAgo(5, 12) },
    { sku: 'EL-SCAN-101', movementType: 'return', quantity: 2, quantityChange: 2, previousQuantity: 36, resultingQuantity: 38, reason: 'Unopened customer return', reference: 'RMA-312', user: staff._id, timestamp: daysAgo(4, 15) },
    { sku: 'OF-TONR-702', movementType: 'out', quantity: 3, quantityChange: -3, previousQuantity: 3, resultingQuantity: 0, reason: 'Back-office printer replacement', reference: 'INT-044', user: staff._id, timestamp: daysAgo(3, 9) },
    { sku: 'PK-LBL-090', movementType: 'damaged', quantity: 4, quantityChange: -4, previousQuantity: 18, resultingQuantity: 14, reason: 'Water damage near loading bay', reference: 'DMG-119', user: admin._id, timestamp: daysAgo(2, 14) },
    { sku: 'OF-PAPR-100', movementType: 'out', quantity: 10, quantityChange: -10, previousQuantity: 105, resultingQuantity: 95, reason: 'Department supply issue', reference: 'INT-051', user: staff._id, timestamp: daysAgo(1, 11) },
    { sku: 'AC-CABL-305', movementType: 'in', quantity: 30, quantityChange: 30, previousQuantity: 34, resultingQuantity: 64, reason: 'Vendor shipment received', reference: 'PO-2026-441', user: admin._id, timestamp: daysAgo(1, 16) },
    { sku: 'HW-GLOV-088', movementType: 'transfer', quantity: 6, quantityChange: -6, previousQuantity: 15, resultingQuantity: 9, reason: 'Transferred to Annex B', reference: 'TR-1077', user: staff._id, timestamp: daysAgo(0, 8) },
    { sku: 'AC-DOCK-119', movementType: 'adjustment', quantity: 1, quantityChange: -1, previousQuantity: 5, resultingQuantity: 4, reason: 'Cycle count correction', reference: 'CC-2026-Q4', user: admin._id, timestamp: daysAgo(0, 11) },
  ];

  await StockMovement.insertMany(
    sampleMovements.map(({ sku, ...rest }) => ({
      ...rest,
      product: bySku.get(sku)._id,
    }))
  );

  console.log('Seed completed successfully.');
  console.log('Admin login: admin@stockflow.local / Admin123!');
  console.log('Staff login: staff@stockflow.local / Staff123!');

  await disconnectDatabase();
}

seed().catch(async (err) => {
  console.error('Seed failed:', err);
  await disconnectDatabase();
  process.exit(1);
});
