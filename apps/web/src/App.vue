<script setup lang="ts">
import { onMounted, ref } from "vue";

type DemoSession = {
  id: string;
  title: string;
  hostName: string;
  startsAt: string;
  estimatedPricePerGuestCents: number;
  currency: string;
  paymentStatus: string;
};

const session = ref<DemoSession | null>(null);
const error = ref("");
const checkoutLoading = ref(false);
const hostEmail = ref("");
const hostLoading = ref(false);
const hostStatus = ref("not_started");
const hostDetails = ref("");
const hostRequirements = ref<string[]>([]);
const paymentActionLoading = ref(false);
const paymentActionResult = ref("");

const checkoutResult = new URLSearchParams(window.location.search).get(
  "checkout",
);
const onboardingResult = new URLSearchParams(window.location.search).get(
  "host_onboarding",
);

if (checkoutResult || onboardingResult) {
  window.history.replaceState({}, "", window.location.pathname);
}

const loadSession = async () => {
  try {
    const response = await fetch("/api/demo-session");
    if (!response.ok) throw new Error("The API did not return the demo session.");
    session.value = await response.json();
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : "Unknown error";
  }
};

onMounted(loadSession);

const loadHostStatus = async () => {
  try {
    const response = await fetch("/api/hosts/demo");
    const result = await response.json();
    if (!response.ok) throw new Error(result.message ?? "Unable to load host.");
    hostStatus.value = result.status;
    hostRequirements.value = result.requirementsDue ?? [];
    if (result.email && !hostEmail.value) hostEmail.value = result.email;
    hostDetails.value =
      result.status === "ready"
        ? "Host can receive transfers."
        : result.status === "requirements_due"
          ? result.detailsSubmitted
            ? "Stripe still needs some host information."
            : "Host onboarding is not finished. Open Stripe onboarding again."
          : "Payout setup has not started.";
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : "Unknown error";
  }
};

onMounted(loadHostStatus);

const formatPrice = (cents: number, currency: string) =>
  new Intl.NumberFormat("en-BE", {
    style: "currency",
    currency: currency.toUpperCase(),
  }).format(cents / 100);

const startCheckout = async () => {
  if (!session.value) return;

  checkoutLoading.value = true;
  error.value = "";

  try {
    const response = await fetch("/api/payments/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessionId: session.value.id,
        paymentAttemptId: crypto.randomUUID(),
      }),
    });
    const result = await response.json();

    if (!response.ok || !result.url) {
      throw new Error(result.message ?? "Checkout could not be created.");
    }

    window.location.assign(result.url);
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : "Unknown error";
    checkoutLoading.value = false;
  }
};

const startHostOnboarding = async () => {
  hostLoading.value = true;
  error.value = "";

  try {
    const response = await fetch("/api/hosts/demo/onboarding", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: hostEmail.value }),
    });
    const result = await response.json();

    if (!response.ok || !result.url) {
      throw new Error(result.message ?? "Host onboarding could not start.");
    }

    window.location.assign(result.url);
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : "Unknown error";
    hostLoading.value = false;
  }
};

const runPaymentAction = async (action: "refund" | "release") => {
  paymentActionLoading.value = true;
  paymentActionResult.value = "";
  error.value = "";

  try {
    const response = await fetch(`/api/payments/${action}`, { method: "POST" });
    const result = await response.json();
    if (!response.ok) throw new Error(result.message ?? "Payment action failed.");

    paymentActionResult.value =
      action === "refund"
        ? "The guest payment was refunded."
        : "The payment was transferred to the connected host account.";
    await loadSession();
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : "Unknown error";
  } finally {
    paymentActionLoading.value = false;
  }
};
</script>

<template>
  <main>
    <p class="eyebrow">Kotpot technical proof of concept</p>
    <h1>Payment flow POC</h1>
    <p class="intro">
      The guest pays on Stripe's hosted page. Kotpot never receives the card
      details.
    </p>

    <p v-if="checkoutResult === 'success'" class="notice success">
      Stripe returned you to Kotpot. The payment is not marked paid until the
      signed webhook confirms it in Step 3.
    </p>
    <p v-else-if="checkoutResult === 'cancelled'" class="notice">
      Checkout was cancelled. No payment was confirmed.
    </p>

    <p v-if="error" class="error">{{ error }}</p>
    <p v-else-if="!session">Loading the mock session…</p>

    <section v-else class="card">
      <div>
        <p class="status">{{ session.paymentStatus.replace("_", " ") }}</p>
        <h2>{{ session.title }}</h2>
        <p>Hosted by {{ session.hostName }}</p>
        <p>{{ new Date(session.startsAt).toLocaleString("en-BE") }}</p>
        <button class="secondary" @click="loadSession">
          Refresh payment status
        </button>
      </div>

      <div class="payment">
        <strong>
          {{
            formatPrice(
              session.estimatedPricePerGuestCents,
              session.currency,
            )
          }}
        </strong>
        <span>estimated price per guest</span>
        <button :disabled="checkoutLoading" @click="startCheckout">
          {{ checkoutLoading ? "Opening Stripe…" : "Pay in Stripe test mode" }}
        </button>
        <button
          class="secondary"
          :disabled="paymentActionLoading || session.paymentStatus !== 'paid'"
          @click="runPaymentAction('refund')"
        >
          Refund guest before release
        </button>
        <button
          class="secondary"
          :disabled="paymentActionLoading || session.paymentStatus !== 'paid'"
          @click="runPaymentAction('release')"
        >
          Simulate session +24 h and release
        </button>
        <p v-if="paymentActionResult" class="notice success">
          {{ paymentActionResult }}
        </p>
      </div>
    </section>

    <section class="host-card">
      <div>
        <p class="status">Host payout setup: {{ hostStatus.replace("_", " ") }}</p>
        <h2>Set up the test host</h2>
        <p>
          Stripe—not Kotpot—collects the host's identity information and IBAN.
        </p>
        <p v-if="hostDetails">{{ hostDetails }}</p>
        <p v-if="hostRequirements.length">
          Stripe still needs:
          {{ hostRequirements.map((item) => item.replaceAll("_", " ")).join(", ") }}
        </p>
        <p v-if="onboardingResult === 'return'" class="notice success">
          Returned from Stripe. Refresh the status to check what is active.
        </p>
        <p v-else-if="onboardingResult === 'refresh'" class="notice">
          The onboarding link expired or was already used. Start it again below.
        </p>
      </div>

      <div class="host-actions">
        <label for="host-email">Host email</label>
        <input
          id="host-email"
          v-model="hostEmail"
          type="email"
          placeholder="host@example.com"
        />
        <button :disabled="hostLoading || !hostEmail" @click="startHostOnboarding">
          {{ hostLoading ? "Opening Stripe…" : "Set up payouts in Stripe" }}
        </button>
        <button class="secondary" @click="loadHostStatus">
          Refresh host status
        </button>
      </div>
    </section>
  </main>
</template>

