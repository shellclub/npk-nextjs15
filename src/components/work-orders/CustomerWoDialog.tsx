'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { Button, ComboInput, DateInput, Dialog, Field, Textarea } from '@/components/ui';
import { useApi } from '@/lib/use-api';
import { customerWoValue, dateInput, type StatusConfig, type WorkOrder } from './types';

export type RefKind = 'WO' | 'PO';

/**
 * ช่อง WO / PO ของลูกค้า: เลือกสถานะจากรายการ (ตั้งค่าได้ที่หน้าตั้งค่าสถานะ) หรือพิมพ์เลขเองก็ได้
 * ค่าที่เลือกเก็บเป็นข้อความใน customerWoNumber (WO) / poNumber (PO)
 */
export function CustomerWoDialog({
	kind,
	wo,
	busy,
	onClose,
	onSave
}: {
	kind: RefKind;
	wo: WorkOrder | null;
	busy?: boolean;
	onClose: () => void;
	onSave: (value: string, date: string, notes: string) => void;
}) {
	const [value, setValue] = useState('');
	const [date, setDate] = useState('');
	const [notes, setNotes] = useState('');
	const { data } = useApi<StatusConfig[]>(`/api/work-order-statuses?appliesTo=CUSTOMER_${kind}`);
	const options = useMemo(
		() =>
			(Array.isArray(data) ? data : [])
				.filter((s) => s.isActive)
				.sort((a, b) => a.sortOrder - b.sortOrder)
				.map((s) => s.name),
		[data]
	);

	useEffect(() => {
		setValue((kind === 'WO' ? (wo ? customerWoValue(wo) : '') : wo?.poNumber) ?? '');
		setDate(dateInput(kind === 'WO' ? wo?.customerWoDate : wo?.poDate));
		setNotes(wo?.notes ?? '');
	}, [wo, kind]);

	return (
		<Dialog
			open={!!wo}
			onClose={onClose}
			title="รายการใบเสนอราคา"
			footer={
				<>
					<Button
						variant="outline"
						onClick={onClose}
					>
						ยกเลิก
					</Button>
					<Button
						disabled={busy}
						onClick={() => onSave(value.trim(), date, notes)}
					>
						บันทึกข้อมูล
					</Button>
				</>
			}
		>
			<Field
				label={`เลือกสถานะ ${kind} หรือกรอกเลข ${kind}`}
				hint={`เลือกจากรายการ หรือพิมพ์เลข ${kind} ของลูกค้า แล้วบันทึก`}
				action={
					<Link
						href="/apps/work-order-statuses"
						className="text-primary-ink text-sm underline"
					>
						ตั้งค่าตัวเลือก
					</Link>
				}
			>
				{(id) => (
					<ComboInput
						id={id}
						value={value}
						onChange={setValue}
						options={options}
						placeholder={`เลข ${kind} / สถานะ`}
					/>
				)}
			</Field>
			<Field label={`วันที่ ${kind}`}>
				{(id) => (
					<DateInput
						id={id}
						value={date}
						onChange={(e) => setDate(e.target.value)}
					/>
				)}
			</Field>
			{kind === 'WO' && (
				<Field label="หมายเหตุ">
					{(id) => (
						<Textarea
							id={id}
							rows={4}
							value={notes}
							onChange={(e) => setNotes(e.target.value)}
						/>
					)}
				</Field>
			)}
		</Dialog>
	);
}
