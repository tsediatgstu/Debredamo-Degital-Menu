import "dotenv/config";
import express from "express";
import cors from "cors";
import pg from "pg";

const { Pool } = pg;
const PORT = process.env.PORT || 5000;
const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.error("Missing DATABASE_URL in server/.env");
  process.exit(1);
}

const isLocalDb =
  connectionString.includes("localhost") || connectionString.includes("127.0.0.1");

const pool = new Pool({
  connectionString,
  ssl: isLocalDb ? false : { rejectUnauthorized: true },
});

const DEFAULT_CATEGORIES = [
  "VIP Bar & Drinks",
  "Room Dining",
  "Traditional Specials",
  "Main Dish",
  "Beverages",
];

const DEFAULT_ITEMS = [
  {
    name: "Gold Reserve Lounge Pour",
    category: "VIP Bar & Drinks",
    venues: ["vip-bar"],
    price: 890,
    available: true,
    description: "Chilled reserve drink served with spiced bar nibbles.",
  },
  {
    name: "Midnight Club Sandwich & Fries",
    category: "Room Dining",
    venues: ["room", "restaurant"],
    price: 320,
    available: true,
    description: "Toasted triple-decker club with crisp golden fries.",
  },
  {
    name: "Debredamo Royal Beyaynet",
    category: "Traditional Specials",
    venues: ["restaurant", "room"],
    price: 450,
    available: true,
    description: "Chef assortment of slow-simmered dishes and fresh injera.",
  },
  {
    name: "Ethiopian Macchiato",
    category: "Beverages",
    venues: ["vip-bar", "room", "restaurant"],
    price: 110,
    available: true,
    description: "Single-origin highland espresso layered with steamed milk.",
  },
];

const DEFAULT_ORDERS = [
  {
    orderCode: "ORD-1001",
    venue: "room",
    venueLabel: "In-Room Dining & Service",
    tableLabel: "Room 304",
    locationLabel: "Room 304",
    locationType: "Room Service",
    sourceType: "room",
    items: [{ name: "Midnight Club Sandwich & Fries", price: 320, qty: 2 }],
    totalPrice: 640,
    note: "Extra ketchup please",
    guestNote: "Extra ketchup please",
    status: "pending",
    time: "12:15 PM",
  },
];

function serializeItem(row) {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    venues: Array.isArray(row.venues) ? row.venues : [],
    price: Number(row.price),
    available: Boolean(row.available),
    description: row.description || "",
  };
}

function serializeOrder(row) {
  return {
    id: row.order_code,
    venue: row.venue,
    venueLabel: row.venue_label,
    tableLabel: row.table_label,
    locationLabel: row.location_label,
    locationType: row.location_type,
    sourceType: row.source_type,
    items: Array.isArray(row.items) ? row.items : [],
    totalPrice: Number(row.total_price ?? 0),
    note: row.note || "",
    guestNote: row.guest_note || "",
    rejectReason: row.reject_reason || "",
    handledBy: row.handled_by || null,
    status: row.status || "pending",
    time: row.order_time || "",
  };
}

function serializeNotif(row) {
  return {
    id: row.notif_code,
    orderId: row.order_id || null,
    title: row.title,
    message: row.message || "",
    targets: Array.isArray(row.targets) ? row.targets : ["Admin", "Waiter", "Kitchen"],
    read: Boolean(row.is_read),
    time: row.notif_time || "",
  };
}

async function initSchemaAndSeed() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS categories (
      id SERIAL PRIMARY KEY,
      name VARCHAR(120) NOT NULL UNIQUE,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS menu_items (
      id SERIAL PRIMARY KEY,
      name VARCHAR(180) NOT NULL,
      category VARCHAR(120) NOT NULL,
      venues JSONB NOT NULL DEFAULT '["room","vip-bar","restaurant"]'::jsonb,
      price NUMERIC(10, 2) NOT NULL DEFAULT 0,
      available BOOLEAN NOT NULL DEFAULT TRUE,
      description TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS orders (
      id SERIAL PRIMARY KEY,
      order_code VARCHAR(60) NOT NULL UNIQUE,
      venue VARCHAR(60) NOT NULL DEFAULT 'restaurant',
      venue_label VARCHAR(120) NOT NULL DEFAULT 'Restaurant',
      table_label VARCHAR(120) NOT NULL DEFAULT 'Table 01',
      location_label VARCHAR(120) NOT NULL DEFAULT 'Table 01',
      location_type VARCHAR(120) NOT NULL DEFAULT 'Restaurant',
      source_type VARCHAR(40) NOT NULL DEFAULT 'table',
      items JSONB NOT NULL DEFAULT '[]'::jsonb,
      total_price NUMERIC(10, 2) NOT NULL DEFAULT 0,
      note TEXT NOT NULL DEFAULT '',
      guest_note TEXT NOT NULL DEFAULT '',
      reject_reason TEXT NOT NULL DEFAULT '',
      handled_by VARCHAR(120),
      status VARCHAR(40) NOT NULL DEFAULT 'pending',
      order_time VARCHAR(40) NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id SERIAL PRIMARY KEY,
      notif_code VARCHAR(80) NOT NULL UNIQUE,
      order_id VARCHAR(60),
      title VARCHAR(200) NOT NULL,
      message TEXT NOT NULL DEFAULT '',
      targets JSONB NOT NULL DEFAULT '["Admin","Waiter","Kitchen"]'::jsonb,
      is_read BOOLEAN NOT NULL DEFAULT FALSE,
      notif_time VARCHAR(40) NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `);

  const { rows: catRows } = await pool.query("SELECT COUNT(*)::int AS count FROM categories");
  if (catRows[0].count === 0) {
    for (const name of DEFAULT_CATEGORIES) {
      await pool.query(
        "INSERT INTO categories (name) VALUES ($1) ON CONFLICT (name) DO NOTHING",
        [name]
      );
    }
  }

  const { rows: itemRows } = await pool.query("SELECT COUNT(*)::int AS count FROM menu_items");
  if (itemRows[0].count === 0) {
    for (const item of DEFAULT_ITEMS) {
      await pool.query(
        `INSERT INTO menu_items (name, category, venues, price, available, description)
         VALUES ($1, $2, $3::jsonb, $4, $5, $6)`,
        [
          item.name,
          item.category,
          JSON.stringify(item.venues),
          item.price,
          item.available,
          item.description,
        ]
      );
    }
  }

  const { rows: orderRows } = await pool.query("SELECT COUNT(*)::int AS count FROM orders");
  if (orderRows[0].count === 0) {
    for (const o of DEFAULT_ORDERS) {
      await pool.query(
        `INSERT INTO orders (
           order_code, venue, venue_label, table_label, location_label,
           location_type, source_type, items, total_price, note, guest_note,
           status, order_time
         ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9,$10,$11,$12,$13)
         ON CONFLICT (order_code) DO NOTHING`,
        [
          o.orderCode,
          o.venue,
          o.venueLabel,
          o.tableLabel,
          o.locationLabel,
          o.locationType,
          o.sourceType,
          JSON.stringify(o.items),
          o.totalPrice,
          o.note,
          o.guestNote,
          o.status,
          o.time,
        ]
      );
    }
  }
}

const app = express();
app.use(cors());
app.use(express.json());

const sseClients = new Set();

function pushLiveEvent(eventPayload) {
  const encoded = `data: ${JSON.stringify(eventPayload)}\n\n`;
  for (const res of sseClients) {
    res.write(encoded);
  }
}

app.get("/api/events", (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders?.();

  res.write(`data: ${JSON.stringify({ type: "CONNECTED" })}\n\n`);
  sseClients.add(res);

  req.on("close", () => {
    sseClients.delete(res);
  });
});

// Categories
app.get("/api/categories", async (_req, res, next) => {
  try {
    const { rows } = await pool.query("SELECT name FROM categories ORDER BY id ASC");
    res.json(rows.map((r) => r.name));
  } catch (err) {
    next(err);
  }
});

app.post("/api/categories", async (req, res, next) => {
  try {
    const name = String(req.body?.name || "").trim();
    if (!name) return res.status(400).json({ error: "Category name required" });

    await pool.query(
      "INSERT INTO categories (name) VALUES ($1) ON CONFLICT (name) DO NOTHING",
      [name]
    );
    const { rows } = await pool.query("SELECT name FROM categories ORDER BY id ASC");
    const categories = rows.map((r) => r.name);
    pushLiveEvent({ type: "CATALOG_UPDATED", categories });
    res.status(201).json(categories);
  } catch (err) {
    next(err);
  }
});

// Menu Items
app.get("/api/menu-items", async (_req, res, next) => {
  try {
    const { rows } = await pool.query("SELECT * FROM menu_items ORDER BY id DESC");
    res.json(rows.map(serializeItem));
  } catch (err) {
    next(err);
  }
});

app.post("/api/menu-items", async (req, res, next) => {
  try {
    const { name, category, price, available = true, description = "", venues } =
      req.body || {};
    if (!name || price === undefined) {
      return res.status(400).json({ error: "Name and price are required" });
    }

    const { rows } = await pool.query(
      `INSERT INTO menu_items (name, category, venues, price, available, description)
       VALUES ($1, $2, $3::jsonb, $4, $5, $6)
       RETURNING *`,
      [
        String(name).trim(),
        String(category || "Restaurant Dishes").trim(),
        JSON.stringify(
          Array.isArray(venues) && venues.length > 0
            ? venues
            : ["room", "vip-bar", "restaurant"]
        ),
        Number(price),
        Boolean(available),
        String(description).trim(),
      ]
    );

    const created = serializeItem(rows[0]);
    const { rows: allRows } = await pool.query("SELECT * FROM menu_items ORDER BY id DESC");
    pushLiveEvent({
      type: "CATALOG_UPDATED",
      menuItems: allRows.map(serializeItem),
    });
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

app.patch("/api/menu-items/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      return res.status(400).json({ error: "Invalid menu item id" });
    }

    const { rows: existingRows } = await pool.query(
      "SELECT * FROM menu_items WHERE id = $1",
      [id]
    );
    if (existingRows.length === 0) {
      return res.status(404).json({ error: "Item not found" });
    }

    const current = existingRows[0];
    const nextName =
      req.body?.name !== undefined ? String(req.body.name).trim() : current.name;
    const nextCategory =
      req.body?.category !== undefined
        ? String(req.body.category).trim()
        : current.category;
    const nextVenues = Array.isArray(req.body?.venues)
      ? req.body.venues
      : current.venues;
    const nextPrice =
      req.body?.price !== undefined ? Number(req.body.price) : Number(current.price);
    const nextAvailable =
      req.body?.available !== undefined
        ? Boolean(req.body.available)
        : Boolean(current.available);
    const nextDescription =
      req.body?.description !== undefined
        ? String(req.body.description).trim()
        : current.description;

    const { rows } = await pool.query(
      `UPDATE menu_items
       SET name = $1, category = $2, venues = $3::jsonb, price = $4, available = $5, description = $6
       WHERE id = $7
       RETURNING *`,
      [
        nextName,
        nextCategory,
        JSON.stringify(nextVenues),
        nextPrice,
        nextAvailable,
        nextDescription,
        id,
      ]
    );

    const updated = serializeItem(rows[0]);
    const { rows: allRows } = await pool.query("SELECT * FROM menu_items ORDER BY id DESC");
    pushLiveEvent({
      type: "CATALOG_UPDATED",
      menuItems: allRows.map(serializeItem),
    });
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

app.delete("/api/menu-items/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      return res.status(400).json({ error: "Invalid menu item id" });
    }
    await pool.query("DELETE FROM menu_items WHERE id = $1", [id]);
    const { rows: allRows } = await pool.query("SELECT * FROM menu_items ORDER BY id DESC");
    pushLiveEvent({
      type: "CATALOG_UPDATED",
      menuItems: allRows.map(serializeItem),
    });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// Orders
app.get("/api/orders", async (_req, res, next) => {
  try {
    const { rows } = await pool.query("SELECT * FROM orders ORDER BY id DESC");
    res.json(rows.map(serializeOrder));
  } catch (err) {
    next(err);
  }
});

app.post("/api/orders/qr", async (req, res, next) => {
  try {
    const incomingOrder = req.body?.order || req.body || {};
    const computedTotal =
      typeof incomingOrder.totalPrice === "number"
        ? incomingOrder.totalPrice
        : (incomingOrder.items || []).reduce(
            (sum, i) => sum + Number(i.price || 0) * Number(i.qty || 1),
            0
          );

    const orderCode = String(
      incomingOrder.id ||
        incomingOrder.orderCode ||
        `ORD-${Math.floor(1050 + Math.random() * 8900)}`
    );
    const venue = incomingOrder.venue || "restaurant";
    const venueLabel =
      incomingOrder.venueLabel || incomingOrder.locationType || "Restaurant";
    const tableLabel =
      incomingOrder.tableLabel || incomingOrder.locationLabel || "Table 01";
    const time =
      incomingOrder.time ||
      new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

    const { rows: orderRows } = await pool.query(
      `INSERT INTO orders (
         order_code, venue, venue_label, table_label, location_label,
         location_type, source_type, items, total_price, note, guest_note,
         status, order_time
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9,$10,$11,$12,$13)
       ON CONFLICT (order_code) DO UPDATE SET order_code = EXCLUDED.order_code
       RETURNING *`,
      [
        orderCode,
        venue,
        venueLabel,
        tableLabel,
        incomingOrder.locationLabel || tableLabel,
        incomingOrder.locationType || venueLabel,
        incomingOrder.sourceType || "table",
        JSON.stringify(Array.isArray(incomingOrder.items) ? incomingOrder.items : []),
        computedTotal,
        incomingOrder.note ?? incomingOrder.guestNote ?? "",
        incomingOrder.guestNote ?? incomingOrder.note ?? "",
        incomingOrder.status || "pending",
        time,
      ]
    );

    const rawNotif = req.body?.notification || {};
    const notifCode = String(rawNotif.id || `NTF-${Date.now()}`);
    const defaultMessage = (orderRows[0].items || [])
      .map((i) => `${i.qty || 1}x ${i.name}`)
      .join(", ");

    const { rows: notifRows } = await pool.query(
      `INSERT INTO notifications (
         notif_code, order_id, title, message, targets, is_read, notif_time
       ) VALUES ($1,$2,$3,$4,$5::jsonb,FALSE,$6)
       ON CONFLICT (notif_code) DO UPDATE SET notif_code = EXCLUDED.notif_code
       RETURNING *`,
      [
        notifCode,
        orderCode,
        rawNotif.title || `${venueLabel} QR Order · ${tableLabel}`,
        rawNotif.message || defaultMessage,
        JSON.stringify(
          Array.isArray(rawNotif.targets) && rawNotif.targets.length > 0
            ? rawNotif.targets
            : venue === "room"
            ? ["Admin", "Reception", "Waiter", "Kitchen"]
            : ["Admin", "Waiter", "Kitchen"]
        ),
        rawNotif.time || time,
      ]
    );

    const order = serializeOrder(orderRows[0]);
    const notification = serializeNotif(notifRows[0]);

    pushLiveEvent({ type: "NEW_QR_ORDER", order, notification });
    res.status(201).json({ order, notification });
  } catch (err) {
    next(err);
  }
});

app.patch("/api/orders/:id/decision", async (req, res, next) => {
  try {
    const { status, actorName = "Staff", rejectReason = "" } = req.body || {};
    const { rows } = await pool.query(
      `UPDATE orders
       SET status = COALESCE($1, status),
           handled_by = $2,
           reject_reason = $3
       WHERE order_code = $4
       RETURNING *`,
      [status || null, actorName, rejectReason, req.params.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: "Order not found" });
    }

    const order = serializeOrder(rows[0]);
    pushLiveEvent({
      type: "ORDER_DECISION",
      orderId: order.id,
      status: order.status,
      actorName,
      rejectReason,
      order,
    });

    res.json(order);
  } catch (err) {
    next(err);
  }
});

// Notifications
app.get("/api/notifications", async (_req, res, next) => {
  try {
    const { rows } = await pool.query("SELECT * FROM notifications ORDER BY id DESC");
    res.json(rows.map(serializeNotif));
  } catch (err) {
    next(err);
  }
});

app.post("/api/notifications", async (req, res, next) => {
  try {
    const notifCode = String(req.body?.id || `NTF-${Date.now()}`);
    const { rows } = await pool.query(
      `INSERT INTO notifications (
         notif_code, order_id, title, message, targets, is_read, notif_time
       ) VALUES ($1,$2,$3,$4,$5::jsonb,FALSE,$6)
       RETURNING *`,
      [
        notifCode,
        req.body?.orderId || null,
        String(req.body?.title || "Guest Alert").trim(),
        String(req.body?.message || ""),
        JSON.stringify(
          Array.isArray(req.body?.targets) && req.body.targets.length > 0
            ? req.body.targets
            : ["Admin", "Waiter"]
        ),
        req.body?.time ||
          new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      ]
    );

    const notification = serializeNotif(rows[0]);
    pushLiveEvent({ type: "SERVICE_REQUEST", notification });
    res.status(201).json(notification);
  } catch (err) {
    next(err);
  }
});

app.patch("/api/notifications/read-all", async (_req, res, next) => {
  try {
    await pool.query("UPDATE notifications SET is_read = TRUE WHERE is_read = FALSE");
    const { rows } = await pool.query("SELECT * FROM notifications ORDER BY id DESC");
    res.json(rows.map(serializeNotif));
  } catch (err) {
    next(err);
  }
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: err.message || "Internal Server Error" });
});

async function startServer() {
  await initSchemaAndSeed();
  app.listen(PORT, () => {
    console.log(`Debredamo API connected to PostgreSQL on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
