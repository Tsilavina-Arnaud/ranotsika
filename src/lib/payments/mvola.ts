import type { PaymentProviderAdapter } from "./types";

export const mvolaAdapter: PaymentProviderAdapter = {
  code: "MVOLA",
  async initiate() {
    return { ok: false, message: "Tsy mbola voaendrika ny MVola API. Ampiasao ny fandoavana amin'ny famindrana tanana." };
  },
};
