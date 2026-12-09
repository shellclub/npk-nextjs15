import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { nextWoNumber } from '@/lib/work-order-number';

// GET /api/work-orders/next-number — เลข WO ถัดไปของวันนี้ (ใช้แสดงเป็นค่าตั้งต้นในฟอร์มสร้าง WO)
export async function GET() {
	try {
		return NextResponse.json({ woNumber: await nextWoNumber(prisma) });
	} catch (error) {
		console.error('GET /api/work-orders/next-number error:', error);

		return NextResponse.json({ error: 'Failed to generate' }, { status: 500 });
	}
}
