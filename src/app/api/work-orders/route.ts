import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { nextWoNumber } from '@/lib/work-order-number';
import { rememberTeamLeader } from '@/lib/team-leader';

// GET /api/work-orders — List all work orders
export async function GET(request: NextRequest) {
	try {
		const { searchParams } = new URL(request.url);
		const status = searchParams.get('status');
		const search = searchParams.get('search');

		const where: Record<string, unknown> = {};

		if (status && status !== 'ALL') {
			where.status = status;
		}

		if (search) {
			where.OR = [
				{ woNumber: { contains: search, mode: 'insensitive' } },
				{ description: { contains: search, mode: 'insensitive' } },
				{ branch: { name: { contains: search, mode: 'insensitive' } } }
			];
		}

		const workOrders = await prisma.workOrder.findMany({
			where,
			include: {
				quotation: {
					select: {
						quotationNumber: true,
						projectName: true,
						date: true,
						subtotal: true,
						discountAmount: true,
						vatPercent: true,
						vatAmount: true,
						totalAmount: true,
						contactPerson: true,
						contactPhone: true,
						customerGroup: { select: { groupName: true } },
						branch: { select: { name: true } }
					}
				},
				branch: true,
				team: { select: { teamName: true, leaderName: true, members: { select: { name: true } } } },
				createdBy: { select: { name: true } },
				purchaseOrders: { select: { id: true, poNumber: true, totalAmount: true, status: true } },
				invoices: {
					select: {
						id: true,
						invoiceNumber: true,
						date: true,
						taxInvoice: { select: { id: true, taxInvoiceNumber: true, date: true } }
					},
					take: 1,
					orderBy: { createdAt: 'asc' }
				}
			},
			orderBy: { createdAt: 'desc' }
		});

		return NextResponse.json(workOrders);
	} catch (error) {
		console.error('GET /api/work-orders error:', error);
		return NextResponse.json({ error: 'Failed to fetch work orders' }, { status: 500 });
	}
}

// POST /api/work-orders — Create a new work order
export async function POST(request: NextRequest) {
	try {
		const body = await request.json();

		const now = new Date();
		const woNumber = await nextWoNumber(prisma, now);

		// Resolve creator ID
		let createdById = body.createdById;

		if (!createdById || createdById === 'system') {
			const adminUser = await prisma.user.findFirst({ where: { role: 'ADMIN' } });

			if (!adminUser) {
				return NextResponse.json({ error: 'No admin user found' }, { status: 400 });
			}

			createdById = adminUser.id;
		}

		if (body.workflowType === 'WO_FIRST' && !body.woNumber) {
			return NextResponse.json({ error: 'กรุณากรอกเลข WO ที่ได้รับจากลูกค้า' }, { status: 400 });
		}

		if (body.woNumber && (await prisma.workOrder.findUnique({ where: { woNumber: body.woNumber } }))) {
			return NextResponse.json({ error: `เลข WO ${body.woNumber} มีอยู่ในระบบแล้ว` }, { status: 409 });
		}

		const workOrder = await prisma.workOrder.create({
			data: {
				woNumber: body.woNumber || woNumber,
				customerWoNumber: body.customerWoNumber || null,
				customerWoDate: body.customerWoDate ? new Date(body.customerWoDate) : null,
				poNumber: body.poNumber || null,
				poDate: body.poDate ? new Date(body.poDate) : null,
				quotationId: body.quotationId || null,
				branchId: body.branchId || null,
				teamId: body.teamId || null,
				teamName: body.teamName || null,
				leaderName: body.leaderName?.trim() || null,
				date: new Date(body.date || now),
				startDate: body.startDate ? new Date(body.startDate) : null,
				endDate: body.endDate ? new Date(body.endDate) : null,
				warrantyStartDate: body.warrantyStartDate ? new Date(body.warrantyStartDate) : null,
				warrantyEndDate: body.warrantyEndDate ? new Date(body.warrantyEndDate) : null,
				warrantyMonths: body.warrantyMonths ? Number(body.warrantyMonths) : null,
				retentionPercent: body.retentionPercent ? Number(body.retentionPercent) : null,
				retentionAmount: body.retentionAmount ? Number(body.retentionAmount) : null,
				description: body.description || null,
				totalAmount: body.totalAmount || 0,
				status: body.status || 'PENDING',
				workflowType: body.workflowType || 'QUOTE_FIRST',
				notes: body.notes || null,
				customerPO: body.customerPO || null,
				createdById
			},
			include: {
				quotation: { select: { quotationNumber: true, customerGroup: { select: { groupName: true } } } },
				branch: true,
				team: true
			}
		});

		await rememberTeamLeader(prisma, workOrder.teamId, workOrder.leaderName);

		return NextResponse.json(workOrder, { status: 201 });
	} catch (error) {
		console.error('POST /api/work-orders error:', error);
		return NextResponse.json({ error: 'Failed to create work order' }, { status: 500 });
	}
}
