import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "./db";

export const SESSION_COOKIE = "uyacha_session_uid";
export const CHILD_COOKIE = "uyacha_active_child";
export const LANG_COOKIE = "uyacha_lang";
export const BRANCH_COOKIE = "uyacha_branch";

export type RoleType =
  | "DIRECTOR"
  | "ACCOUNTANT"
  | "STOREKEEPER"
  | "COOK"
  | "TEACHER"
  | "CLUB_TEACHER"
  | "PARENT";

export type StaffModule =
  | "dashboard"
  | "children"
  | "attendance"
  | "staff"
  | "finance"
  | "inventory"
  | "clubs"
  | "menu"
  | "chat"
  | "videos"
  | "taxes"
  | "reports"
  | "settings"
  | "leads";

export const ROLE_MODULES: Record<RoleType, StaffModule[]> = {
  DIRECTOR: [
    "dashboard",
    "children",
    "attendance",
    "staff",
    "finance",
    "inventory",
    "clubs",
    "menu",
    "chat",
    "videos",
    "taxes",
    "reports",
    "settings",
    "leads",
  ],
  ACCOUNTANT: [
    "dashboard",
    "children",
    "staff",
    "finance",
    "taxes",
    "reports",
  ],
  STOREKEEPER: ["inventory"],
  COOK: ["menu", "inventory"],
  TEACHER: ["attendance", "chat", "videos"],
  CLUB_TEACHER: ["clubs"],
  PARENT: [],
};

export function getDefaultRouteForRole(role: string): string {
  switch (role) {
    case "PARENT":
      return "/portal";
    case "STOREKEEPER":
      return "/app/inventory";
    case "COOK":
      return "/app/menu";
    case "TEACHER":
      return "/app/attendance";
    case "CLUB_TEACHER":
      return "/app/clubs";
    default:
      return "/app";
  }
}

export function canAccessModule(role: string, mod: StaffModule): boolean {
  const list = ROLE_MODULES[role as RoleType];
  if (!list) return false;
  return list.includes(mod);
}

export function canSeeSalaries(role: string): boolean {
  return role === "DIRECTOR" || role === "ACCOUNTANT";
}

export async function getCurrentUser() {
  const cookieStore = await cookies();
  const uid = cookieStore.get(SESSION_COOKIE)?.value;
  if (!uid) return null;

  const user = await prisma.user.findUnique({
    where: { id: uid },
    include: {
      organization: true,
      parentLinks: {
        include: {
          child: {
            include: {
              group: true,
              tariff: true,
              discountType: true,
            },
          },
        },
      },
    },
  });

  return user;
}

export async function requireStaffUser(requiredModule?: StaffModule) {
  let user = await getCurrentUser();

  // For smooth demo experience: if someone opens /app directly without cookie,
  // auto-log them into the demo Director account if available, otherwise /login
  if (!user) {
    const demoDirector = await prisma.user.findFirst({
      where: { role: "DIRECTOR" },
      include: {
        organization: true,
        parentLinks: {
          include: {
            child: {
              include: { group: true, tariff: true, discountType: true },
            },
          },
        },
      },
    });
    if (!demoDirector) redirect("/login");
    user = demoDirector;
  }

  if (user.role === "PARENT") {
    redirect("/portal");
  }

  const allowed = requiredModule
    ? canAccessModule(user.role, requiredModule)
    : true;

  return { user, allowed };
}

export async function requireParentUser() {
  let user = await getCurrentUser();

  if (!user || user.role !== "PARENT") {
    // If staff clicked /portal or unauthenticated user opened /portal directly in demo,
    // redirect to /login unless we have no session at all (auto-select demo parent if unauthenticated)
    if (!user) {
      const demoParent = await prisma.user.findFirst({
        where: { role: "PARENT" },
        include: {
          organization: true,
          parentLinks: {
            include: {
              child: {
                include: { group: true, tariff: true, discountType: true },
              },
            },
          },
        },
      });
      if (!demoParent) redirect("/login");
      user = demoParent;
    } else {
      redirect(getDefaultRouteForRole(user.role));
    }
  }

  const cookieStore = await cookies();
  const activeChildCookie = cookieStore.get(CHILD_COOKIE)?.value;
  const children = user.parentLinks.map((pl) => pl.child);
  const selectedChild =
    children.find((c) => c.id === activeChildCookie) || children[0] || null;

  return { user, children, selectedChild };
}

export async function getSelectedBranchId(organizationId: string): Promise<string | null> {
  const cookieStore = await cookies();
  const branchId = cookieStore.get(BRANCH_COOKIE)?.value;
  if (!branchId || branchId === "ALL") return null;
  const branch = await prisma.branch.findFirst({
    where: { id: branchId, organizationId },
  });
  return branch ? branch.id : null;
}

export async function getCurrentLang(): Promise<"uz" | "ru"> {
  const cookieStore = await cookies();
  const lang = cookieStore.get(LANG_COOKIE)?.value;
  return lang === "ru" ? "ru" : "uz";
}
