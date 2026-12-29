import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

export type ProductImage = { lg: string; sm: string };

const at = (name: string) => timestamp(name, { withTimezone: true });

export const products = pgTable(
  "products",
  {
    id: serial().primaryKey(),
    slug: text().notNull().unique(),
    name: text().notNull(),
    brand: text().notNull(),
    /** Bike models this tank fits, e.g. ["Pulsar 150", "Pulsar 180"] */
    models: jsonb().$type<string[]>().notNull().default([]),
    color: text().notNull().default(""),
    price: integer().notNull(),
    comparePrice: integer("compare_price"),
    stock: integer().notNull().default(0),
    description: text().notNull().default(""),
    images: jsonb().$type<ProductImage[]>().notNull().default([]),
    isActive: boolean("is_active").notNull().default(true),
    isDemo: boolean("is_demo").notNull().default(false),
    createdAt: at("created_at").notNull().defaultNow(),
    updatedAt: at("updated_at").notNull().defaultNow(),
  },
  (t) => [index("products_active_idx").on(t.isActive, t.brand)],
);

export const orders = pgTable(
  "orders",
  {
    id: serial().primaryKey(),
    code: text().unique(),
    /** Unguessable link to the customer's own order page */
    token: uuid().notNull().defaultRandom().unique(),
    /** One per checkout attempt, so a double tap makes one order */
    requestId: uuid("request_id").notNull().unique(),
    customerName: text("customer_name").notNull(),
    phone: text().notNull(),
    district: text().notNull(),
    address: text().notNull(),
    note: text().notNull().default(""),
    subtotal: integer().notNull(),
    deliveryCharge: integer("delivery_charge").notNull(),
    discount: integer().notNull().default(0),
    advance: integer().notNull().default(0),
    total: integer().notNull(),
    status: text().notNull().default("pending"),
    adminNote: text("admin_note").notNull().default(""),
    courier: text(),
    consignmentId: text("consignment_id"),
    trackingCode: text("tracking_code"),
    courierStatus: text("courier_status"),
    /** Set while a courier booking is in flight, so it is never booked twice */
    courierLockAt: at("courier_lock_at"),
    shippedAt: at("shipped_at"),
    createdAt: at("created_at").notNull().defaultNow(),
    updatedAt: at("updated_at").notNull().defaultNow(),
  },
  (t) => [
    index("orders_status_idx").on(t.status, t.createdAt),
    index("orders_phone_idx").on(t.phone),
  ],
);

export const orderItems = pgTable(
  "order_items",
  {
    id: serial().primaryKey(),
    orderId: integer("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    productId: integer("product_id").references(() => products.id, {
      onDelete: "set null",
    }),
    name: text().notNull(),
    color: text().notNull().default(""),
    image: text(),
    price: integer().notNull(),
    qty: integer().notNull(),
  },
  (t) => [index("order_items_order_idx").on(t.orderId)],
);

export const orderEvents = pgTable(
  "order_events",
  {
    id: serial().primaryKey(),
    orderId: integer("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    text: text().notNull(),
    createdAt: at("created_at").notNull().defaultNow(),
  },
  (t) => [index("order_events_order_idx").on(t.orderId)],
);

/** A customer did not find their tank and wrote down what they need */
export const customRequests = pgTable(
  "custom_requests",
  {
    id: serial().primaryKey(),
    /** One per form, so a double tap makes one request. The order made from it reuses this id. */
    requestId: uuid("request_id").notNull().unique(),
    bike: text().notNull(),
    details: text().notNull().default(""),
    customerName: text("customer_name").notNull(),
    phone: text().notNull(),
    status: text().$type<"new" | "ordered" | "closed">().notNull().default("new"),
    orderId: integer("order_id").references(() => orders.id, { onDelete: "set null" }),
    createdAt: at("created_at").notNull().defaultNow(),
  },
  (t) => [index("custom_requests_status_idx").on(t.status, t.id)],
);

export const settings = pgTable("settings", {
  key: text().primaryKey(),
  value: jsonb().$type<unknown>().notNull(),
});

export const rateLimits = pgTable("rate_limits", {
  key: text().primaryKey(),
  count: integer().notNull(),
  resetAt: at("reset_at").notNull(),
});

export type Product = typeof products.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type OrderItem = typeof orderItems.$inferSelect;
export type CustomRequest = typeof customRequests.$inferSelect;
export type OrderEvent = typeof orderEvents.$inferSelect;
