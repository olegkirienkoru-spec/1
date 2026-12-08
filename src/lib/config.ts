export { PRODUCT } from "@/lib/product";

export function getRobokassaConfig() {
  const merchantLogin = process.env.ROBOKASSA_MERCHANT_LOGIN?.trim() || "";
  const password1 = process.env.ROBOKASSA_PASSWORD1?.trim() || "";
  const password2 = process.env.ROBOKASSA_PASSWORD2?.trim() || "";
  const isTest =
    process.env.ROBOKASSA_IS_TEST === "1" ||
    process.env.ROBOKASSA_IS_TEST === "true" ||
    !merchantLogin;

  const configured = Boolean(merchantLogin && password1 && password2);

  return {
    merchantLogin,
    password1,
    password2,
    isTest: configured ? isTest : true,
    configured,
    paymentUrl: "https://auth.robokassa.ru/Merchant/Index.aspx",
  };
}

export function getAccessSecret(): string {
  return (
    process.env.ACCESS_TOKEN_SECRET?.trim() ||
    process.env.ROBOKASSA_PASSWORD1?.trim() ||
    "dev-only-access-secret-change-me"
  );
}

export function formatOutSum(amount: number): string {
  return amount.toFixed(2);
}
