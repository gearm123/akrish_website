export type Role = "admin" | "supplier";
export const roleNames: Record<Role, string> = { admin: "מנהל", supplier: "ספק" };
export const isRole = (value: unknown): value is Role => value === "admin" || value === "supplier";
export const homeOf = (role: Role) => (role === "admin" ? "/admin" : "/supplier");

export const MIN_PASSWORD = 10;
export const MAX_PASSWORD = 128;
