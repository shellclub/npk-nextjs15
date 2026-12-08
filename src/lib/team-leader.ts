import type { Prisma, PrismaClient } from '@prisma/client';

type Db = PrismaClient | Prisma.TransactionClient;

/** บันทึกชื่อหัวหน้าช่างเข้าทีม (ถ้ายังไม่มี) เพื่อให้ครั้งต่อไปเลือกจากรายการได้ */
export async function rememberTeamLeader(db: Db, teamId?: string | null, name?: string | null) {
	const n = name?.trim();

	if (!teamId || !n) return;

	await db.teamLeader.upsert({
		where: { teamId_name: { teamId, name: n } },
		update: {},
		create: { teamId, name: n }
	});
}
