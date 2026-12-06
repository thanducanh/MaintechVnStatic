"use server";

import { prisma } from "@/lib/prisma";
import { getSession } from "@/actions/auth";
import { revalidatePath } from "next/cache";

const INITIAL_STAFF_SEED = [
  {
    employeeCode: "MT-001",
    fullName: "Nguyễn Đình Thanh",
    fullNameEn: "Nguyen Dinh Thanh",
    department: "Ban Giám đốc",
    roleVi: "Tổng giám đốc (CEO)",
    roleEn: "Chief Executive Officer (CEO)",
    avatarUrl: "/uploads/services/ceo-maintech.png",
    status: "Đang làm việc",
    experience: "Hơn 20 năm trong lĩnh vực thiết bị cảng và giải pháp công nghiệp.",
    specialization: "Quản trị kỹ thuật, thiết bị cảng biển và hệ thống nâng hạ.",
    languages: "Tiếng Việt / English",
    showOnWebsite: true,
    displayOrder: 1,
    certificates: [
      { name: "PAT-Krüger Crane Systems Maintenance", issuer: "PAT-Krüger", year: "2015", imageUrl: "/uploads/certificates/certificate-9.png" },
      { name: "Bromma Spreader, PLC & SCS2 System", issuer: "Bromma", year: "2009", imageUrl: "/uploads/certificates/certificate-10.png" },
      { name: "Kalmar RG E-One Advanced Level", issuer: "Kalmar", year: "2011", imageUrl: "/uploads/certificates/certificate-12.png" },
      { name: "Hänel Service and Product Training", issuer: "Hänel", year: "2015", imageUrl: "/uploads/certificates/certificate-13.png" },
    ],
  },
  {
    employeeCode: "MT-002",
    fullName: "Trịnh Hoàn Vũ",
    fullNameEn: "Trinh Hoan Vu",
    department: "Kỹ thuật",
    roleVi: "Kỹ sư trưởng",
    roleEn: "Chief Engineer",
    avatarUrl: "",
    status: "Đang làm việc",
    experience: "Hơn 18 năm kinh nghiệm bảo trì và lắp đặt thiết bị cảng.",
    specialization: "Cẩu giàn RTG, Mobile Harbour Crane, thiết bị nâng hạ Kalmar & Gottwald.",
    languages: "Tiếng Việt / English",
    showOnWebsite: true,
    displayOrder: 2,
    certificates: [
      { name: "Kalmar DRF 450-60S5K & DCE 80-45E", issuer: "Kalmar", year: "2006", imageUrl: "/uploads/certificates/certificate-1.png" },
      { name: "Kalmar Rubber Tyred Gantry Crane", issuer: "Kalmar", year: "2000", imageUrl: "/uploads/certificates/certificate-2.png" },
      { name: "Gottwald Mobile Harbour Crane Advanced Training", issuer: "Gottwald", year: "2010", imageUrl: "/uploads/certificates/certificate-11.png" },
      { name: "Krones E-Learning", issuer: "Krones", year: "2015", imageUrl: "/uploads/certificates/certificate-6.png" },
    ],
  },
  {
    employeeCode: "MT-003",
    fullName: "Thân Đức Anh",
    fullNameEn: "Than Duc Anh",
    department: "Điều hành & CNTT",
    roleVi: "Quản lý Hệ thống & Điều phối Dự án",
    roleEn: "Systems & Project Coordinator",
    avatarUrl: "",
    status: "Đang làm việc",
    experience: "Phụ trách hạ tầng mạng, quản trị hệ thống máy chủ, ERP và điều phối tiến độ dự án kỹ thuật.",
    specialization: "Hạ tầng mạng Cisco (CCNA/CCNP), Quản trị máy chủ Microsoft (MCSA) & Hệ thống ERP.",
    languages: "Tiếng Việt / English",
    showOnWebsite: true,
    displayOrder: 3,
    certificates: [
      { name: "Cisco Certified Network Associate (CCNA)", issuer: "Cisco", year: "", imageUrl: "" },
      { name: "Cisco Certified Network Professional (CCNP)", issuer: "Cisco", year: "", imageUrl: "" },
      { name: "Microsoft Certified Solutions Associate (MCSA)", issuer: "Microsoft", year: "", imageUrl: "" },
    ],
  },
  {
    employeeCode: "MT-004",
    fullName: "Đồng Văn Ý",
    fullNameEn: "Dong Van Y",
    department: "Kỹ thuật",
    roleVi: "Chuyên gia thiết bị nâng hạ",
    roleEn: "Lifting Equipment Specialist",
    avatarUrl: "",
    status: "Đã nghỉ việc",
    experience: "Hơn 15 năm trong lĩnh vực thiết bị nâng hạ công nghiệp.",
    specialization: "Reach Stackers, xe nâng container và hệ thống thủy lực.",
    languages: "Tiếng Việt / English",
    showOnWebsite: false,
    displayOrder: 10,
    certificates: [
      { name: "Kalmar Reach Stackers Technical Training", issuer: "Kalmar", year: "2009", imageUrl: "/uploads/certificates/certificate-3.png" },
    ],
  },
  {
    employeeCode: "MT-005",
    fullName: "Mai Duy Thái",
    fullNameEn: "Mai Duy Thai",
    department: "Kỹ thuật",
    roleVi: "Kỹ sư tự động hóa",
    roleEn: "Automation Engineer",
    avatarUrl: "",
    status: "Đã nghỉ việc",
    experience: "Hơn 15 năm trong lĩnh vực điện - tự động hóa thiết bị cảng.",
    specialization: "PLC, hệ thống điều khiển thiết bị nâng hạ và Empty Stackers.",
    languages: "Tiếng Việt / English",
    showOnWebsite: false,
    displayOrder: 11,
    certificates: [
      { name: "Kalmar Empty Stackers Technical Training", issuer: "Kalmar", year: "2008", imageUrl: "/uploads/certificates/certificate-4.png" },
    ],
  },
];

export async function ensureInitialStaffSeed() {
  try {
    const count = await prisma.staff.count();
    if (count > 0) return;

    for (const item of INITIAL_STAFF_SEED) {
      const { certificates, ...staffData } = item;
      await prisma.staff.create({
        data: {
          ...staffData,
          certificates: {
            create: certificates,
          },
        },
      });
    }
  } catch (err) {
    console.error("ensureInitialStaffSeed error:", err);
  }
}

export async function getAllStaff() {
  const session = await getSession();
  if (!session) throw new Error("Unauthorized");

  await ensureInitialStaffSeed();

  const staffList = await prisma.staff.findMany({
    include: {
      certificates: {
        orderBy: { createdAt: "desc" },
      },
    },
    orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
  });

  return staffList.map((s) => ({
    ...s,
    joinDate: s.joinDate ? s.joinDate.toISOString() : null,
    createdAt: s.createdAt.toISOString(),
    updatedAt: s.updatedAt.toISOString(),
    certificates: s.certificates.map((c) => ({
      ...c,
      expiresAt: c.expiresAt ? c.expiresAt.toISOString() : null,
      createdAt: c.createdAt.toISOString(),
    })),
  }));
}

export async function getPublicExpertTeam() {
  if (process.env.VERCEL === "1" || !process.env.DATABASE_URL) {
    return null;
  }
  try {
    await ensureInitialStaffSeed();

    const members = await prisma.staff.findMany({
      where: {
        showOnWebsite: true,
        status: "Đang làm việc",
      },
      include: {
        certificates: {
          orderBy: { year: "desc" },
        },
      },
      orderBy: [{ displayOrder: "asc" }, { id: "asc" }],
    });

    return members.map((m) => ({
      id: m.id,
      name: m.fullName,
      name_en: m.fullNameEn || m.fullName,
      role_vi: m.roleVi,
      role_en: m.roleEn || m.roleVi,
      image: m.avatarUrl || "",
      experience: m.experience || "",
      specialization: m.specialization || "",
      languages: m.languages || "Tiếng Việt / English",
      credentials: m.certificates.map((c) => ({
        name: c.name,
        name_en: c.nameEn || c.name,
        issuer: c.issuer || "",
        year: c.year || "",
        image: c.imageUrl || "",
      })),
    }));
  } catch (err) {
    console.error("getPublicExpertTeam error:", err);
    return null;
  }
}

export interface UpsertStaffInput {
  id?: number;
  employeeCode?: string;
  fullName: string;
  fullNameEn?: string;
  department: string;
  roleVi: string;
  roleEn?: string;
  phone?: string;
  email?: string;
  avatarUrl?: string;
  joinDate?: string | null;
  status: string;
  experience?: string;
  specialization?: string;
  languages?: string;
  notes?: string;
  monthlySalaryVnd?: number;
  showOnWebsite: boolean;
  displayOrder: number;
}

export async function upsertStaff(input: UpsertStaffInput) {
  try {
    const session = await getSession();
    if (!session) return { error: "Không có quyền thực hiện" };

    const fullName = input.fullName?.trim();
    const roleVi = input.roleVi?.trim();
    if (!fullName || !roleVi) {
      return { error: "Vui lòng nhập đầy đủ Họ tên và Chức vụ!" };
    }

    const employeeCode = input.employeeCode?.trim() || null;
    const data = {
      employeeCode,
      fullName,
      fullNameEn: input.fullNameEn?.trim() || null,
      department: input.department?.trim() || "Kỹ thuật",
      roleVi,
      roleEn: input.roleEn?.trim() || null,
      phone: input.phone?.trim() || null,
      email: input.email?.trim() || null,
      avatarUrl: input.avatarUrl?.trim() || null,
      joinDate: input.joinDate ? new Date(input.joinDate) : null,
      status: input.status || "Đang làm việc",
      experience: input.experience?.trim() || null,
      specialization: input.specialization?.trim() || null,
      languages: input.languages?.trim() || "Tiếng Việt / English",
      notes: input.notes?.trim() || null,
      monthlySalaryVnd: Number(input.monthlySalaryVnd) || 0,
      showOnWebsite: Boolean(input.showOnWebsite),
      displayOrder: Number.isFinite(Number(input.displayOrder)) ? Number(input.displayOrder) : 0,
    };

    if (input.id) {
      await prisma.staff.update({
        where: { id: input.id },
        data,
      });
    } else {
      await prisma.staff.create({ data });
    }

    revalidatePath("/admin/staff");
    revalidatePath("/");
    return { success: true };
  } catch (err: any) {
    console.error("upsertStaff error:", err);
    if (err?.code === "P2002") {
      return { error: "Mã nhân viên này đã tồn tại trong hệ thống!" };
    }
    return { error: err?.message || "Không thể lưu thông tin nhân sự" };
  }
}

export async function deleteStaff(id: number) {
  try {
    const session = await getSession();
    if (!session) return { error: "Không có quyền thực hiện" };

    await prisma.staff.delete({ where: { id } });
    revalidatePath("/admin/staff");
    revalidatePath("/");
    return { success: true };
  } catch (err: any) {
    console.error("deleteStaff error:", err);
    return { error: "Không thể xóa nhân sự này" };
  }
}

export async function toggleStaffWebsiteVisibility(id: number, showOnWebsite: boolean) {
  try {
    const session = await getSession();
    if (!session) return { error: "Không có quyền thực hiện" };

    await prisma.staff.update({
      where: { id },
      data: { showOnWebsite },
    });

    revalidatePath("/admin/staff");
    revalidatePath("/");
    return { success: true };
  } catch (err: any) {
    console.error("toggleStaffWebsiteVisibility error:", err);
    return { error: "Không thể cập nhật trạng thái hiển thị" };
  }
}

export interface AddCertificateInput {
  staffId: number;
  name: string;
  nameEn?: string;
  issuer?: string;
  year?: string;
  expiresAt?: string | null;
  imageUrl?: string;
}

export async function addStaffCertificate(input: AddCertificateInput) {
  try {
    const session = await getSession();
    if (!session) return { error: "Không có quyền thực hiện" };

    const name = input.name?.trim();
    if (!name) return { error: "Vui lòng nhập tên chứng chỉ / bằng cấp!" };

    await prisma.staffCertificate.create({
      data: {
        staffId: input.staffId,
        name,
        nameEn: input.nameEn?.trim() || null,
        issuer: input.issuer?.trim() || null,
        year: input.year?.trim() || null,
        expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
        imageUrl: input.imageUrl?.trim() || null,
      },
    });

    revalidatePath("/admin/staff");
    revalidatePath("/");
    return { success: true };
  } catch (err: any) {
    console.error("addStaffCertificate error:", err);
    return { error: "Không thể thêm chứng chỉ" };
  }
}

export async function deleteStaffCertificate(id: number) {
  try {
    const session = await getSession();
    if (!session) return { error: "Không có quyền thực hiện" };

    await prisma.staffCertificate.delete({ where: { id } });
    revalidatePath("/admin/staff");
    revalidatePath("/");
    return { success: true };
  } catch (err: any) {
    console.error("deleteStaffCertificate error:", err);
    return { error: "Không thể xóa chứng chỉ" };
  }
}
