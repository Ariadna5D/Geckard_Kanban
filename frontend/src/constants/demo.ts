// Cuenta demo pública. Solo existe si se compila con las dos variables.
const demoEmail = import.meta.env.VITE_DEMO_EMAIL as string | undefined;
const demoPassword = import.meta.env.VITE_DEMO_PASSWORD as string | undefined;

export const DEMO_ACCOUNT =
  demoEmail && demoPassword ? { email: demoEmail, password: demoPassword } : null;

export const IS_DEMO = DEMO_ACCOUNT !== null;
