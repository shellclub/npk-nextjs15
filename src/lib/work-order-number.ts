import type { Prisma, PrismaClient } from '@prisma/client';

type Db = PrismaClient | Prisma.TransactionClient;

/** สร้างเลข WO ถัดไปของวันนี้ รูปแบบ WO-YYMMDD-XXX */
export async function nextWoNumber(db: Db, now = new Date()): Promise<string> {
	const yy = String(now.getFullYear()).slice(-2);
	const mm = String(now.getMonth() + 1).padStart(2, '0');
	const dd = String(now.getDate()).padStart(2, '0');
	const prefix = `WO-${yy}${mm}${dd}`;
	const last = await db.workOrder.findFirst({
		where: { woNumber: { startsWith: prefix } },
		orderBy: { woNumber: 'desc' }
	});
	const seq = last ? parseInt(last.woNumber.split('-').pop() || '0', 10) + 1 : 1;

	return `${prefix}-${String(seq).padStart(3, '0')}`;
}
