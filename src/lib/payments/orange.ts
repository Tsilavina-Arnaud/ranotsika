import type { PaymentProviderAdapter } from "./types";

export const orangeAdapter: PaymentProviderAdapter = {
  code: "ORANGE_MONEY",
  async initiate() {
    return { ok: false, message: "Tsy mbola voaendrika ny Orange Money API. Ampiasao ny fandoavana amin'ny famindrana tanana." };
  },
};
