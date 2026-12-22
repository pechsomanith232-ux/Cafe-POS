const builtInMethods = {
  Cash: "cash",
  KHQR: "khqr",
  "Bank transfer": "bankTransfer",
  Card: "card",
  "Charge to account": "account",
} as const;

type MethodLabel = (typeof builtInMethods)[keyof typeof builtInMethods];

export function paymentMethodLabel(name: string, translate: (key: MethodLabel) => string) {
  const key = Object.hasOwn(builtInMethods, name) ? builtInMethods[name as keyof typeof builtInMethods] : undefined;
  return key ? translate(key) : name;
}
