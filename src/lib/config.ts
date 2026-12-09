export { PRODUCT } from "@/lib/product";

export function getRobokassaConfig() {
  const merchantLogin = process.env.ROBOKASSA_MERCHANT_LOGIN?.trim() || "";
  const password1 = process.env.ROBOKASSA_PASSWORD1?.trim() || "";
  const password2 = process.env.ROBOKASSA_PASSWORD2?.trim() || "";
  const testFlag = process.env.ROBOKASSA_IS_TEST?.trim().toLowerCase();
  const isTest = testFlag ? !["0", "false", "no", "off"].includes(testFlag) : true;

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
  return process.env.ACCESS_TOKEN_SECRET?.trim() || "";
}

export function formatOutSum(amount: number): string {
  return amount.toFixed(2);
}
