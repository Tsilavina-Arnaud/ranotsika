import type { PaymentProviderAdapter } from "./types";

export const airtelAdapter: PaymentProviderAdapter = {
  code: "AIRTEL_MONEY",
  async initiate() {
    return { ok: false, message: "Tsy mbola voaendrika ny Airtel Money API. Ampiasao ny fandoavana amin'ny famindrana tanana." };
  },
};
