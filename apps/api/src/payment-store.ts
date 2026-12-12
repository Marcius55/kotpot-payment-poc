import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";

export type PaymentStatus =
  | "not_started"
  | "pending"
  | "paid"
  | "failed"
  | "refunded"
  | "released";

export type PaymentRecord = {
  paymentAttemptId: string;
  sessionId: string;
  guestId: string;
  status: "pending" | "paid" | "failed";
  checkoutSessionId?: string;
  paymentIntentId?: string;
  chargeId?: string;
  refundId?: string;
  transferId?: string;
};

export type HostRecord = {
  hostId: string;
  email: string;
  stripeAccountId: string;
  detailsSubmitted: boolean;
  payoutsEnabled: boolean;
  transfersStatus: string;
};

type PendingPayment = {
  paymentAttemptId: string;
  sessionId: string;
  guestId: string;
  checkoutSessionId: string;
};

type StripeEventUpdate = {
  eventId: string;
  eventType: string;
  paymentAttemptId?: string;
  checkoutSessionId?: string;
  paymentIntentId?: string;
  status?: Exclude<PaymentStatus, "not_started" | "pending">;
};

export class PaymentStore {
  private readonly database: DatabaseSync;

  constructor(filename: string) {
    if (filename !== ":memory:") {
      mkdirSync(dirname(filename), { recursive: true });
    }

    this.database = new DatabaseSync(filename);
    this.database.exec(`
      PRAGMA journal_mode = WAL;

      CREATE TABLE IF NOT EXISTS payments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        payment_attempt_id TEXT NOT NULL UNIQUE,
        session_id TEXT NOT NULL,
        guest_id TEXT NOT NULL,
        status TEXT NOT NULL CHECK (status IN ('pending', 'paid', 'failed')),
        checkout_session_id TEXT UNIQUE,
        payment_intent_id TEXT,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS processed_stripe_events (
        event_id TEXT PRIMARY KEY,
        event_type TEXT NOT NULL,
        processed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS hosts (
        host_id TEXT PRIMARY KEY,
        email TEXT NOT NULL,
        stripe_account_id TEXT NOT NULL UNIQUE,
        details_submitted INTEGER NOT NULL DEFAULT 0,
        payouts_enabled INTEGER NOT NULL DEFAULT 0,
        transfers_status TEXT NOT NULL DEFAULT 'inactive',
        updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    this.ensureColumn("payments", "charge_id", "TEXT");
    this.ensureColumn("payments", "refund_id", "TEXT");
    this.ensureColumn("payments", "transfer_id", "TEXT");
  }

  private ensureColumn(table: string, column: string, definition: string) {
    const columns = this.database.prepare(`PRAGMA table_info(${table})`).all() as
      Array<{ name: string }>;

    if (!columns.some((existing) => existing.name === column)) {
      this.database.exec(
        `ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`,
      );
    }
  }

  createPendingPayment(payment: PendingPayment) {
    this.database
      .prepare(
        `
          INSERT INTO payments (
            payment_attempt_id,
            session_id,
            guest_id,
            status,
            checkout_session_id
          ) VALUES (?, ?, ?, 'pending', ?)
          ON CONFLICT(payment_attempt_id) DO UPDATE SET
            checkout_session_id = excluded.checkout_session_id,
            updated_at = CURRENT_TIMESTAMP
          WHERE payments.status != 'paid'
        `,
      )
      .run(
        payment.paymentAttemptId,
        payment.sessionId,
        payment.guestId,
        payment.checkoutSessionId,
      );
  }

  getLatestStatus(sessionId: string): PaymentStatus {
    const row = this.database
      .prepare(
        `
          SELECT status, refund_id, transfer_id
          FROM payments
          WHERE session_id = ?
          ORDER BY id DESC
          LIMIT 1
        `,
      )
      .get(sessionId) as
      | {
          status: "pending" | "paid" | "failed";
          refund_id?: string;
          transfer_id?: string;
        }
      | undefined;

    if (!row) return "not_started";
    if (row.refund_id) return "refunded";
    if (row.transfer_id) return "released";
    return row.status;
  }

  getLatestPaidPayment(sessionId: string): PaymentRecord | undefined {
    const row = this.database
      .prepare(
        `
          SELECT
            payment_attempt_id,
            session_id,
            guest_id,
            status,
            checkout_session_id,
            payment_intent_id,
            charge_id,
            refund_id,
            transfer_id
          FROM payments
          WHERE session_id = ? AND status = 'paid'
          ORDER BY id DESC
          LIMIT 1
        `,
      )
      .get(sessionId) as
      | {
          payment_attempt_id: string;
          session_id: string;
          guest_id: string;
          status: "paid";
          checkout_session_id?: string;
          payment_intent_id?: string;
          charge_id?: string;
          refund_id?: string;
          transfer_id?: string;
        }
      | undefined;

    if (!row) return undefined;

    return {
      paymentAttemptId: row.payment_attempt_id,
      sessionId: row.session_id,
      guestId: row.guest_id,
      status: row.status,
      checkoutSessionId: row.checkout_session_id,
      paymentIntentId: row.payment_intent_id,
      chargeId: row.charge_id,
      refundId: row.refund_id,
      transferId: row.transfer_id,
    };
  }

  markRefunded(paymentAttemptId: string, chargeId: string, refundId: string) {
    this.database
      .prepare(
        `
          UPDATE payments
          SET charge_id = ?, refund_id = ?, updated_at = CURRENT_TIMESTAMP
          WHERE payment_attempt_id = ?
        `,
      )
      .run(chargeId, refundId, paymentAttemptId);
  }

  markReleased(paymentAttemptId: string, chargeId: string, transferId: string) {
    this.database
      .prepare(
        `
          UPDATE payments
          SET charge_id = ?, transfer_id = ?, updated_at = CURRENT_TIMESTAMP
          WHERE payment_attempt_id = ?
        `,
      )
      .run(chargeId, transferId, paymentAttemptId);
  }

  processStripeEvent(update: StripeEventUpdate) {
    this.database.exec("BEGIN IMMEDIATE");

    try {
      const existing = this.database
        .prepare(
          "SELECT event_id FROM processed_stripe_events WHERE event_id = ?",
        )
        .get(update.eventId);

      if (existing) {
        this.database.exec("ROLLBACK");
        return { duplicate: true };
      }

      this.database
        .prepare(
          `
            INSERT INTO processed_stripe_events (event_id, event_type)
            VALUES (?, ?)
          `,
        )
        .run(update.eventId, update.eventType);

      if (update.paymentAttemptId && update.status) {
        this.database
          .prepare(
            `
              UPDATE payments
              SET
                status = ?,
                checkout_session_id = COALESCE(?, checkout_session_id),
                payment_intent_id = COALESCE(?, payment_intent_id),
                updated_at = CURRENT_TIMESTAMP
              WHERE payment_attempt_id = ?
            `,
          )
          .run(
            update.status,
            update.checkoutSessionId ?? null,
            update.paymentIntentId ?? null,
            update.paymentAttemptId,
          );
      }

      this.database.exec("COMMIT");
      return { duplicate: false };
    } catch (error) {
      this.database.exec("ROLLBACK");
      throw error;
    }
  }

  getHost(hostId: string): HostRecord | undefined {
    const row = this.database
      .prepare(
        `
          SELECT
            host_id,
            email,
            stripe_account_id,
            details_submitted,
            payouts_enabled,
            transfers_status
          FROM hosts
          WHERE host_id = ?
        `,
      )
      .get(hostId) as
      | {
          host_id: string;
          email: string;
          stripe_account_id: string;
          details_submitted: number;
          payouts_enabled: number;
          transfers_status: string;
        }
      | undefined;

    if (!row) return undefined;

    return {
      hostId: row.host_id,
      email: row.email,
      stripeAccountId: row.stripe_account_id,
      detailsSubmitted: Boolean(row.details_submitted),
      payoutsEnabled: Boolean(row.payouts_enabled),
      transfersStatus: row.transfers_status,
    };
  }

  saveHost(host: HostRecord) {
    this.database
      .prepare(
        `
          INSERT INTO hosts (
            host_id,
            email,
            stripe_account_id,
            details_submitted,
            payouts_enabled,
            transfers_status
          ) VALUES (?, ?, ?, ?, ?, ?)
          ON CONFLICT(host_id) DO UPDATE SET
            email = excluded.email,
            stripe_account_id = excluded.stripe_account_id,
            details_submitted = excluded.details_submitted,
            payouts_enabled = excluded.payouts_enabled,
            transfers_status = excluded.transfers_status,
            updated_at = CURRENT_TIMESTAMP
        `,
      )
      .run(
        host.hostId,
        host.email,
        host.stripeAccountId,
        Number(host.detailsSubmitted),
        Number(host.payoutsEnabled),
        host.transfersStatus,
      );
  }

  updateHostByStripeAccount(
    stripeAccountId: string,
    readiness: Pick<
      HostRecord,
      "detailsSubmitted" | "payoutsEnabled" | "transfersStatus"
    >,
  ) {
    this.database
      .prepare(
        `
          UPDATE hosts
          SET
            details_submitted = ?,
            payouts_enabled = ?,
            transfers_status = ?,
            updated_at = CURRENT_TIMESTAMP
          WHERE stripe_account_id = ?
        `,
      )
      .run(
        Number(readiness.detailsSubmitted),
        Number(readiness.payoutsEnabled),
        readiness.transfersStatus,
        stripeAccountId,
      );
  }

  close() {
    this.database.close();
  }
}

