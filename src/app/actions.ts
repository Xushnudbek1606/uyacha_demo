"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import {
  SESSION_COOKIE,
  CHILD_COOKIE,
  BRANCH_COOKIE,
  LANG_COOKIE,
  getCurrentUser,
  getStaffUserOrDemoFallback,
  getParentUserOrDemoFallback,
  getDefaultRouteForRole,
  canAccessModule,
} from "@/lib/auth";
import {
  calculateChildMonthlyCharge,
  calculatePayrollRow,
} from "@/lib/calculations";

// ==========================================
// 1. AUTH & DEMO ROLE SWITCHER
// ==========================================

export async function loginWithCredentialsAction(
  _prevState: { error?: string } | null,
  formData: FormData
) {
  const identifier = String(formData.get("identifier") || "").trim();
  const password = String(formData.get("password") || "").trim();

  if (!identifier || !password) {
    return { error: "Telefon raqam (yoki email) va parolni kiriting." };
  }

  const normalizedPhone = identifier.replace(/\s+/g, "");
  const user = await prisma.user.findFirst({
    where: {
      OR: [
        { phone: normalizedPhone },
        { email: identifier.toLowerCase() },
      ],
    },
  });

  if (!user) {
    return { error: "Foydalanuvchi topilmadi. Telefon raqamni tekshiring." };
  }

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) {
    return { error: "Parol noto'g'ri kiritildi." };
  }

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, user.phone, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });

  redirect(getDefaultRouteForRole(user.role));
}

export async function quickDemoSwitchAction(formData: FormData) {
  const phone = String(formData.get("phone") || "");
  const role = String(formData.get("role") || "");

  const user = phone
    ? await prisma.user.findUnique({ where: { phone } })
    : await prisma.user.findFirst({ where: { role } });

  if (!user) {
    redirect("/login");
  }

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, user.phone, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });

  redirect(getDefaultRouteForRole(user.role));
}

export async function logoutAction() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
  cookieStore.delete(CHILD_COOKIE);
  redirect("/login");
}

export async function switchActiveChildAction(formData: FormData) {
  const childId = String(formData.get("childId") || "");
  const returnTo = String(formData.get("returnTo") || "/portal");
  const cookieStore = await cookies();
  if (childId) {
    cookieStore.set(CHILD_COOKIE, childId, { path: "/" });
  }
  revalidatePath("/portal");
  redirect(returnTo);
}

export async function switchBranchAction(formData: FormData) {
  const branchId = String(formData.get("branchId") || "ALL");
  const cookieStore = await cookies();
  cookieStore.set(BRANCH_COOKIE, branchId, { path: "/" });
  revalidatePath("/app");
}

export async function toggleLangAction(formData: FormData) {
  const lang = String(formData.get("lang") || "uz");
  const cookieStore = await cookies();
  cookieStore.set(LANG_COOKIE, lang === "ru" ? "ru" : "uz", { path: "/" });
  revalidatePath("/");
}

// ==========================================
// 2. PUBLIC LANDING LEADS
// ==========================================

export async function submitLeadAction(
  _prev: { success?: boolean; error?: string } | null,
  formData: FormData
) {
  const name = String(formData.get("name") || "").trim();
  const kindergartenName = String(formData.get("kindergartenName") || "").trim();
  const phone = String(formData.get("phone") || "").trim();
  const note = String(formData.get("note") || "").trim();

  if (name.length < 2 || kindergartenName.length < 2 || phone.length < 7) {
    return {
      error: "Iltimos, ismingiz, bog'cha nomi va telefon raqamingizni to'liq kiriting.",
    };
  }

  await prisma.lead.create({
    data: {
      name,
      kindergartenName,
      phone,
      note: note || null,
      status: "YANGI",
    },
  });

  revalidatePath("/app/leads");
  return { success: true };
}

// ==========================================
// 3. CHILDREN, MONTHLY CHARGES & PAYMENTS
// ==========================================

export async function createChildAction(formData: FormData) {
  const user = await getStaffUserOrDemoFallback();
  if (!user || !canAccessModule(user.role, "children")) return;

  const fullName = String(formData.get("fullName") || "").trim();
  const birthDate = String(formData.get("birthDate") || "01.05.2021").trim();
  const groupId = String(formData.get("groupId") || "");
  const tariffId = String(formData.get("tariffId") || "");
  const discountTypeId = String(formData.get("discountTypeId") || "");
  const allergiesRaw = formData.getAll("allergies").map(String);
  const notes = String(formData.get("notes") || "").trim();
  const parentName = String(formData.get("parentName") || "").trim();
  const parentPhone = String(formData.get("parentPhone") || "").trim().replace(/\s+/g, "");

  if (!fullName || !groupId || !tariffId) return;

  const group = await prisma.group.findFirst({
    where: { id: groupId, organizationId: user.organizationId },
  });
  if (!group) return;

  const child = await prisma.child.create({
    data: {
      organizationId: user.organizationId,
      branchId: group.branchId,
      groupId: group.id,
      tariffId,
      discountTypeId: discountTypeId || null,
      fullName,
      birthDate,
      enrolledDate: "19.12.2026",
      status: "ACTIVE",
      allergiesJson: JSON.stringify(allergiesRaw),
      videoConsent: true,
      videoConsentDate: "19.12.2026",
      notes: notes || null,
    },
  });

  if (parentName && parentPhone) {
    let parentUser = await prisma.user.findUnique({
      where: { phone: parentPhone },
    });
    if (!parentUser) {
      const passwordHash = await bcrypt.hash("demo1234", 10);
      parentUser = await prisma.user.create({
        data: {
          organizationId: user.organizationId,
          name: parentName,
          phone: parentPhone,
          passwordHash,
          role: "PARENT",
          mustChangePassword: true,
        },
      });
    }
    await prisma.parentChild.create({
      data: {
        organizationId: user.organizationId,
        parentUserId: parentUser.id,
        childId: child.id,
        relation: "Ota-ona",
      },
    });
  }

  revalidatePath("/app/children");
}

export async function generateMonthlyChargesAction(formData: FormData) {
  const user = await getStaffUserOrDemoFallback();
  if (!user || !canAccessModule(user.role, "children")) return;

  const month = String(formData.get("month") || "2026-12");
  const org = user.organization;

  const activeChildren = await prisma.child.findMany({
    where: { organizationId: user.organizationId, status: "ACTIVE" },
    include: {
      tariff: true,
      discountType: true,
      attendances: {
        where: {
          date: { startsWith: month },
          status: "EXCUSED",
        },
      },
      clubEnrollments: {
        where: { status: "ACTIVE" },
        include: { club: true },
      },
    },
  });

  for (const child of activeChildren) {
    const excusedDatesSorted = child.attendances
      .map((a) => a.date)
      .sort();

    const activeClubs = child.clubEnrollments.map((ce) => ({
      name: ce.club.name,
      monthlyPrice: ce.club.monthlyPrice,
    }));

    const calc = calculateChildMonthlyCharge({
      tariffName: child.tariff.name,
      tariffAmount: child.tariff.monthlyAmount,
      discountType: child.discountType,
      customDiscount: child.customDiscount,
      excusedDatesSorted,
      workingDaysPerMonth: org.workingDaysPerMonth,
      excusedMode: org.excusedMode,
      excusedPercentPerDay: org.excusedPercentPerDay,
      minConsecutiveExcused: org.minConsecutiveExcused,
      maxMonthlyReductionPct: org.maxMonthlyReductionPct,
      activeClubs,
    });

    await prisma.monthlyCharge.upsert({
      where: {
        childId_month: {
          childId: child.id,
          month,
        },
      },
      update: {
        tariffAmount: calc.tariffAmount,
        discountAmount: calc.discountAmount,
        excusedDaysCount: calc.excusedDaysCount,
        excusedReduction: calc.excusedReduction,
        clubFeesAmount: calc.clubFeesAmount,
        totalAmount: calc.totalAmount,
        linesJson: JSON.stringify(calc.lines),
      },
      create: {
        organizationId: user.organizationId,
        childId: child.id,
        month,
        tariffAmount: calc.tariffAmount,
        discountAmount: calc.discountAmount,
        excusedDaysCount: calc.excusedDaysCount,
        excusedReduction: calc.excusedReduction,
        clubFeesAmount: calc.clubFeesAmount,
        totalAmount: calc.totalAmount,
        linesJson: JSON.stringify(calc.lines),
        dueDate: `10.${month.split("-")[1]}.${month.split("-")[0]}`,
      },
    });
  }

  await prisma.auditLog.create({
    data: {
      organizationId: user.organizationId,
      module: "FINANCE",
      actorName: user.name,
      action: `${month} uchun oylik to'lovlar hisoblandi`,
      details: `${activeChildren.length} nafar faol tarbiyalanuvchi uchun tarif, chegirma, sababli kunlar va to'garaklar hisoblandi.`,
    },
  });

  revalidatePath("/app/children");
  revalidatePath("/app");
}

export async function recordPaymentAction(formData: FormData) {
  const user = await getStaffUserOrDemoFallback();
  if (!user || !canAccessModule(user.role, "children")) return;

  const childId = String(formData.get("childId") || "");
  const amount = Number(formData.get("amount") || 0);
  const method = String(formData.get("method") || "CASH");
  const month = String(formData.get("month") || "2026-12");
  const comment = String(formData.get("comment") || "").trim();

  if (!childId || amount <= 0) return;

  const child = await prisma.child.findFirst({
    where: { id: childId, organizationId: user.organizationId },
  });
  if (!child) return;

  const today = "2026-12-19";

  await prisma.payment.create({
    data: {
      organizationId: user.organizationId,
      childId: child.id,
      month,
      amount,
      date: today,
      method,
      comment: comment || "Ota-ona to'lovi",
      recordedByName: user.name,
    },
  });

  await prisma.financeTransaction.create({
    data: {
      organizationId: user.organizationId,
      branchId: child.branchId,
      type: "INCOME",
      category: "OTA_ONA_TOLOVI",
      amount,
      date: today,
      method: method === "CASH" ? "CASH" : "BANK",
      comment: `${child.fullName} uchun to'lov (${method})`,
      createdByName: user.name,
    },
  });

  await prisma.auditLog.create({
    data: {
      organizationId: user.organizationId,
      module: "FINANCE",
      actorName: user.name,
      action: "Ota-ona to'lovi qabul qilindi",
      details: `${child.fullName}: +${amount} so'm (${method})`,
    },
  });

  revalidatePath("/app/children");
  revalidatePath("/app/finance");
  revalidatePath("/app");
}

// ==========================================
// 4. ATTENDANCE & PARENT ABSENCE NOTICES
// ==========================================

export async function markChildAttendanceAction(formData: FormData) {
  const user = await getStaffUserOrDemoFallback();
  if (!user || !canAccessModule(user.role, "attendance")) return;

  const childId = String(formData.get("childId") || "");
  const date = String(formData.get("date") || "2026-12-19");
  const status = String(formData.get("status") || "PRESENT");
  const arrivalTime = String(formData.get("arrivalTime") || "09:15");
  const reason = String(formData.get("reason") || "ILLNESS");

  const child = await prisma.child.findFirst({
    where: { id: childId, organizationId: user.organizationId },
    include: { group: true },
  });
  if (!child) return;

  // Enforce teacher group scope!
  if (user.role === "TEACHER" && child.group.teacherUserId !== user.id) {
    return;
  }

  await prisma.childAttendance.upsert({
    where: { childId_date: { childId: child.id, date } },
    update: {
      status,
      arrivalTime: status === "LATE" ? arrivalTime : status === "PRESENT" ? "08:15" : null,
      reason: status === "EXCUSED" ? reason : null,
      markedByName: user.name,
    },
    create: {
      organizationId: user.organizationId,
      childId: child.id,
      groupId: child.groupId,
      date,
      status,
      arrivalTime: status === "LATE" ? arrivalTime : status === "PRESENT" ? "08:15" : null,
      reason: status === "EXCUSED" ? reason : null,
      markedByName: user.name,
    },
  });

  await prisma.auditLog.create({
    data: {
      organizationId: user.organizationId,
      module: "ATTENDANCE",
      actorName: user.name,
      action: "Bola davomati belgilandi",
      details: `${child.fullName} (${date}): ${status}`,
    },
  });

  revalidatePath("/app/attendance");
  revalidatePath("/portal");
  revalidatePath("/portal/attendance");
}

export async function markStaffAttendanceAction(formData: FormData) {
  const user = await getStaffUserOrDemoFallback();
  if (!user || (user.role !== "DIRECTOR" && user.role !== "ACCOUNTANT")) return;

  const employeeId = String(formData.get("employeeId") || "");
  const date = String(formData.get("date") || "2026-12-19");
  const status = String(formData.get("status") || "PRESENT");

  await prisma.staffAttendance.upsert({
    where: { employeeId_date: { employeeId, date } },
    update: {
      status,
      arrivalTime: status === "LATE" ? "09:10" : status === "PRESENT" ? "08:00" : null,
      hoursWorked: status === "ABSENT" ? 0 : 8,
    },
    create: {
      organizationId: user.organizationId,
      employeeId,
      date,
      status,
      arrivalTime: status === "LATE" ? "09:10" : status === "PRESENT" ? "08:00" : null,
      hoursWorked: status === "ABSENT" ? 0 : 8,
    },
  });

  revalidatePath("/app/attendance");
}

export async function submitParentAbsenceNoticeAction(formData: FormData) {
  const user = await getParentUserOrDemoFallback();
  if (!user || user.role !== "PARENT") return;

  const childId = String(formData.get("childId") || "");
  const startDate = String(formData.get("startDate") || "2026-12-21");
  const endDate = String(formData.get("endDate") || startDate);
  const reason = String(formData.get("reason") || "ILLNESS");
  const comment = String(formData.get("comment") || "").trim();
  const hasPhoto = formData.get("hasPhoto") === "on";

  // Verify parent owns this child!
  const link = await prisma.parentChild.findFirst({
    where: { parentUserId: user.id, childId, organizationId: user.organizationId },
  });
  if (!link) return;

  await prisma.absenceNotice.create({
    data: {
      organizationId: user.organizationId,
      childId,
      parentUserId: user.id,
      parentName: user.name,
      startDate,
      endDate,
      reason,
      comment: comment || null,
      hasPhoto,
      status: "PENDING",
    },
  });

  revalidatePath("/portal");
  revalidatePath("/portal/attendance");
  revalidatePath("/app/attendance");
  revalidatePath("/app");
}

export async function reviewAbsenceNoticeAction(formData: FormData) {
  const user = await getStaffUserOrDemoFallback();
  if (!user || !canAccessModule(user.role, "attendance")) return;

  const noticeId = String(formData.get("noticeId") || "");
  const decision = String(formData.get("decision") || "CONFIRMED");

  const notice = await prisma.absenceNotice.findFirst({
    where: { id: noticeId, organizationId: user.organizationId },
    include: { child: true },
  });
  if (!notice) return;

  await prisma.absenceNotice.update({
    where: { id: notice.id },
    data: {
      status: decision,
      reviewedByName: user.name,
    },
  });

  if (decision === "CONFIRMED") {
    await prisma.childAttendance.upsert({
      where: {
        childId_date: {
          childId: notice.childId,
          date: notice.startDate,
        },
      },
      update: {
        status: "EXCUSED",
        reason: notice.reason,
        hasDoc: notice.hasPhoto,
        markedByName: user.name,
      },
      create: {
        organizationId: user.organizationId,
        childId: notice.childId,
        groupId: notice.child.groupId,
        date: notice.startDate,
        status: "EXCUSED",
        reason: notice.reason,
        hasDoc: notice.hasPhoto,
        markedByName: user.name,
      },
    });

    await prisma.auditLog.create({
      data: {
        organizationId: user.organizationId,
        module: "ATTENDANCE",
        actorName: user.name,
        action: "Ota-ona sababli xabarnomasi tasdiqlandi",
        details: `${notice.child.fullName}: ${notice.startDate} (${notice.reason})`,
      },
    });
  }

  revalidatePath("/app/attendance");
  revalidatePath("/app");
  revalidatePath("/portal/attendance");
}

// ==========================================
// 5. STAFF & PAYROLL
// ==========================================

export async function createEmployeeAction(formData: FormData) {
  const user = await getStaffUserOrDemoFallback();
  if (!user || !canAccessModule(user.role, "staff")) return;

  const fullName = String(formData.get("fullName") || "").trim();
  const position = String(formData.get("position") || "").trim();
  const phone = String(formData.get("phone") || "").trim();
  const payType = String(formData.get("payType") || "MONTHLY");
  const baseRate = Number(formData.get("baseRate") || 0);
  const workingHours = String(formData.get("workingHours") || "08:00 - 17:30");

  if (!fullName || !position || baseRate <= 0) return;

  const mainBranch = await prisma.branch.findFirst({
    where: { organizationId: user.organizationId },
  });
  if (!mainBranch) return;

  await prisma.employee.create({
    data: {
      organizationId: user.organizationId,
      branchId: mainBranch.id,
      fullName,
      position,
      phone: phone || "+998900000000",
      hireDate: "19.12.2026",
      payType,
      baseRate,
      workingHours,
    },
  });

  revalidatePath("/app/staff");
}

export async function recalculatePayrollAction(formData: FormData) {
  const user = await getStaffUserOrDemoFallback();
  if (!user || !canAccessModule(user.role, "staff")) return;

  const month = String(formData.get("month") || "2026-12");
  const org = user.organization;

  const employees = await prisma.employee.findMany({
    where: { organizationId: user.organizationId, isActive: true },
    include: {
      attendances: {
        where: { date: { startsWith: month } },
      },
    },
  });

  const run = await prisma.payrollRun.upsert({
    where: {
      organizationId_month: {
        organizationId: user.organizationId,
        month,
      },
    },
    update: {
      workingDays: org.workingDaysPerMonth,
    },
    create: {
      organizationId: user.organizationId,
      month,
      workingDays: org.workingDaysPerMonth,
      status: "DRAFT",
    },
  });

  await prisma.payrollItem.deleteMany({
    where: { payrollRunId: run.id },
  });

  for (const emp of employees) {
    const presentDays = emp.attendances.filter((a) => a.status !== "ABSENT").length || 20;
    const totalHours = emp.attendances.reduce((s, a) => s + a.hoursWorked, 0) || presentDays * 8;
    const row = calculatePayrollRow({
      payType: emp.payType,
      baseRate: emp.baseRate,
      workingDaysInMonth: org.workingDaysPerMonth,
      daysWorked: Math.min(org.workingDaysPerMonth, presentDays),
      hoursWorked: totalHours,
      bonus: 0,
      penalty: 0,
      advance: 500000,
      incomeTaxRate: org.incomeTaxRate,
      socialTaxRate: org.socialTaxRate,
    });

    await prisma.payrollItem.create({
      data: {
        organizationId: user.organizationId,
        payrollRunId: run.id,
        employeeId: emp.id,
        daysWorked: Math.min(org.workingDaysPerMonth, presentDays),
        hoursWorked: totalHours,
        baseCalculated: row.baseCalculated,
        bonus: 0,
        penalty: 0,
        advance: 500000,
        gross: row.gross,
        incomeTax: row.incomeTax,
        netToHand: row.netToHand,
        socialTax: row.socialTax,
      },
    });
  }

  revalidatePath("/app/staff");
}

export async function markPayrollPaidAction(formData: FormData) {
  const user = await getStaffUserOrDemoFallback();
  if (!user || !canAccessModule(user.role, "staff")) return;

  const payrollRunId = String(formData.get("payrollRunId") || "");
  const run = await prisma.payrollRun.findFirst({
    where: { id: payrollRunId, organizationId: user.organizationId },
    include: { items: true },
  });
  if (!run || run.status === "PAID") return;

  const totalNet = run.items.reduce((s, i) => s + i.netToHand, 0);
  const mainBranch = await prisma.branch.findFirst({
    where: { organizationId: user.organizationId },
  });

  await prisma.payrollRun.update({
    where: { id: run.id },
    data: {
      status: "PAID",
      paidAt: "19.12.2026",
    },
  });

  if (mainBranch && totalNet > 0) {
    await prisma.financeTransaction.create({
      data: {
        organizationId: user.organizationId,
        branchId: mainBranch.id,
        type: "EXPENSE",
        category: "ISH_HAQI",
        amount: totalNet,
        date: "2026-12-19",
        method: "BANK",
        comment: `${run.month} oylik ish haqi to'lovi (qo'lga tegadigan qismi)`,
        createdByName: user.name,
      },
    });
  }

  await prisma.auditLog.create({
    data: {
      organizationId: user.organizationId,
      module: "PAYROLL",
      actorName: user.name,
      action: "Oylik vedomosti to'landi",
      details: `${run.month} oyi uchun jami ${totalNet} so'm kassa/bank orqali chiqim qilindi.`,
    },
  });

  revalidatePath("/app/staff");
  revalidatePath("/app/finance");
  revalidatePath("/app");
}

// ==========================================
// 6. CASH, EXPENSES & REVERSALS
// ==========================================

export async function createFinanceTxAction(formData: FormData) {
  const user = await getStaffUserOrDemoFallback();
  if (!user || !canAccessModule(user.role, "finance")) return;

  const type = String(formData.get("type") || "EXPENSE");
  const category = String(formData.get("category") || "BOSHQA_CHIQIM");
  const amount = Number(formData.get("amount") || 0);
  const method = String(formData.get("method") || "CASH");
  const date = String(formData.get("date") || "2026-12-19");
  const comment = String(formData.get("comment") || "").trim();

  if (amount <= 0) return;

  const mainBranch = await prisma.branch.findFirst({
    where: { organizationId: user.organizationId },
  });
  if (!mainBranch) return;

  await prisma.financeTransaction.create({
    data: {
      organizationId: user.organizationId,
      branchId: mainBranch.id,
      type,
      category,
      amount,
      date,
      method,
      comment: comment || "Kassa amaliyoti",
      createdByName: user.name,
    },
  });

  await prisma.auditLog.create({
    data: {
      organizationId: user.organizationId,
      module: "FINANCE",
      actorName: user.name,
      action: type === "INCOME" ? "Kirim kiritildi" : "Chiqim kiritildi",
      details: `${category}: ${amount} so'm (${method}) — ${comment}`,
    },
  });

  revalidatePath("/app/finance");
  revalidatePath("/app");
}

export async function reverseFinanceTxAction(formData: FormData) {
  const user = await getStaffUserOrDemoFallback();
  if (!user || !canAccessModule(user.role, "finance")) return;

  const txId = String(formData.get("txId") || "");
  const tx = await prisma.financeTransaction.findFirst({
    where: { id: txId, organizationId: user.organizationId },
  });
  if (!tx || tx.isReversal) return;

  const oppositeType = tx.type === "INCOME" ? "EXPENSE" : "INCOME";

  await prisma.financeTransaction.create({
    data: {
      organizationId: user.organizationId,
      branchId: tx.branchId,
      type: oppositeType,
      category: tx.category,
      amount: tx.amount,
      date: "2026-12-19",
      method: tx.method,
      comment: `STORNO (Bekor qilish): ${tx.comment}`,
      isReversal: true,
      reversedTxId: tx.id,
      createdByName: user.name,
    },
  });

  await prisma.auditLog.create({
    data: {
      organizationId: user.organizationId,
      module: "FINANCE",
      actorName: user.name,
      action: "Moliyaviy yozuv storno (reversal) qilindi",
      details: `${tx.comment} (${tx.amount} so'm) o'chirilmasdan teskari provodka bilan tuzatildi.`,
    },
  });

  revalidatePath("/app/finance");
  revalidatePath("/app");
}

// ==========================================
// 7. INVENTORY (FOOD FIFO & ASSETS)
// ==========================================

export async function foodStockInAction(formData: FormData) {
  const user = await getStaffUserOrDemoFallback();
  if (!user || !canAccessModule(user.role, "inventory")) return;

  const foodItemId = String(formData.get("foodItemId") || "");
  const quantity = Number(formData.get("quantity") || 0);
  const unitPrice = Number(formData.get("unitPrice") || 0);
  const supplier = String(formData.get("supplier") || "Bozor ta'minoti").trim();
  const expiryDate = String(formData.get("expiryDate") || "2027-01-20");

  if (!foodItemId || quantity <= 0 || unitPrice <= 0) return;

  const item = await prisma.foodItem.findFirst({
    where: { id: foodItemId, organizationId: user.organizationId },
  });
  if (!item) return;

  const totalCost = Math.round(quantity * unitPrice);

  await prisma.foodBatch.create({
    data: {
      organizationId: user.organizationId,
      foodItemId: item.id,
      dateIn: "2026-12-19",
      initialQty: quantity,
      remainingQty: quantity,
      unitPrice,
      supplier,
      expiryDate,
    },
  });

  await prisma.foodMovement.create({
    data: {
      organizationId: user.organizationId,
      foodItemId: item.id,
      type: "IN",
      date: "2026-12-19",
      quantity,
      totalCost,
      reason: "PURCHASE",
      supplier,
      recordedByName: user.name,
    },
  });

  const mainBranch = await prisma.branch.findFirst({
    where: { organizationId: user.organizationId },
  });
  if (mainBranch) {
    await prisma.financeTransaction.create({
      data: {
        organizationId: user.organizationId,
        branchId: mainBranch.id,
        type: "EXPENSE",
        category: "OZIQ_OVQAT",
        amount: totalCost,
        date: "2026-12-19",
        method: "CASH",
        comment: `Ombor kirimi: ${item.name} (${quantity} ${item.unit} × ${unitPrice})`,
        createdByName: user.name,
      },
    });
  }

  await prisma.auditLog.create({
    data: {
      organizationId: user.organizationId,
      module: "INVENTORY",
      actorName: user.name,
      action: "Oziq-ovqat kirimi (FIFO partiya)",
      details: `${item.name}: +${quantity} ${item.unit} (${totalCost} so'm)`,
    },
  });

  revalidatePath("/app/inventory");
  revalidatePath("/app/finance");
  revalidatePath("/app");
}

export async function foodStockOutAction(formData: FormData) {
  const user = await getStaffUserOrDemoFallback();
  if (!user || !canAccessModule(user.role, "inventory")) return;

  const foodItemId = String(formData.get("foodItemId") || "");
  const quantity = Number(formData.get("quantity") || 0);
  const reason = String(formData.get("reason") || "DAILY_MEALS");

  if (!foodItemId || quantity <= 0) return;

  const item = await prisma.foodItem.findFirst({
    where: { id: foodItemId, organizationId: user.organizationId },
    include: {
      batches: {
        where: { remainingQty: { gt: 0 } },
        orderBy: { dateIn: "asc" },
      },
    },
  });
  if (!item) return;

  // Strict FIFO batch deduction
  let toDeduct = quantity;
  let fifoCost = 0;

  for (const batch of item.batches) {
    if (toDeduct <= 0) break;
    const take = Math.min(batch.remainingQty, toDeduct);
    fifoCost += Math.round(take * batch.unitPrice);
    toDeduct = Number((toDeduct - take).toFixed(3));

    await prisma.foodBatch.update({
      where: { id: batch.id },
      data: {
        remainingQty: Number((batch.remainingQty - take).toFixed(3)),
      },
    });
  }

  const actualDeducted = Number((quantity - toDeduct).toFixed(3));
  if (actualDeducted <= 0) return;

  await prisma.foodMovement.create({
    data: {
      organizationId: user.organizationId,
      foodItemId: item.id,
      type: "OUT",
      date: "2026-12-19",
      quantity: actualDeducted,
      totalCost: fifoCost,
      reason,
      recordedByName: user.name,
    },
  });

  await prisma.auditLog.create({
    data: {
      organizationId: user.organizationId,
      module: "INVENTORY",
      actorName: user.name,
      action: "Oziq-ovqat chiqimi (FIFO)",
      details: `${item.name}: -${actualDeducted} ${item.unit} (${reason}, tannarx: ${fifoCost} so'm)`,
    },
  });

  revalidatePath("/app/inventory");
  revalidatePath("/app");
}

export async function updateAssetCountAction(formData: FormData) {
  const user = await getStaffUserOrDemoFallback();
  if (!user || !canAccessModule(user.role, "inventory")) return;

  const assetId = String(formData.get("assetId") || "");
  const countedQty = Number(formData.get("countedQty") || 0);
  const condition = String(formData.get("condition") || "GOOD");
  const writeOffNote = String(formData.get("writeOffNote") || "").trim();

  await prisma.assetItem.updateMany({
    where: { id: assetId, organizationId: user.organizationId },
    data: {
      countedQty,
      condition,
      writeOffNote: writeOffNote || null,
    },
  });

  revalidatePath("/app/inventory");
}

// ==========================================
// 8. CLUBS & WEEKLY MENU
// ==========================================

export async function createClubAction(formData: FormData) {
  const user = await getStaffUserOrDemoFallback();
  if (!user || !canAccessModule(user.role, "clubs")) return;

  const name = String(formData.get("name") || "").trim();
  const description = String(formData.get("description") || "").trim();
  const teacherName = String(formData.get("teacherName") || "").trim();
  const schedule = String(formData.get("schedule") || "").trim();
  const monthlyPrice = Number(formData.get("monthlyPrice") || 0);
  const capacity = Number(formData.get("capacity") || 12);
  const ageRange = String(formData.get("ageRange") || "4–6 yosh").trim();

  if (!name || monthlyPrice <= 0) return;

  await prisma.club.create({
    data: {
      organizationId: user.organizationId,
      name,
      description: description || "Qo'shimcha rivojlantiruvchi to'garak",
      teacherName: teacherName || user.name,
      schedule: schedule || "Seshanba, Payshanba • 15:30",
      monthlyPrice,
      capacity,
      ageRange,
      isActive: true,
    },
  });

  revalidatePath("/app/clubs");
  revalidatePath("/portal/clubs");
}

export async function reviewClubEnrollmentAction(formData: FormData) {
  const user = await getStaffUserOrDemoFallback();
  if (!user || !canAccessModule(user.role, "clubs")) return;

  const enrollmentId = String(formData.get("enrollmentId") || "");
  const status = String(formData.get("status") || "ACTIVE");

  await prisma.clubEnrollment.updateMany({
    where: { id: enrollmentId, organizationId: user.organizationId },
    data: { status },
  });

  revalidatePath("/app/clubs");
  revalidatePath("/portal/clubs");
}

export async function parentClubRequestAction(formData: FormData) {
  const user = await getParentUserOrDemoFallback();
  if (!user || user.role !== "PARENT") return;

  const clubId = String(formData.get("clubId") || "");
  const childId = String(formData.get("childId") || "");
  const actionType = String(formData.get("actionType") || "ENROLL");

  const link = await prisma.parentChild.findFirst({
    where: { parentUserId: user.id, childId, organizationId: user.organizationId },
  });
  if (!link) return;

  if (actionType === "LEAVE") {
    await prisma.clubEnrollment.updateMany({
      where: { clubId, childId, organizationId: user.organizationId },
      data: { status: "LEAVE_NEXT_MONTH" },
    });
  } else {
    await prisma.clubEnrollment.upsert({
      where: { clubId_childId: { clubId, childId } },
      update: { status: "PENDING" },
      create: {
        organizationId: user.organizationId,
        clubId,
        childId,
        status: "PENDING",
        startMonth: "2027-01",
      },
    });
  }

  revalidatePath("/portal/clubs");
  revalidatePath("/app/clubs");
}

export async function createDishAction(formData: FormData) {
  const user = await getStaffUserOrDemoFallback();
  if (!user || !canAccessModule(user.role, "menu")) return;

  const name = String(formData.get("name") || "").trim();
  const description = String(formData.get("description") || "").trim();
  const mealType = String(formData.get("mealType") || "Tushlik");
  const allergens = formData.getAll("allergens").map(String);

  if (!name) return;

  await prisma.dish.create({
    data: {
      organizationId: user.organizationId,
      name,
      description: description || "Bolalar parhez taomi",
      mealType,
      allergensJson: JSON.stringify(allergens),
      calories: 320,
    },
  });

  revalidatePath("/app/menu");
}

export async function updateMenuCellAction(formData: FormData) {
  const user = await getStaffUserOrDemoFallback();
  if (!user || !canAccessModule(user.role, "menu")) return;

  const menuId = String(formData.get("menuId") || "");
  const day = String(formData.get("day") || "");
  const mealType = String(formData.get("mealType") || "");
  const dishId = String(formData.get("dishId") || "");

  const menu = await prisma.weeklyMenu.findFirst({
    where: { id: menuId, organizationId: user.organizationId },
  });
  if (!menu) return;

  const cells = JSON.parse(menu.cellsJson || "{}");
  if (!cells[day]) cells[day] = {};
  cells[day][mealType] = dishId ? [dishId] : [];

  await prisma.weeklyMenu.update({
    where: { id: menu.id },
    data: { cellsJson: JSON.stringify(cells) },
  });

  revalidatePath("/app/menu");
  revalidatePath("/portal/menu");
  revalidatePath("/portal");
}

export async function togglePublishMenuAction(formData: FormData) {
  const user = await getStaffUserOrDemoFallback();
  if (!user || !canAccessModule(user.role, "menu")) return;

  const menuId = String(formData.get("menuId") || "");
  const menu = await prisma.weeklyMenu.findFirst({
    where: { id: menuId, organizationId: user.organizationId },
  });
  if (!menu) return;

  await prisma.weeklyMenu.update({
    where: { id: menu.id },
    data: { isPublished: !menu.isPublished },
  });

  revalidatePath("/app/menu");
  revalidatePath("/portal/menu");
}

// ==========================================
// 9. CHAT, ANNOUNCEMENTS, VIDEOS & SETTINGS
// ==========================================

export async function sendChatMessageAction(formData: FormData) {
  const user = (await getCurrentUser()) ?? (await getStaffUserOrDemoFallback());
  if (!user) return;

  const childId = String(formData.get("childId") || "");
  const text = String(formData.get("text") || "").trim();
  if (!childId || !text) return;

  if (user.role === "PARENT") {
    const link = await prisma.parentChild.findFirst({
      where: { parentUserId: user.id, childId, organizationId: user.organizationId },
    });
    if (!link) return;
  }

  await prisma.chatMessage.create({
    data: {
      organizationId: user.organizationId,
      childId,
      senderUserId: user.id,
      senderName: user.name,
      senderRole: user.role,
      text,
      isReadByParent: user.role === "PARENT",
      isReadByStaff: user.role !== "PARENT",
    },
  });

  revalidatePath("/app/chat");
  revalidatePath("/portal/chat");
  revalidatePath("/portal");
}

export async function flagChatMessageAction(formData: FormData) {
  const user = (await getCurrentUser()) ?? (await getStaffUserOrDemoFallback());
  if (!user) return;

  const messageId = String(formData.get("messageId") || "");
  await prisma.chatMessage.updateMany({
    where: { id: messageId, organizationId: user.organizationId },
    data: {
      isFlagged: true,
      flagReason: `${user.name} tomonidan rahbariyat ko'rib chiqishi uchun belgilandi`,
    },
  });

  revalidatePath("/app/chat");
  revalidatePath("/portal/chat");
}

export async function createAnnouncementAction(formData: FormData) {
  const user = await getStaffUserOrDemoFallback();
  if (!user || !canAccessModule(user.role, "chat")) return;

  const title = String(formData.get("title") || "").trim();
  const body = String(formData.get("body") || "").trim();
  const groupIdRaw = String(formData.get("groupId") || "");

  if (!title || !body) return;

  let groupId: string | null = null;
  let groupName = "Barcha guruhlar";

  if (user.role === "TEACHER") {
    const teacherGroup = await prisma.group.findFirst({
      where: { organizationId: user.organizationId, teacherUserId: user.id },
    });
    if (teacherGroup) {
      groupId = teacherGroup.id;
      groupName = teacherGroup.name;
    }
  } else if (groupIdRaw && groupIdRaw !== "ALL") {
    const g = await prisma.group.findFirst({
      where: { id: groupIdRaw, organizationId: user.organizationId },
    });
    if (g) {
      groupId = g.id;
      groupName = g.name;
    }
  }

  await prisma.announcement.create({
    data: {
      organizationId: user.organizationId,
      groupId,
      groupName,
      authorName: user.name,
      authorRole: user.role,
      title,
      body,
    },
  });

  revalidatePath("/app/chat");
  revalidatePath("/portal/chat");
  revalidatePath("/portal");
}

export async function uploadDemoVideoAction(formData: FormData) {
  const user = await getStaffUserOrDemoFallback();
  if (!user || !canAccessModule(user.role, "videos")) return;

  const title = String(formData.get("title") || "").trim();
  const description = String(formData.get("description") || "").trim();
  const groupId = String(formData.get("groupId") || "");

  if (!title || !groupId) return;

  const group = await prisma.group.findFirst({
    where: { id: groupId, organizationId: user.organizationId },
    include: { children: true },
  });
  if (!group) return;

  const hasNonConsent = group.children.some((c) => !c.videoConsent);

  await prisma.videoClip.create({
    data: {
      organizationId: user.organizationId,
      groupId: group.id,
      groupName: group.name,
      title,
      description: description || "Guruh mashg'ulotidan video lavha",
      videoUrl: "demo://classroom-activity",
      thumbnailColor: "#1E5B54",
      durationSec: 45,
      uploadedByName: user.name,
      expiresAt: "19.02.2027",
      hasNonConsentWarning: hasNonConsent,
    },
  });

  revalidatePath("/app/videos");
  revalidatePath("/portal/videos");
  revalidatePath("/portal");
}

export async function logVideoViewAction(videoId: string, watchedSeconds: number) {
  const user = (await getCurrentUser()) ?? (await getStaffUserOrDemoFallback());
  if (!user) return;

  await prisma.videoViewLog.create({
    data: {
      organizationId: user.organizationId,
      videoId,
      viewerUserId: user.id,
      viewerName: user.name,
      viewerPhone: user.phone,
      watchedSeconds: Math.max(5, Math.round(watchedSeconds)),
    },
  });

  revalidatePath("/app/videos");
}

export async function toggleParentVideoConsentAction(formData: FormData) {
  const user = await getParentUserOrDemoFallback();
  if (!user || user.role !== "PARENT") return;

  const childId = String(formData.get("childId") || "");
  const nextConsent = formData.get("consent") === "true";

  const link = await prisma.parentChild.findFirst({
    where: { parentUserId: user.id, childId, organizationId: user.organizationId },
  });
  if (!link) return;

  await prisma.child.update({
    where: { id: childId },
    data: {
      videoConsent: nextConsent,
      videoConsentDate: nextConsent ? "19.12.2026" : null,
    },
  });

  revalidatePath("/portal/videos");
  revalidatePath("/app/videos");
  revalidatePath("/app/children");
}

export async function updateOrganizationSettingsAction(formData: FormData) {
  const user = await getStaffUserOrDemoFallback();
  if (!user || user.role !== "DIRECTOR") return;

  const name = String(formData.get("name") || user.organization.name).trim();
  const phone = String(formData.get("phone") || user.organization.phone).trim();
  const address = String(formData.get("address") || user.organization.address).trim();
  const workingDaysPerMonth = Number(formData.get("workingDaysPerMonth") || 22);
  const excusedMode = String(formData.get("excusedMode") || "DAILY_RATE");
  const excusedPercentPerDay = Number(formData.get("excusedPercentPerDay") || 4.5);
  const minConsecutiveExcused = Number(formData.get("minConsecutiveExcused") || 2);
  const maxMonthlyReductionPct = Number(formData.get("maxMonthlyReductionPct") || 50);
  const incomeTaxRate = Number(formData.get("incomeTaxRate") || 12);
  const socialTaxRate = Number(formData.get("socialTaxRate") || 12);
  const taxRegime = String(formData.get("taxRegime") || "TURNOVER");
  const turnoverTaxRate = Number(formData.get("turnoverTaxRate") || 4);
  const vatRate = Number(formData.get("vatRate") || 12);
  const profitTaxRate = Number(formData.get("profitTaxRate") || 15);
  const videoRetentionDays = Number(formData.get("videoRetentionDays") || 60);

  await prisma.organization.update({
    where: { id: user.organizationId },
    data: {
      name,
      phone,
      address,
      workingDaysPerMonth,
      excusedMode,
      excusedPercentPerDay,
      minConsecutiveExcused,
      maxMonthlyReductionPct,
      incomeTaxRate,
      socialTaxRate,
      taxRegime,
      turnoverTaxRate,
      vatRate,
      profitTaxRate,
      videoRetentionDays,
    },
  });

  await prisma.auditLog.create({
    data: {
      organizationId: user.organizationId,
      module: "SETTINGS",
      actorName: user.name,
      action: "Bog'cha sozlamalari yangilandi",
      details: `Ish kunlari: ${workingDaysPerMonth}, Soliq rejimi: ${taxRegime}, Video saqlash: ${videoRetentionDays} kun`,
    },
  });

  revalidatePath("/app/settings");
  revalidatePath("/app/taxes");
  revalidatePath("/app");
}
