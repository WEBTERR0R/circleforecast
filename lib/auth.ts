import { randomBytes, scryptSync, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";

const EMAIL_COOKIE = "cf_user_email";
const NAME_COOKIE = "cf_user_name";

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

export async function verifyPassword(password: string, hash: string) {
  const [algorithm, salt, storedHash] = hash.split("$");
  if (algorithm !== "scrypt" || !salt || !storedHash) return false;
  const candidate = scryptSync(password, salt, 64);
  const stored = Buffer.from(storedHash, "hex");
  return stored.length === candidate.length && timingSafeEqual(stored, candidate);
}

export async function setUserCookies(email: string, name: string) {
  const jar = await cookies();
  jar.set(EMAIL_COOKIE, email.toLowerCase(), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365
  });
  jar.set(NAME_COOKIE, encodeURIComponent(name), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365
  });
}

export async function getCurrentUser() {
  const jar = await cookies();
  const email = jar.get(EMAIL_COOKIE)?.value;
  if (!email) return null;
  return prisma.user.findUnique({ where: { email } });
}

export async function getOrCreateUser(name: string, email: string) {
  const normalizedEmail = email.trim().toLowerCase();
  const cleanName = name.trim();
  const user = await prisma.user.upsert({
    where: { email: normalizedEmail },
    update: { name: cleanName || normalizedEmail },
    create: {
      name: cleanName || normalizedEmail,
      email: normalizedEmail,
      avatar: `https://api.dicebear.com/9.x/thumbs/svg?seed=${encodeURIComponent(normalizedEmail)}`
    }
  });
  await setUserCookies(user.email, user.name);
  return user;
}

export async function requireRoomMember(slug: string) {
  const user = await getCurrentUser();
  if (!user) return null;
  return prisma.roomMember.findFirst({
    where: { userId: user.id, room: { slug } },
    include: { user: true, room: true }
  });
}

export function isAdminRole(role?: string) {
  return role === "owner" || role === "admin";
}
