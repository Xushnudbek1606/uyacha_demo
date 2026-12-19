import Link from "next/link";
import { AlertTriangle, Utensils } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireParentUser } from "@/lib/auth";
import { ALLERGEN_LABELS } from "@/lib/format";

export default async function ParentWeeklyMenuPage({
  searchParams,
}: {
  searchParams: Promise<{ week?: string }>;
}) {
  const { user, selectedChild } = await requireParentUser();
  if (!selectedChild) return null;

  const sp = await searchParams;
  const org = user.organization;
  const workingDays: string[] = JSON.parse(org.workingDaysJson || "[]");
  const mealTypes: string[] = JSON.parse(org.mealTypesJson || "[]");
  const childAllergies: string[] = JSON.parse(selectedChild.allergiesJson || "[]");

  const [publishedMenus, dishes] = await Promise.all([
    prisma.weeklyMenu.findMany({
      where: { organizationId: user.organizationId, isPublished: true },
      orderBy: { weekStart: "asc" },
    }),
    prisma.dish.findMany({
      where: { organizationId: user.organizationId },
    }),
  ]);

  const activeMenu =
    publishedMenus.find((m) => m.weekStart === sp.week) ||
    publishedMenus[0] ||
    null;

  const cells: Record<string, Record<string, string[]>> = activeMenu
    ? JSON.parse(activeMenu.cellsJson || "{}")
    : {};
  const dishMap = new Map(dishes.map((d) => [d.id, d]));

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-heading text-xl font-black">Haftalik taomnoma</h1>
        <p className="text-xs text-brand-text/65">
          {selectedChild.fullName}{" "}
          {childAllergies.length > 0 && (
            <span className="text-red-600 font-bold">
              • Allergiyalar:{" "}
              {childAllergies.map((a) => ALLERGEN_LABELS[a] || a).join(", ")}
            </span>
          )}
        </p>
      </div>

      {/* Week Switcher */}
      <div className="flex gap-2">
        {publishedMenus.map((m) => (
          <Link
            key={m.id}
            href={`/portal/menu?week=${m.weekStart}`}
            className={`flex-1 py-2.5 px-3 rounded-2xl text-xs font-extrabold text-center border transition ${
              activeMenu?.id === m.id
                ? "bg-brand-primary text-white border-brand-primary"
                : "bg-white text-brand-text border-brand-primary/15"
            }`}
          >
            {m.title.split("(")[0]}
          </Link>
        ))}
      </div>

      {/* Days List */}
      <div className="space-y-3">
        {workingDays.map((day) => {
          const isToday = day === "Shanba" && activeMenu?.weekStart === "2026-12-14";
          const dayMeals = cells[day] || {};

          return (
            <div
              key={day}
              className={`rounded-3xl p-4 border shadow-sm space-y-2.5 ${
                isToday
                  ? "bg-amber-50/70 border-2 border-brand-amber"
                  : "bg-white border-brand-primary/15"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-heading font-black text-base text-brand-text flex items-center gap-1.5">
                  <Utensils className="w-4 h-4 text-brand-primary" />
                  {day}
                </span>
                {isToday && (
                  <span className="px-2.5 py-0.5 rounded-full bg-brand-orange text-white text-[10px] font-black">
                    BUGUN
                  </span>
                )}
              </div>

              <div className="space-y-2 text-xs">
                {mealTypes.map((mt) => {
                  const id = dayMeals[mt]?.[0];
                  const dish = id ? dishMap.get(id) : null;
                  if (!dish) return null;

                  const dishAllergens: string[] = JSON.parse(
                    dish.allergensJson || "[]"
                  );
                  const conflict = dishAllergens.filter((a) =>
                    childAllergies.includes(a)
                  );

                  return (
                    <div
                      key={mt}
                      className={`p-3 rounded-2xl border ${
                        conflict.length > 0
                          ? "bg-red-50 border-red-300"
                          : "bg-brand-bg/70 border-brand-primary/10"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-brand-primary">{mt}</span>
                        <span className="text-[11px] text-brand-text/55">
                          {dish.calories} kkal
                        </span>
                      </div>
                      <div className="font-bold text-brand-text mt-0.5">
                        {dish.name}
                      </div>
                      <div className="text-[11px] text-brand-text/70">
                        {dish.description}
                      </div>

                      {conflict.length > 0 && (
                        <div className="mt-2 p-2 rounded-xl bg-red-600 text-white text-[11px] font-extrabold flex items-center gap-1.5">
                          <AlertTriangle className="w-4 h-4 shrink-0" />
                          <span>
                            Diqqat! Taomda farzandingizga mumkin bo&apos;lmagan{" "}
                            {conflict
                              .map((c) => ALLERGEN_LABELS[c] || c)
                              .join(", ")}{" "}
                            bor! (Oshpaz alohida parhez beradi)
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
