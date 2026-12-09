import { randomBytes } from "node:crypto";

export { PRODUCT } from "@/lib/product";

const runtimeAccessSecret = randomBytes(32).toString("base64url");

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
    runtimeAccessSecret
  );
}

export function formatOutSum(amount: number): string {
  return amount.toFixed(2);
}
