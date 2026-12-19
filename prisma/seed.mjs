import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

function countQualifyingExcusedDays(datesSorted, minConsecutive) {
  if (datesSorted.length === 0) return 0;
  if (minConsecutive <= 1) return datesSorted.length;
  const streaks = [];
  let current = [datesSorted[0]];
  for (let i = 1; i < datesSorted.length; i++) {
    const prev = new Date(datesSorted[i - 1]);
    const curr = new Date(datesSorted[i]);
    const diffDays = Math.round((curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays <= 2) {
      current.push(datesSorted[i]);
    } else {
      streaks.push(current);
      current = [datesSorted[i]];
    }
  }
  streaks.push(current);
  return streaks
    .filter((s) => s.length >= minConsecutive)
    .reduce((sum, s) => sum + s.length, 0);
}

function calculateChildMonthlyCharge(input) {
  const lines = [{ label: `Asosiy tarif (${input.tariffName})`, amount: input.tariffAmount }];
  let discountAmount = 0;
  if (input.discountType) {
    if (input.discountType.kind === "PERCENT") {
      const d = Math.round((input.tariffAmount * input.discountType.value) / 100);
      discountAmount += d;
      lines.push({ label: `${input.discountType.name} (${input.discountType.value}%)`, amount: -d });
    } else {
      const d = Math.round(input.discountType.value);
      discountAmount += d;
      lines.push({ label: input.discountType.name, amount: -d });
    }
  }
  if (input.customDiscount && input.customDiscount > 0) {
    discountAmount += input.customDiscount;
    lines.push({ label: "Maxsus individual chegirma", amount: -input.customDiscount });
  }
  const netTariffAfterDiscount = Math.max(0, input.tariffAmount - discountAmount);
  const qualifyingDays = countQualifyingExcusedDays(input.excusedDatesSorted, input.minConsecutiveExcused);
  let rawReduction = 0;
  if (qualifyingDays > 0) {
    if (input.excusedMode === "FIXED_PERCENT") {
      rawReduction = Math.round((netTariffAfterDiscount * (input.excusedPercentPerDay * qualifyingDays)) / 100);
    } else {
      const dailyRate = netTariffAfterDiscount / Math.max(1, input.workingDaysPerMonth);
      rawReduction = Math.round(dailyRate * qualifyingDays);
    }
  }
  const maxAllowedReduction = Math.round((netTariffAfterDiscount * input.maxMonthlyReductionPct) / 100);
  const excusedReduction = Math.min(rawReduction, maxAllowedReduction);
  if (excusedReduction > 0) {
    lines.push({ label: `Sababli ${qualifyingDays} kun qayta hisoblandi`, amount: -excusedReduction });
  }
  let clubFeesAmount = 0;
  for (const club of input.activeClubs) {
    clubFeesAmount += club.monthlyPrice;
    lines.push({ label: `To'garak: ${club.name}`, amount: club.monthlyPrice });
  }
  const totalAmount = Math.max(0, input.tariffAmount - discountAmount - excusedReduction + clubFeesAmount);
  return {
    tariffAmount: input.tariffAmount,
    discountAmount,
    excusedDaysCount: qualifyingDays,
    excusedReduction,
    clubFeesAmount,
    totalAmount,
    lines,
  };
}

function calculatePayrollRow(params) {
  let baseCalculated = 0;
  if (params.payType === "DAILY") {
    baseCalculated = Math.round(params.baseRate * params.daysWorked);
  } else if (params.payType === "HOURLY") {
    baseCalculated = Math.round(params.baseRate * params.hoursWorked);
  } else {
    baseCalculated = Math.round((params.baseRate * params.daysWorked) / Math.max(1, params.workingDaysInMonth));
  }
  const gross = Math.max(0, baseCalculated + params.bonus - params.penalty);
  const incomeTax = Math.round((gross * params.incomeTaxRate) / 100);
  const netToHand = Math.max(0, gross - incomeTax - params.advance);
  const socialTax = Math.round((gross * params.socialTaxRate) / 100);
  return { baseCalculated, gross, incomeTax, netToHand, socialTax };
}

export async function seedDatabase() {
  console.log("🌱 Quyoshcha demo ma'lumotlari yuklanmoqda...");

  await prisma.videoViewLog.deleteMany();
  await prisma.videoClip.deleteMany();
  await prisma.announcement.deleteMany();
  await prisma.chatMessage.deleteMany();
  await prisma.weeklyMenu.deleteMany();
  await prisma.dish.deleteMany();
  await prisma.clubAttendance.deleteMany();
  await prisma.clubEnrollment.deleteMany();
  await prisma.club.deleteMany();
  await prisma.assetItem.deleteMany();
  await prisma.foodMovement.deleteMany();
  await prisma.foodBatch.deleteMany();
  await prisma.foodItem.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.financeTransaction.deleteMany();
  await prisma.payrollItem.deleteMany();
  await prisma.payrollRun.deleteMany();
  await prisma.staffAttendance.deleteMany();
  await prisma.employee.deleteMany();
  await prisma.absenceNotice.deleteMany();
  await prisma.childAttendance.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.monthlyCharge.deleteMany();
  await prisma.parentChild.deleteMany();
  await prisma.child.deleteMany();
  await prisma.discountType.deleteMany();
  await prisma.tariff.deleteMany();
  await prisma.group.deleteMany();
  await prisma.user.deleteMany();
  await prisma.branch.deleteMany();
  await prisma.organization.deleteMany();
  await prisma.lead.deleteMany();

  const passwordHash = await bcrypt.hash("demo1234", 10);

  const org = await prisma.organization.create({
    data: {
      name: "Quyoshcha Xususiy Bolalar Bog'chasi (DEMO)",
      phone: "+998 71 200 45 67",
      address: "Toshkent sh., Yunusobod tumani, Bog'ishamol ko'chasi, 42-uy",
      inn: "309812456",
      bankAccount: "20208000905412345001",
      mfo: "01095",
      bankName: "Kapitalbank ATB Yunusobod filiali",
      workingDaysPerMonth: 22,
      excusedMode: "DAILY_RATE",
      excusedPercentPerDay: 4.5,
      minConsecutiveExcused: 2,
      maxMonthlyReductionPct: 50,
      docRequiredAfterDays: 3,
      incomeTaxRate: 12,
      socialTaxRate: 12,
      taxRegime: "TURNOVER",
      turnoverTaxRate: 4,
      expiryAlertDays: 7,
      videoRetentionDays: 60,
    },
  });

  const mainBranch = await prisma.branch.create({
    data: {
      organizationId: org.id,
      name: "Yunusobod (Asosiy filial)",
      address: "Yunusobod-12, Bog'ishamol ko'chasi 42",
      phone: "+998 71 200 45 67",
      isMain: true,
    },
  });

  await prisma.branch.create({
    data: {
      organizationId: org.id,
      name: "Chilonzor filiali",
      address: "Chilonzor-9, Qatortol ko'chasi 18",
      phone: "+998 71 200 45 68",
      isMain: false,
    },
  });

  const director = await prisma.user.create({
    data: {
      organizationId: org.id,
      branchId: mainBranch.id,
      name: "Dilnoza Karimova",
      phone: "+998901112233",
      email: "direktor@quyoshcha.uz",
      passwordHash,
      role: "DIRECTOR",
    },
  });

  await prisma.user.create({
    data: {
      organizationId: org.id,
      branchId: mainBranch.id,
      name: "Jamshid Toshmatov",
      phone: "+998901112244",
      email: "hisobchi@quyoshcha.uz",
      passwordHash,
      role: "ACCOUNTANT",
    },
  });

  const teacher1 = await prisma.user.create({
    data: {
      organizationId: org.id,
      branchId: mainBranch.id,
      name: "Malika Rustamova",
      phone: "+998901112255",
      email: "malika@quyoshcha.uz",
      passwordHash,
      role: "TEACHER",
    },
  });

  const teacher2 = await prisma.user.create({
    data: {
      organizationId: org.id,
      branchId: mainBranch.id,
      name: "Gulnoza Saidova",
      phone: "+998901112256",
      passwordHash,
      role: "TEACHER",
    },
  });

  await prisma.user.create({
    data: {
      organizationId: org.id,
      branchId: mainBranch.id,
      name: "Zulfiya Xolmatova",
      phone: "+998901112266",
      passwordHash,
      role: "COOK",
    },
  });

  await prisma.user.create({
    data: {
      organizationId: org.id,
      branchId: mainBranch.id,
      name: "Bahodir Sobirov",
      phone: "+998901112277",
      passwordHash,
      role: "STOREKEEPER",
    },
  });

  const clubTeacher = await prisma.user.create({
    data: {
      organizationId: org.id,
      branchId: mainBranch.id,
      name: "Azizbek Nurmatov",
      phone: "+998901112288",
      passwordHash,
      role: "CLUB_TEACHER",
    },
  });

  const parent1 = await prisma.user.create({
    data: {
      organizationId: org.id,
      name: "Nargiza Abdullayeva",
      phone: "+998909991122",
      passwordHash,
      role: "PARENT",
      activeSessions: 1,
    },
  });

  const parent2 = await prisma.user.create({
    data: {
      organizationId: org.id,
      name: "Sherzod Rahimov",
      phone: "+998909993344",
      passwordHash,
      role: "PARENT",
      activeSessions: 2,
    },
  });

  const parent3 = await prisma.user.create({
    data: {
      organizationId: org.id,
      name: "Sevara Umarova",
      phone: "+998909995566",
      passwordHash,
      role: "PARENT",
    },
  });

  const groupYulduzcha = await prisma.group.create({
    data: {
      organizationId: org.id,
      branchId: mainBranch.id,
      name: "Yulduzcha",
      ageRange: "5–6 yosh (Maktabga tayyorlov)",
      capacity: 15,
      teacherUserId: teacher1.id,
      teacherName: teacher1.name,
      roomName: "101-xona (1-qavat)",
    },
  });

  const groupKapalak = await prisma.group.create({
    data: {
      organizationId: org.id,
      branchId: mainBranch.id,
      name: "Kapalak",
      ageRange: "3–4 yosh (O'rta guruh)",
      capacity: 15,
      teacherUserId: teacher2.id,
      teacherName: teacher2.name,
      roomName: "102-xona (1-qavat)",
    },
  });

  const tariffFull = await prisma.tariff.create({
    data: {
      organizationId: org.id,
      name: "To'liq kun (08:00–18:00)",
      monthlyAmount: 2200000,
      description: "4 mahal issiq ovqat va asosiy mashg'ulotlar ichida",
    },
  });

  const tariffHalf = await prisma.tariff.create({
    data: {
      organizationId: org.id,
      name: "Yarim kun (08:00–13:00)",
      monthlyAmount: 1400000,
      description: "Nonushta va tushlik bilan tushgacha guruh",
    },
  });

  const discountSibling = await prisma.discountType.create({
    data: {
      organizationId: org.id,
      name: "Aka-uka / opa-singil chegirmasi",
      kind: "PERCENT",
      value: 10,
    },
  });

  const discountLoyalty = await prisma.discountType.create({
    data: {
      organizationId: org.id,
      name: "Ijtimoiy / Ko'p bolali oila",
      kind: "FIXED",
      value: 200000,
    },
  });

  const childrenSpecs = [
    { name: "Abdullayev Amirbek", birth: "14.03.2021", group: groupYulduzcha, tariff: tariffFull, discount: null, allergies: ["milk", "nuts"], consent: true, notes: "Sut va yong'oqqa allergiyasi bor, alohida parhez nazoratda." },
    { name: "Abdullayeva Yasmina", birth: "22.07.2022", group: groupKapalak, tariff: tariffFull, discount: discountSibling, allergies: [], consent: true, notes: "Amirbekning singlisi (10% chegirma)." },
    { name: "Rahimov Muhammadali", birth: "05.01.2021", group: groupYulduzcha, tariff: tariffFull, discount: null, allergies: ["eggs"], consent: true, notes: "Shaxmatga juda qiziqadi." },
    { name: "Umarova Soliha", birth: "19.09.2021", group: groupYulduzcha, tariff: tariffFull, discount: null, allergies: [], consent: false, notes: "Ota-onasi umumiy videolarga rozilik bermagan." },
    { name: "Karimov Biloliddin", birth: "11.05.2021", group: groupYulduzcha, tariff: tariffFull, discount: null, allergies: [], consent: true },
    { name: "Tursunova Madinabonu", birth: "30.11.2020", group: groupYulduzcha, tariff: tariffFull, discount: discountLoyalty, allergies: [], consent: true },
    { name: "Yo'ldoshev Javohir", birth: "08.04.2021", group: groupYulduzcha, tariff: tariffFull, discount: null, allergies: ["fish"], consent: true },
    { name: "Ismoilova Ziyoda", birth: "17.02.2021", group: groupYulduzcha, tariff: tariffHalf, discount: null, allergies: [], consent: true },
    { name: "Mirzayev Kamronbek", birth: "25.06.2021", group: groupYulduzcha, tariff: tariffFull, discount: null, allergies: [], consent: true },
    { name: "Oripova Mumtozbegim", birth: "03.08.2021", group: groupYulduzcha, tariff: tariffFull, discount: null, allergies: [], consent: true },
    { name: "Qodirov Firdavs", birth: "12.10.2020", group: groupYulduzcha, tariff: tariffFull, discount: null, allergies: [], consent: true },
    { name: "Sodiqova Imona", birth: "29.12.2020", group: groupYulduzcha, tariff: tariffFull, discount: null, allergies: ["gluten"], consent: true },
    { name: "Ergashev Zubayr", birth: "07.03.2021", group: groupYulduzcha, tariff: tariffFull, discount: null, allergies: [], consent: true },
    { name: "Nazarova Safiya", birth: "15.04.2022", group: groupKapalak, tariff: tariffFull, discount: null, allergies: [], consent: true },
    { name: "Xoliqov Mustafo", birth: "21.08.2022", group: groupKapalak, tariff: tariffFull, discount: null, allergies: [], consent: true },
    { name: "Hamidova Hadicha", birth: "09.01.2023", group: groupKapalak, tariff: tariffFull, discount: null, allergies: ["milk"], consent: true },
    { name: "Shermatov Abrorbek", birth: "16.05.2022", group: groupKapalak, tariff: tariffFull, discount: null, allergies: [], consent: true },
    { name: "Jo'rayeva Rayhona", birth: "28.09.2022", group: groupKapalak, tariff: tariffHalf, discount: null, allergies: [], consent: true },
    { name: "Bozorov Asilbek", birth: "04.11.2022", group: groupKapalak, tariff: tariffFull, discount: null, allergies: [], consent: true },
    { name: "Salimova Maryam", birth: "13.02.2023", group: groupKapalak, tariff: tariffFull, discount: discountSibling, allergies: [], consent: true },
    { name: "Salimov Ibrohim", birth: "19.06.2021", group: groupYulduzcha, tariff: tariffFull, discount: null, allergies: [], consent: true },
    { name: "G'aniyeva Muslima", birth: "24.07.2022", group: groupKapalak, tariff: tariffFull, discount: null, allergies: [], consent: false },
    { name: "Alimov Temurbek", birth: "02.03.2022", group: groupKapalak, tariff: tariffFull, discount: null, allergies: [], consent: true },
    { name: "Rustamova E'zoza", birth: "10.10.2022", group: groupKapalak, tariff: tariffFull, discount: null, allergies: [], consent: true },
    { name: "Mahmudov Sanjarbek", birth: "18.12.2022", group: groupKapalak, tariff: tariffHalf, discount: null, allergies: [], consent: true },
  ];

  const createdChildren = [];
  for (const c of childrenSpecs) {
    const child = await prisma.child.create({
      data: {
        organizationId: org.id,
        branchId: mainBranch.id,
        groupId: c.group.id,
        tariffId: c.tariff.id,
        discountTypeId: c.discount ? c.discount.id : null,
        fullName: c.name,
        birthDate: c.birth,
        enrolledDate: "02.09.2026",
        status: "ACTIVE",
        allergiesJson: JSON.stringify(c.allergies),
        videoConsent: c.consent,
        videoConsentDate: c.consent ? "05.09.2026" : null,
        notes: c.notes || null,
      },
      include: { tariff: true, discountType: true, group: true },
    });
    createdChildren.push(child);
  }

  await prisma.parentChild.createMany({
    data: [
      { organizationId: org.id, parentUserId: parent1.id, childId: createdChildren[0].id, relation: "Onasi" },
      { organizationId: org.id, parentUserId: parent1.id, childId: createdChildren[1].id, relation: "Onasi" },
      { organizationId: org.id, parentUserId: parent2.id, childId: createdChildren[2].id, relation: "Otasi" },
      { organizationId: org.id, parentUserId: parent3.id, childId: createdChildren[3].id, relation: "Onasi" },
    ],
  });

  const clubEnglish = await prisma.club.create({
    data: {
      organizationId: org.id,
      name: "Kids English (O'yin orqali ingliz tili)",
      description: "Qo'shiqlar, kartochkalar va interaktiv o'yinlar orqali ingliz tilida so'zlashuv",
      teacherUserId: clubTeacher.id,
      teacherName: clubTeacher.name,
      schedule: "Dushanba, Chorshanba, Juma • 15:30",
      monthlyPrice: 300000,
      capacity: 14,
      ageRange: "4–6 yosh",
      isActive: true,
    },
  });

  const clubChess = await prisma.club.create({
    data: {
      organizationId: org.id,
      name: "Mental arifmetika va Shaxmat",
      description: "Mantiqiy fikrlash, diqqat va tezkor hisoblash ko'nikmalarini rivojlantirish",
      teacherUserId: clubTeacher.id,
      teacherName: clubTeacher.name,
      schedule: "Seshanba, Payshanba • 16:00",
      monthlyPrice: 280000,
      capacity: 12,
      ageRange: "5–6 yosh",
      isActive: true,
    },
  });

  const clubGym = await prisma.club.create({
    data: {
      organizationId: org.id,
      name: "Bolalar gimnastikasi va raqs",
      description: "Chiniqtirish, egiluvchanlik va ritmika mashg'ulotlari",
      teacherName: "Nilufar Jo'rayeva",
      schedule: "Seshanba, Payshanba, Shanba • 11:00",
      monthlyPrice: 250000,
      capacity: 15,
      ageRange: "3–6 yosh",
      isActive: true,
    },
  });

  for (const idx of [0, 2, 4, 5, 6, 8, 9, 10]) {
    await prisma.clubEnrollment.create({
      data: {
        organizationId: org.id,
        clubId: clubEnglish.id,
        childId: createdChildren[idx].id,
        status: "ACTIVE",
        startMonth: "2026-10",
      },
    });
  }

  await prisma.clubEnrollment.createMany({
    data: [
      { organizationId: org.id, clubId: clubChess.id, childId: createdChildren[0].id, status: "ACTIVE", startMonth: "2026-11" },
      { organizationId: org.id, clubId: clubChess.id, childId: createdChildren[2].id, status: "ACTIVE", startMonth: "2026-10" },
      { organizationId: org.id, clubId: clubGym.id, childId: createdChildren[1].id, status: "ACTIVE", startMonth: "2026-11" },
      { organizationId: org.id, clubId: clubGym.id, childId: createdChildren[3].id, status: "PENDING", startMonth: "2026-12" },
      { organizationId: org.id, clubId: clubChess.id, childId: createdChildren[7].id, status: "PENDING", startMonth: "2026-12" },
    ],
  });

  const decDays = [
    "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05",
    "2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10", "2026-12-11", "2026-12-12",
    "2026-12-14", "2026-12-15", "2026-12-16", "2026-12-17", "2026-12-18", "2026-12-19",
  ];

  const attendanceBatch = [];
  for (let cIdx = 0; cIdx < createdChildren.length; cIdx++) {
    const child = createdChildren[cIdx];
    for (let dIdx = 0; dIdx < decDays.length; dIdx++) {
      const date = decDays[dIdx];
      let status = "PRESENT";
      let arrivalTime = "08:15";
      let reason = null;
      let hasDoc = false;

      if (cIdx === 0 && (date === "2026-12-08" || date === "2026-12-09" || date === "2026-12-10")) {
        status = "EXCUSED";
        arrivalTime = null;
        reason = "ILLNESS";
        hasDoc = true;
      } else if (cIdx === 0 && date === "2026-12-18") {
        status = "LATE";
        arrivalTime = "09:20";
      } else if (cIdx === 2 && (date === "2026-12-15" || date === "2026-12-16")) {
        status = "UNEXCUSED";
        arrivalTime = null;
      } else if (cIdx === 5 && (date === "2026-12-02" || date === "2026-12-03" || date === "2026-12-04" || date === "2026-12-05")) {
        status = "EXCUSED";
        arrivalTime = null;
        reason = "ILLNESS";
        hasDoc = true;
      } else if ((cIdx + dIdx) % 19 === 0) {
        status = "LATE";
        arrivalTime = "09:12";
      } else if ((cIdx + dIdx) % 29 === 0) {
        status = "UNEXCUSED";
        arrivalTime = null;
      }

      attendanceBatch.push({
        organizationId: org.id,
        childId: child.id,
        groupId: child.groupId,
        date,
        status,
        arrivalTime,
        reason,
        hasDoc,
        markedByName: child.group.teacherName,
      });
    }
  }
  await prisma.childAttendance.createMany({ data: attendanceBatch });

  await prisma.absenceNotice.createMany({
    data: [
      {
        organizationId: org.id,
        childId: createdChildren[0].id,
        parentUserId: parent1.id,
        parentName: parent1.name,
        startDate: "2026-12-21",
        endDate: "2026-12-22",
        reason: "FAMILY",
        comment: "Buvilarinikiga viloyatga borib kelamiz, dushanba-seshanba kelolmaydi.",
        hasPhoto: false,
        status: "PENDING",
      },
      {
        organizationId: org.id,
        childId: createdChildren[2].id,
        parentUserId: parent2.id,
        parentName: parent2.name,
        startDate: "2026-12-19",
        endDate: "2026-12-19",
        reason: "ILLNESS",
        comment: "Harorati biroz chiqdi, poliklinikadan ma'lumotnoma ilova qilindi.",
        hasPhoto: true,
        status: "PENDING",
      },
    ],
  });

  const allEnrollments = await prisma.clubEnrollment.findMany({
    where: { organizationId: org.id, status: "ACTIVE" },
    include: { club: true },
  });

  let totalDecParentIncome = 0;
  for (let i = 0; i < createdChildren.length; i++) {
    const child = createdChildren[i];
    const excusedAtt = attendanceBatch
      .filter((a) => a.childId === child.id && a.status === "EXCUSED")
      .map((a) => a.date)
      .sort();

    const childClubs = allEnrollments
      .filter((e) => e.childId === child.id)
      .map((e) => ({ name: e.club.name, monthlyPrice: e.club.monthlyPrice }));

    const calc = calculateChildMonthlyCharge({
      tariffName: child.tariff.name,
      tariffAmount: child.tariff.monthlyAmount,
      discountType: child.discountType,
      customDiscount: child.customDiscount,
      excusedDatesSorted: excusedAtt,
      workingDaysPerMonth: org.workingDaysPerMonth,
      excusedMode: org.excusedMode,
      excusedPercentPerDay: org.excusedPercentPerDay,
      minConsecutiveExcused: org.minConsecutiveExcused,
      maxMonthlyReductionPct: org.maxMonthlyReductionPct,
      activeClubs: childClubs,
    });

    await prisma.monthlyCharge.create({
      data: {
        organizationId: org.id,
        childId: child.id,
        month: "2026-12",
        tariffAmount: calc.tariffAmount,
        discountAmount: calc.discountAmount,
        excusedDaysCount: calc.excusedDaysCount,
        excusedReduction: calc.excusedReduction,
        clubFeesAmount: calc.clubFeesAmount,
        totalAmount: calc.totalAmount,
        linesJson: JSON.stringify(calc.lines),
        dueDate: "10.12.2026",
      },
    });

    let paidAmt = calc.totalAmount;
    if (i === 0) paidAmt = 2000000;
    else if (i === 2) paidAmt = 1000000;
    else if (i === 7) paidAmt = 0;
    else if (i === 11) paidAmt = 1200000;
    else if (i === 16) paidAmt = 900000;
    else if (i === 22) paidAmt = 0;

    if (paidAmt > 0) {
      totalDecParentIncome += paidAmt;
      const methods = ["CARD", "CASH", "CLICK", "PAYME", "BANK"];
      const method = methods[i % methods.length];
      await prisma.payment.create({
        data: {
          organizationId: org.id,
          childId: child.id,
          month: "2026-12",
          amount: paidAmt,
          date: `2026-12-0${(i % 8) + 1}`,
          method,
          comment: paidAmt < calc.totalAmount ? "Qisman to'lov qabul qilindi" : "Dekabr oyi uchun to'liq to'lov",
          recordedByName: "Jamshid Toshmatov",
        },
      });
    }
  }

  const employeesData = [
    { name: "Dilnoza Karimova", pos: "Direktor", phone: "+998901112233", type: "MONTHLY", rate: 7500000, hours: "08:30 - 18:00", userId: director.id },
    { name: "Jamshid Toshmatov", pos: "Bosh hisobchi", phone: "+998901112244", type: "MONTHLY", rate: 5500000, hours: "09:00 - 18:00" },
    { name: "Malika Rustamova", pos: "Katta tarbiyachi (Yulduzcha)", phone: "+998901112255", type: "MONTHLY", rate: 4800000, hours: "08:00 - 17:30", group: "Yulduzcha", userId: teacher1.id },
    { name: "Gulnoza Saidova", pos: "Tarbiyachi (Kapalak)", phone: "+998901112256", type: "MONTHLY", rate: 4500000, hours: "08:00 - 17:30", group: "Kapalak", userId: teacher2.id },
    { name: "Shahnoza Qosimova", pos: "Yordamchi tarbiyachi (Enaga)", phone: "+998903451234", type: "MONTHLY", rate: 3200000, hours: "08:00 - 18:00", group: "Kapalak" },
    { name: "Zulfiya Xolmatova", pos: "Bosh oshpaz", phone: "+998901112266", type: "DAILY", rate: 210000, hours: "07:00 - 16:00" },
    { name: "Bahodir Sobirov", pos: "Xo'jalik mudiri", phone: "+998901112277", type: "MONTHLY", rate: 3800000, hours: "08:30 - 17:30" },
    { name: "Azizbek Nurmatov", pos: "To'garak o'qituvchisi", phone: "+998901112288", type: "HOURLY", rate: 85000, hours: "15:00 - 18:00", userId: clubTeacher.id },
  ];

  const createdEmployees = [];
  for (const e of employeesData) {
    const emp = await prisma.employee.create({
      data: {
        organizationId: org.id,
        branchId: mainBranch.id,
        userId: e.userId || null,
        fullName: e.name,
        position: e.pos,
        phone: e.phone,
        hireDate: "01.08.2026",
        payType: e.type,
        baseRate: e.rate,
        workingHours: e.hours,
        groupName: e.group || null,
      },
    });
    createdEmployees.push(emp);

    for (const d of decDays) {
      await prisma.staffAttendance.create({
        data: {
          organizationId: org.id,
          employeeId: emp.id,
          date: d,
          status: "PRESENT",
          arrivalTime: "07:55",
          hoursWorked: e.type === "HOURLY" ? 3 : 8,
        },
      });
    }
  }

  const decPayroll = await prisma.payrollRun.create({
    data: {
      organizationId: org.id,
      month: "2026-12",
      workingDays: 22,
      status: "DRAFT",
    },
  });

  for (let idx = 0; idx < createdEmployees.length; idx++) {
    const emp = createdEmployees[idx];
    const daysWorked = idx === 4 ? 20 : 22;
    const hoursWorked = emp.payType === "HOURLY" ? 42 : daysWorked * 8;
    const bonus = idx === 2 ? 400000 : 0;
    const advance = idx % 2 === 0 ? 1000000 : 500000;
    const row = calculatePayrollRow({
      payType: emp.payType,
      baseRate: emp.baseRate,
      workingDaysInMonth: 22,
      daysWorked,
      hoursWorked,
      bonus,
      penalty: 0,
      advance,
      incomeTaxRate: 12,
      socialTaxRate: 12,
    });

    await prisma.payrollItem.create({
      data: {
        organizationId: org.id,
        payrollRunId: decPayroll.id,
        employeeId: emp.id,
        daysWorked,
        hoursWorked,
        baseCalculated: row.baseCalculated,
        bonus,
        penalty: 0,
        advance,
        gross: row.gross,
        incomeTax: row.incomeTax,
        netToHand: row.netToHand,
        socialTax: row.socialTax,
      },
    });
  }

  const historicalMonths = [
    { ym: "2026-07", incCash: 16500000, incBank: 21000000, payroll: 24500000, food: 6800000, rent: 5000000, util: 1400000 },
    { ym: "2026-08", incCash: 18000000, incBank: 23500000, payroll: 24800000, food: 7100000, rent: 5000000, util: 1350000 },
    { ym: "2026-09", incCash: 21000000, incBank: 27800000, payroll: 26200000, food: 7900000, rent: 5000000, util: 1500000 },
    { ym: "2026-10", incCash: 22400000, incBank: 29500000, payroll: 26800000, food: 8200000, rent: 5000000, util: 1750000 },
    { ym: "2026-11", incCash: 23100000, incBank: 31200000, payroll: 27400000, food: 8500000, rent: 5000000, util: 2100000 },
  ];

  const financeBatch = [];
  for (const hm of historicalMonths) {
    financeBatch.push(
      { organizationId: org.id, branchId: mainBranch.id, type: "INCOME", category: "OTA_ONA_TOLOVI", amount: hm.incCash, date: `${hm.ym}-10`, method: "CASH", comment: `${hm.ym} ota-onalar naqd to'lovlari`, createdByName: "Jamshid Toshmatov" },
      { organizationId: org.id, branchId: mainBranch.id, type: "INCOME", category: "OTA_ONA_TOLOVI", amount: hm.incBank, date: `${hm.ym}-12`, method: "BANK", comment: `${hm.ym} terminal va karta orqali to'lovlar`, createdByName: "Jamshid Toshmatov" },
      { organizationId: org.id, branchId: mainBranch.id, type: "EXPENSE", category: "ISH_HAQI", amount: hm.payroll, date: `${hm.ym}-25`, method: "BANK", comment: `${hm.ym} xodimlar ish haqi`, createdByName: "Jamshid Toshmatov" },
      { organizationId: org.id, branchId: mainBranch.id, type: "EXPENSE", category: "OZIQ_OVQAT", amount: hm.food, date: `${hm.ym}-15`, method: "CASH", comment: `${hm.ym} oziq-ovqat ta'minoti`, createdByName: "Bahodir Sobirov" },
      { organizationId: org.id, branchId: mainBranch.id, type: "EXPENSE", category: "IJARA", amount: hm.rent, date: `${hm.ym}-05`, method: "BANK", comment: `${hm.ym} bino ijarasi`, createdByName: "Jamshid Toshmatov" },
      { organizationId: org.id, branchId: mainBranch.id, type: "EXPENSE", category: "KOMMUNAL", amount: hm.util, date: `${hm.ym}-18`, method: "BANK", comment: `${hm.ym} elektr, gaz va suv`, createdByName: "Jamshid Toshmatov" }
    );
  }

  const decCashIncome = Math.round(totalDecParentIncome * 0.38);
  const decBankIncome = totalDecParentIncome - decCashIncome;
  financeBatch.push(
    { organizationId: org.id, branchId: mainBranch.id, type: "INCOME", category: "OTA_ONA_TOLOVI", amount: decCashIncome, date: "2026-12-08", method: "CASH", comment: "Dekabr oyi naqd ota-ona to'lovlari", createdByName: "Jamshid Toshmatov" },
    { organizationId: org.id, branchId: mainBranch.id, type: "INCOME", category: "OTA_ONA_TOLOVI", amount: decBankIncome, date: "2026-12-10", method: "BANK", comment: "Dekabr oyi terminal / Click / Payme tushumlari", createdByName: "Jamshid Toshmatov" },
    { organizationId: org.id, branchId: mainBranch.id, type: "INCOME", category: "TOGARAK_TOLOVI", amount: 3460000, date: "2026-12-11", method: "BANK", comment: "Qo'shimcha to'garaklar tushumi", createdByName: "Jamshid Toshmatov" },
    { organizationId: org.id, branchId: mainBranch.id, type: "EXPENSE", category: "IJARA", amount: 5000000, date: "2026-12-05", method: "BANK", comment: "Dekabr oyi bino ijarasi", createdByName: "Jamshid Toshmatov" },
    { organizationId: org.id, branchId: mainBranch.id, type: "EXPENSE", category: "ISH_HAQI", amount: 14500000, date: "2026-12-15", method: "BANK", comment: "Dekabr oyi xodimlar avansi", createdByName: "Jamshid Toshmatov" },
    { organizationId: org.id, branchId: mainBranch.id, type: "EXPENSE", category: "OZIQ_OVQAT", amount: 6450000, date: "2026-12-12", method: "CASH", comment: "Dekabr 1-2 hafta oziq-ovqat xaridlari (FIFO kirim)", createdByName: "Bahodir Sobirov" },
    { organizationId: org.id, branchId: mainBranch.id, type: "EXPENSE", category: "KOMMUNAL", amount: 2350000, date: "2026-12-16", method: "BANK", comment: "Qishki isitish (gaz va elektr energiyasi)", createdByName: "Jamshid Toshmatov" },
    { organizationId: org.id, branchId: mainBranch.id, type: "EXPENSE", category: "XOJALIK", amount: 890000, date: "2026-12-14", method: "CASH", comment: "Gigiyena vositalari va qog'oz sochiqlar", createdByName: "Bahodir Sobirov" }
  );
  await prisma.financeTransaction.createMany({ data: financeBatch });

  const foodSpecs = [
    { name: "Mol go'shti (lahm)", unit: "kg", min: 10, cat: "Go'sht", b1Qty: 8, b1Rem: 3.5, price: 98000, exp: "2026-12-22", sup: "Halol Go'sht MChJ" },
    { name: "Sut 3.2% (Pasterizatsiyalangan)", unit: "l", min: 15, cat: "Sut mahsulotlari", b1Qty: 24, b1Rem: 9, price: 11500, exp: "2026-12-21", sup: "PureMilky Toshkent" },
    { name: "Sariyog' 82.5%", unit: "kg", min: 5, cat: "Sut mahsulotlari", b1Qty: 10, b1Rem: 6.5, price: 115000, exp: "2027-01-25", sup: "PureMilky Toshkent" },
    { name: "Alanga guruchi", unit: "kg", min: 20, cat: "Don mahsulotlari", b1Qty: 50, b1Rem: 34, price: 24000, exp: "2027-06-01", sup: "Xorazm Don Savdo" },
    { name: "Tuxum (1-toifa)", unit: "dona", min: 60, cat: "Tuxum", b1Qty: 180, b1Rem: 45, price: 1600, exp: "2026-12-29", sup: "Chinoz Parranda" },
    { name: "Kartoshka", unit: "kg", min: 25, cat: "Sabzavot", b1Qty: 80, b1Rem: 52, price: 6500, exp: "2027-02-15", sup: "Qo'yliq ulgurji bozor" },
    { name: "Qizil olma (Baxmal)", unit: "kg", min: 15, cat: "Mevalar", b1Qty: 40, b1Rem: 24, price: 14000, exp: "2027-01-12", sup: "Qo'yliq ulgurji bozor" },
  ];

  for (const f of foodSpecs) {
    const item = await prisma.foodItem.create({
      data: {
        organizationId: org.id,
        name: f.name,
        unit: f.unit,
        minLevel: f.min,
        category: f.cat,
      },
    });

    await prisma.foodBatch.create({
      data: {
        organizationId: org.id,
        foodItemId: item.id,
        dateIn: "2026-12-10",
        initialQty: f.b1Qty,
        remainingQty: f.b1Rem,
        unitPrice: f.price,
        supplier: f.sup,
        expiryDate: f.exp,
      },
    });

    const consumed = Number((f.b1Qty - f.b1Rem).toFixed(2));
    await prisma.foodMovement.createMany({
      data: [
        {
          organizationId: org.id,
          foodItemId: item.id,
          type: "IN",
          date: "2026-12-10",
          quantity: f.b1Qty,
          totalCost: Math.round(f.b1Qty * f.price),
          reason: "PURCHASE",
          supplier: f.sup,
          recordedByName: "Bahodir Sobirov",
        },
        {
          organizationId: org.id,
          foodItemId: item.id,
          type: "OUT",
          date: "2026-12-18",
          quantity: Math.max(1, Number((consumed / 3).toFixed(1))),
          totalCost: Math.round(Math.max(1, Number((consumed / 3).toFixed(1))) * f.price),
          reason: "DAILY_MEALS",
          recordedByName: "Zulfiya Xolmatova",
        },
        {
          organizationId: org.id,
          foodItemId: item.id,
          type: "OUT",
          date: "2026-12-19",
          quantity: Math.max(1, Number((consumed / 4).toFixed(1))),
          totalCost: Math.round(Math.max(1, Number((consumed / 4).toFixed(1))) * f.price),
          reason: "DAILY_MEALS",
          recordedByName: "Zulfiya Xolmatova",
        },
      ],
    });
  }

  await prisma.assetItem.createMany({
    data: [
      { organizationId: org.id, branchId: mainBranch.id, name: "Bolalar yog'och karavoti", roomOrGroup: "Yulduzcha yotoqxonasi", expectedQty: 15, countedQty: 15, condition: "GOOD" },
      { organizationId: org.id, branchId: mainBranch.id, name: "Ortopedik matras va choyshab to'plami", roomOrGroup: "Yulduzcha yotoqxonasi", expectedQty: 15, countedQty: 15, condition: "NEW" },
      { organizationId: org.id, branchId: mainBranch.id, name: "Bolalar yostig'i (gipoallergen)", roomOrGroup: "Kapalak yotoqxonasi", expectedQty: 15, countedQty: 14, condition: "GOOD", writeOffNote: "1 dona yirtilgani sabab almashtirishga topshirildi" },
      { organizationId: org.id, branchId: mainBranch.id, name: "4 kishilik ovqatlanish stoli", roomOrGroup: "Oshxona zali", expectedQty: 8, countedQty: 8, condition: "GOOD" },
      { organizationId: org.id, branchId: mainBranch.id, name: "Yog'och Montessori konstruktorlari", roomOrGroup: "Kapalak o'yin xonasi", expectedQty: 12, countedQty: 11, condition: "WORN" },
      { organizationId: org.id, branchId: mainBranch.id, name: "Bakteritsid havo tozalagich (Retsirkulyator)", roomOrGroup: "1-qavat yo'lak", expectedQty: 3, countedQty: 3, condition: "NEW" },
    ],
  });

  const dPorridge = await prisma.dish.create({
    data: { organizationId: org.id, name: "Sariyog'li sutli suli bo'tqasi", description: "Tabiiy sut va sariyog'da pishirilgan yumshoq bo'tqa", mealType: "Nonushta", allergensJson: JSON.stringify(["milk", "gluten"]), calories: 260 },
  });
  const dOmlet = await prisma.dish.create({
    data: { organizationId: org.id, name: "Bug'da pishgan pishloqli omlet va kakao", description: "Yumshoq tuxumli omlet va issiq sutli kakao", mealType: "Nonushta", allergensJson: JSON.stringify(["eggs", "milk"]), calories: 280 },
  });
  const dTvorog = await prisma.dish.create({
    data: { organizationId: org.id, name: "Mayizli tvorogli zapekanka", description: "Pechda pishirilgan shirin tvorog va smetana", mealType: "Nonushta", allergensJson: JSON.stringify(["milk", "eggs"]), calories: 270 },
  });
  const dSoup = await prisma.dish.create({
    data: { organizationId: org.id, name: "Sabzavotli tovuq sho'rva va kotlet", description: "Yengil tovuq bulyoni va kartoshka pyuresi bilan mol go'shtli kotlet", mealType: "Tushlik", allergensJson: JSON.stringify(["gluten"]), calories: 460 },
  });
  const dPlov = await prisma.dish.create({
    data: { organizationId: org.id, name: "Bolalar bayramona palovi va achichuk salat", description: "Yog'i kamaytibrilgan, yumshoq mol go'shtli osh", mealType: "Tushlik", allergensJson: JSON.stringify([]), calories: 490 },
  });
  const dFish = await prisma.dish.create({
    data: { organizationId: org.id, name: "Pechda pishgan baliq filesi va guruch", description: "Qiltanoqsiz oq baliq filesi sabzavotli garnir bilan", mealType: "Tushlik", allergensJson: JSON.stringify(["fish"]), calories: 420 },
  });
  const dNutBun = await prisma.dish.create({
    data: { organizationId: org.id, name: "Yong'oqli uy pishirig'i va mevali kompot", description: "Maydalangan yong'oq qo'shilgan bulochka va olma kompoti", mealType: "Poldnik", allergensJson: JSON.stringify(["nuts", "gluten", "eggs"]), calories: 240 },
  });
  const dFruit = await prisma.dish.create({
    data: { organizationId: org.id, name: "Mavsumiy mevalar assortisi va kefir", description: "Olma, banan bo'laklari va bio-kefir", mealType: "Poldnik", allergensJson: JSON.stringify(["milk"]), calories: 190 },
  });
  const dBuckwheat = await prisma.dish.create({
    data: { organizationId: org.id, name: "Go'shtli grechka va sabzavotli dimlama", description: "Temirga boy grechka va bug'da pishgan sabzavotlar", mealType: "Kechki ovqat", allergensJson: JSON.stringify([]), calories: 340 },
  });

  const week1Cells = {
    Dushanba: { Nonushta: [dPorridge.id], Tushlik: [dSoup.id], Poldnik: [dNutBun.id], "Kechki ovqat": [dBuckwheat.id] },
    Seshanba: { Nonushta: [dOmlet.id], Tushlik: [dPlov.id], Poldnik: [dFruit.id], "Kechki ovqat": [dBuckwheat.id] },
    Chorshanba: { Nonushta: [dTvorog.id], Tushlik: [dFish.id], Poldnik: [dNutBun.id], "Kechki ovqat": [dBuckwheat.id] },
    Payshanba: { Nonushta: [dPorridge.id], Tushlik: [dPlov.id], Poldnik: [dFruit.id], "Kechki ovqat": [dBuckwheat.id] },
    Juma: { Nonushta: [dOmlet.id], Tushlik: [dSoup.id], Poldnik: [dNutBun.id], "Kechki ovqat": [dBuckwheat.id] },
    Shanba: { Nonushta: [dTvorog.id], Tushlik: [dSoup.id], Poldnik: [dFruit.id], "Kechki ovqat": [dBuckwheat.id] },
  };

  await prisma.weeklyMenu.createMany({
    data: [
      {
        organizationId: org.id,
        weekStart: "2026-12-14",
        title: "Joriy hafta (14.12.2026 – 19.12.2026)",
        isPublished: true,
        cellsJson: JSON.stringify(week1Cells),
      },
      {
        organizationId: org.id,
        weekStart: "2026-12-21",
        title: "Kelasi hafta (21.12.2026 – 26.12.2026)",
        isPublished: true,
        cellsJson: JSON.stringify(week1Cells),
      },
    ],
  });

  await prisma.chatMessage.createMany({
    data: [
      {
        organizationId: org.id,
        childId: createdChildren[0].id,
        senderUserId: teacher1.id,
        senderName: "Malika Rustamova (Tarbiyachi)",
        senderRole: "TEACHER",
        text: "Assalomu alaykum Nargiza opa! Amirbek bugun ingliz tili mashg'ulotida juda faol qatnashdi va 10 ta yangi so'z yodladi 🌟",
        isReadByParent: true,
        isReadByStaff: true,
      },
      {
        organizationId: org.id,
        childId: createdChildren[0].id,
        senderUserId: parent1.id,
        senderName: "Nargiza Abdullayeva",
        senderRole: "PARENT",
        text: "Va alaykum assalom Malika opa! Rahmat katta, tushlikda sutli ovqat berilmadimi? Allergiyasi bor edi.",
        isReadByParent: true,
        isReadByStaff: true,
      },
      {
        organizationId: org.id,
        childId: createdChildren[0].id,
        senderUserId: teacher1.id,
        senderName: "Malika Rustamova (Tarbiyachi)",
        senderRole: "TEACHER",
        text: "Albatta, oshpazimiz Zulfiya opa Amirbek uchun sutsiz va yong'oqsiz alohida menyu tayyorlab berdilar. Hammasi nazoratda!",
        isReadByParent: false,
        isReadByStaff: true,
      },
    ],
  });

  await prisma.announcement.createMany({
    data: [
      {
        organizationId: org.id,
        groupId: null,
        groupName: "Barcha guruhlar",
        authorName: "Dilnoza Karimova",
        authorRole: "DIRECTOR",
        title: "🎄 Yangi yil ertagi bayram tadbiri haqida",
        body: "Hurmatli ota-onalar! 26-dekabr kuni soat 10:30 da bog'chamiz musiqa zalida «Qishki ertak» bayram dasturi bo'lib o'tadi. Bolajonlar bayram kiyimida kelishlarini so'raymiz.",
      },
      {
        organizationId: org.id,
        groupId: groupYulduzcha.id,
        groupName: "Yulduzcha",
        authorName: "Malika Rustamova",
        authorRole: "TEACHER",
        title: "📚 Maktabga tayyorlov ochiq darsi",
        body: "Yulduzcha guruhi bolalari bilan juma kuni harflar va mantiqiy o'yinlar bo'yicha qisqa video hisobot yuklaymiz.",
      },
    ],
  });

  const video1 = await prisma.videoClip.create({
    data: {
      organizationId: org.id,
      groupId: groupYulduzcha.id,
      groupName: "Yulduzcha",
      title: "Kids English va ijodiy rasm chizish mashg'uloti",
      description: "Bolajonlar ranglar va hayvonlar nomini ingliz tilida aytib, akvarelda rasm chizishdi.",
      videoUrl: "demo://classroom-english",
      thumbnailColor: "#1E5B54",
      durationSec: 52,
      uploadedByName: "Malika Rustamova",
      expiresAt: "17.02.2027",
      hasNonConsentWarning: true,
    },
  });

  const video2 = await prisma.videoClip.create({
    data: {
      organizationId: org.id,
      groupId: groupKapalak.id,
      groupName: "Kapalak",
      title: "Ertalabki badantarbiya va musiqali o'yin",
      description: "Kapalak guruhi bolajonlarining quvnoq ertalabki mashqlari.",
      videoUrl: "demo://morning-gym",
      thumbnailColor: "#E8833A",
      durationSec: 38,
      uploadedByName: "Gulnoza Saidova",
      expiresAt: "17.02.2027",
      hasNonConsentWarning: true,
    },
  });

  await prisma.videoViewLog.createMany({
    data: [
      {
        organizationId: org.id,
        videoId: video1.id,
        viewerUserId: parent1.id,
        viewerName: parent1.name,
        viewerPhone: parent1.phone,
        watchedSeconds: 48,
      },
      {
        organizationId: org.id,
        videoId: video1.id,
        viewerUserId: parent2.id,
        viewerName: parent2.name,
        viewerPhone: parent2.phone,
        watchedSeconds: 52,
      },
      {
        organizationId: org.id,
        videoId: video2.id,
        viewerUserId: parent1.id,
        viewerName: parent1.name,
        viewerPhone: parent1.phone,
        watchedSeconds: 35,
      },
    ],
  });

  await prisma.auditLog.createMany({
    data: [
      {
        organizationId: org.id,
        module: "ATTENDANCE",
        actorName: "Dilnoza Karimova",
        action: "Davomat holati tasdiqlandi",
        details: "Abdullayev Amirbek: 08.12–10.12 kasallik ma'lumotnomasi asosida «Sababli» deb belgilandi (−270 000 so'm qayta hisob).",
      },
      {
        organizationId: org.id,
        module: "FINANCE",
        actorName: "Jamshid Toshmatov",
        action: "Oylik to'lov hisoblandi",
        details: "Dekabr 2026 uchun 25 nafar faol tarbiyalanuvchiga hisob-kitob shakllantirildi.",
      },
      {
        organizationId: org.id,
        module: "INVENTORY",
        actorName: "Zulfiya Xolmatova",
        action: "Oshxona kunlik sarfi (FIFO)",
        details: "Kunlik ovqat uchun 2.5 kg mol go'shti va 6 l sut ombordan chiqim qilindi.",
      },
    ],
  });

  await prisma.lead.createMany({
    data: [
      {
        name: "Ulug'bek Yoqubov",
        kindergartenName: "Bilimdon Bolajon NTM (Samarqand)",
        phone: "+998 91 555 23 11",
        note: "2 ta filialimiz bor, 120 nafar bola uchun demo ko'rmoqchimiz",
        status: "YANGI",
      },
      {
        name: "Feruza Mirzayeva",
        kindergartenName: "Mitti Yulduzlar bog'chasi (Toshkent)",
        phone: "+998 90 321 78 90",
        note: "Telegram guruhlardan charchadik, ota-onalar portali qiziqtirdi",
        status: "BOG'LANILDI",
      },
    ],
  });

  console.log("✅ Quyoshcha demo ma'lumotlari muvaffaqiyatli yaratildi!");
}

// Run directly when executed via `node prisma/seed.mjs`
if (process.argv[1] && process.argv[1].endsWith("seed.mjs")) {
  seedDatabase()
    .catch((e) => {
      console.error(e);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
