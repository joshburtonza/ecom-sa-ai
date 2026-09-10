import { sqliteTable, text, integer, index } from 'drizzle-orm/sqlite-core';
export const paymentOrders = sqliteTable('esa_payment_orders', {
  id: text('id').primaryKey(), owner: text('owner').notNull(), product: text('product').notNull(),
  email: text('email').notNull(), amount: integer('amount').notNull(), mode: text('mode').notNull(),
  session: text('session'), termsVersion: text('terms_version').notNull(), acceptedAt: integer('accepted_at').notNull(),
  createdAt: integer('created_at').notNull(), state: text('state').notNull(), requestJson: text('request_json').notNull(),
  checkoutId: text('checkout_id').unique(), redirectUrl: text('redirect_url'), paymentId: text('payment_id').unique(),
  paidAt: integer('paid_at'), fulfilment: text('fulfilment').notNull(),
  buyerName: text('buyer_name'), whatsapp: text('whatsapp'), memberSyncedAt: integer('member_synced_at'),
}, table => [index('esa_orders_owner_created').on(table.owner, table.createdAt)]);
export const paymentEvents = sqliteTable('esa_payment_events', {
  id: text('id').primaryKey(), orderId: text('order_id').notNull().references(() => paymentOrders.id),
  receivedAt: integer('received_at').notNull(),
});
export const paymentConfiguration = sqliteTable('esa_payment_configuration', {
  mode: text('mode').primaryKey(), state: text('state').notNull(),
  attempt: text('attempt').notNull(), encryptedSecret: text('encrypted_secret'),
  webhookId: text('webhook_id'), createdAt: integer('created_at').notNull(),
});
