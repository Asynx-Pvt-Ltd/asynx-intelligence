'use client';

import { motion, useScroll, useTransform } from 'framer-motion';
import { useMemo, useState } from 'react';
import {
	ARCH_STONES,
	type ArchStone,
} from '@/src/features/landing/data/landingContent';
import { useHydratedReducedMotion } from '@/src/features/landing/hooks/useHydratedReducedMotion';
import { useI18n } from '@/src/i18n/I18nProvider';

interface StoneGeometry {
	stone: ArchStone;
	d: string;
	labelX: number;
	labelY: number;
	anchorX: number;
	anchorY: number;
	rotationDeg: number;
}

const CX = 320;
const CY = 330;
const R_INNER = 148;
const R_OUTER = 238;

function polar(cx: number, cy: number, r: number, deg: number) {
	const rad = (deg * Math.PI) / 180;
	return {
		x: cx + r * Math.cos(rad),
		y: cy + r * Math.sin(rad),
	};
}

function createWedgePath(
	startDeg: number,
	endDeg: number,
	rIn = R_INNER,
	rOut = R_OUTER,
) {
	const p1 = polar(CX, CY, rOut, startDeg);
	const p2 = polar(CX, CY, rOut, endDeg);
	const p3 = polar(CX, CY, rIn, endDeg);
	const p4 = polar(CX, CY, rIn, startDeg);
	return [
		`M ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`,
		`A ${rOut} ${rOut} 0 0 1 ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`,
		`L ${p3.x.toFixed(1)} ${p3.y.toFixed(1)}`,
		`A ${rIn} ${rIn} 0 0 0 ${p4.x.toFixed(1)} ${p4.y.toFixed(1)}`,
		'Z',
	].join(' ');
}

function buildArchGeometry(): StoneGeometry[] {
	const leftAngles: Array<[number, number]> = [
		[184, 201],
		[202.5, 219.5],
		[221, 238],
		[239.5, 256.5],
	];
	const rightAngles: Array<[number, number]> = [
		[283.5, 300.5],
		[302, 319],
		[320.5, 337.5],
		[339, 356],
	];

	const leftStones = ARCH_STONES.filter((s) => s.span === 'left').map(
		(stone, idx) => {
			const [a1, a2] = leftAngles[idx];
			const mid = (a1 + a2) / 2;
			const midPt = polar(CX, CY, (R_INNER + R_OUTER) / 2, mid);
			const arcPt = polar(CX, CY, R_INNER - 16, mid);
			return {
				stone,
				d: createWedgePath(a1, a2),
				labelX: midPt.x,
				labelY: midPt.y,
				anchorX: arcPt.x,
				anchorY: arcPt.y,
				rotationDeg: mid + 90,
			};
		},
	);

	const rightStones = ARCH_STONES.filter((s) => s.span === 'right').map(
		(stone, idx) => {
			const [a1, a2] = rightAngles[idx];
			const mid = (a1 + a2) / 2;
			const midPt = polar(CX, CY, (R_INNER + R_OUTER) / 2, mid);
			const arcPt = polar(CX, CY, R_INNER - 16, mid);
			return {
				stone,
				d: createWedgePath(a1, a2),
				labelX: midPt.x,
				labelY: midPt.y,
				anchorX: arcPt.x,
				anchorY: arcPt.y,
				rotationDeg: mid + 90,
			};
		},
	);

	const apexStone = ARCH_STONES.find((s) => s.span === 'apex')!;
	const apexPt = polar(CX, CY, (R_INNER + R_OUTER) / 2 - 4, 270);
	const apexGeom: StoneGeometry = {
		stone: apexStone,
		d: createWedgePath(258, 282, R_INNER - 8, R_OUTER + 14),
		labelX: apexPt.x,
		labelY: apexPt.y,
		anchorX: CX,
		anchorY: CY - R_INNER + 2,
		rotationDeg: 0,
	};

	return [...leftStones, apexGeom, ...rightStones];
}

export default function KeystoneArchInstrument() {
	const [activeId, setActiveId] = useState<string>('apex');
	const shouldReduceMotion = useHydratedReducedMotion();
	const { scrollYProgress } = useScroll();
	const { t } = useI18n();

	const leftConvergeX = useTransform(
		scrollYProgress,
		[0, 0.16],
		shouldReduceMotion ? [0, 0] : [-12, 0],
	);
	const rightConvergeX = useTransform(
		scrollYProgress,
		[0, 0.16],
		shouldReduceMotion ? [0, 0] : [12, 0],
	);
	const apexDropY = useTransform(
		scrollYProgress,
		[0, 0.16],
		shouldReduceMotion ? [0, 0] : [-18, 0],
	);

	const stones = useMemo(() => buildArchGeometry(), []);
	const activeStoneMeta =
		ARCH_STONES.find((s) => s.id === activeId) ??
		ARCH_STONES.find((s) => s.span === 'apex')!;
	const localizedStone =
		t.archInstrument.stones[
			activeStoneMeta.id as keyof typeof t.archInstrument.stones
		] ?? t.archInstrument.stones.apex;

	return (
		<div className="flex flex-col justify-between">
			{/* Precision Architectural SVG Schematic (kept LTR for coordinate & label geometry) */}
			<div className="relative w-full" dir="ltr">
				<svg
					viewBox="0 0 640 390"
					className="w-full h-auto overflow-visible select-none"
					role="img"
					aria-label={t.archInstrument.ariaLabel}
				>
					{/* Subtle Construction Gridlines */}
					<line
						x1="36"
						y1={CY}
						x2="604"
						y2={CY}
						stroke="currentColor"
						strokeOpacity="0.16"
						strokeWidth="1"
					/>
					<line
						x1={CX}
						y1="42"
						x2={CX}
						y2="365"
						stroke="currentColor"
						strokeOpacity="0.12"
						strokeDasharray="3 5"
						strokeWidth="1"
					/>

					{/* Base Piers */}
					<path
						d={`M 74 ${CY} V 360 H 178 V ${CY}`}
						fill="none"
						stroke="currentColor"
						strokeOpacity="0.22"
						strokeWidth="1"
					/>
					<path
						d={`M 462 ${CY} V 360 H 566 V ${CY}`}
						fill="none"
						stroke="currentColor"
						strokeOpacity="0.22"
						strokeWidth="1"
					/>

					{/* Animated Tension Arc Pulse */}
					<path
						d={`M ${CX - R_INNER + 18} ${CY - 4} A ${R_INNER - 18} ${
							R_INNER - 18
						} 0 0 1 ${CX + R_INNER - 18} ${CY - 4}`}
						fill="none"
						stroke="currentColor"
						strokeOpacity="0.14"
						strokeWidth="1"
					/>
					{!shouldReduceMotion && (
						<motion.path
							d={`M ${CX - R_INNER + 18} ${CY - 4} A ${R_INNER - 18} ${
								R_INNER - 18
							} 0 0 1 ${CX} ${CY - R_INNER + 18}`}
							fill="none"
							stroke="#1D4ED8"
							strokeWidth="1.5"
							strokeDasharray="6 14"
							strokeOpacity="0.65"
							animate={{ strokeDashoffset: [0, -40] }}
							transition={{ repeat: Infinity, duration: 2.8, ease: 'linear' }}
						/>
					)}
					{!shouldReduceMotion && (
						<motion.path
							d={`M ${CX + R_INNER - 18} ${CY - 4} A ${R_INNER - 18} ${
								R_INNER - 18
							} 0 0 0 ${CX} ${CY - R_INNER + 18}`}
							fill="none"
							stroke="#1D4ED8"
							strokeWidth="1.5"
							strokeDasharray="6 14"
							strokeOpacity="0.65"
							animate={{ strokeDashoffset: [0, -40] }}
							transition={{ repeat: Infinity, duration: 2.8, ease: 'linear' }}
						/>
					)}

					{/* Span Labels */}
					<text
						x="126"
						y="350"
						textAnchor="middle"
						className="fill-current opacity-55 font-mono text-[10px] tracking-[0.18em] uppercase"
					>
						MODEL PROVIDERS
					</text>
					<text
						x="514"
						y="350"
						textAnchor="middle"
						className="fill-current opacity-55 font-mono text-[10px] tracking-[0.18em] uppercase"
					>
						TENANT &amp; RAG CORE
					</text>

					{/* Left Span Voussoirs */}
					<motion.g style={{ x: leftConvergeX }}>
						{stones
							.filter((item) => item.stone.span === 'left')
							.map((item) => {
								const selected = activeId === item.stone.id;
								const stoneCopy =
									t.archInstrument.stones[
										item.stone.id as keyof typeof t.archInstrument.stones
									];
								return (
									<g
										key={item.stone.id}
										onMouseEnter={() => setActiveId(item.stone.id)}
										onClick={() => setActiveId(item.stone.id)}
										onKeyDown={(e) => {
											if (e.key === 'Enter' || e.key === ' ') {
												e.preventDefault();
												setActiveId(item.stone.id);
											}
										}}
										role="button"
										tabIndex={0}
										aria-label={stoneCopy?.title ?? item.stone.title}
										className="cursor-pointer outline-none"
									>
										<path
											d={item.d}
											className="transition-colors duration-200"
											fill={
												selected
													? 'rgba(29, 78, 216, 0.14)'
													: 'rgba(125, 125, 120, 0.06)'
											}
											stroke={selected ? '#1D4ED8' : 'currentColor'}
											strokeOpacity={selected ? 0.95 : 0.28}
											strokeWidth={selected ? 1.5 : 1}
										/>
										<text
											x={item.labelX}
											y={item.labelY}
											textAnchor="middle"
											dominantBaseline="middle"
											transform={`rotate(${item.rotationDeg - 90} ${
												item.labelX
											} ${item.labelY})`}
											className={
												selected
													? 'fill-[#1D4ED8] dark:fill-[#4F83FF] font-mono text-[9.5px] font-semibold tracking-wider'
													: 'fill-current opacity-70 font-mono text-[9px] tracking-wider'
											}
										>
											{item.stone.shortLabel}
										</text>
									</g>
								);
							})}
					</motion.g>

					{/* Right Span Voussoirs */}
					<motion.g style={{ x: rightConvergeX }}>
						{stones
							.filter((item) => item.stone.span === 'right')
							.map((item) => {
								const selected = activeId === item.stone.id;
								const stoneCopy =
									t.archInstrument.stones[
										item.stone.id as keyof typeof t.archInstrument.stones
									];
								return (
									<g
										key={item.stone.id}
										onMouseEnter={() => setActiveId(item.stone.id)}
										onClick={() => setActiveId(item.stone.id)}
										onKeyDown={(e) => {
											if (e.key === 'Enter' || e.key === ' ') {
												e.preventDefault();
												setActiveId(item.stone.id);
											}
										}}
										role="button"
										tabIndex={0}
										aria-label={stoneCopy?.title ?? item.stone.title}
										className="cursor-pointer outline-none"
									>
										<path
											d={item.d}
											className="transition-colors duration-200"
											fill={
												selected
													? 'rgba(29, 78, 216, 0.14)'
													: 'rgba(125, 125, 120, 0.06)'
											}
											stroke={selected ? '#1D4ED8' : 'currentColor'}
											strokeOpacity={selected ? 0.95 : 0.28}
											strokeWidth={selected ? 1.5 : 1}
										/>
										<text
											x={item.labelX}
											y={item.labelY}
											textAnchor="middle"
											dominantBaseline="middle"
											transform={`rotate(${item.rotationDeg + 90} ${
												item.labelX
											} ${item.labelY})`}
											className={
												selected
													? 'fill-[#1D4ED8] dark:fill-[#4F83FF] font-mono text-[9.5px] font-semibold tracking-wider'
													: 'fill-current opacity-70 font-mono text-[9px] tracking-wider'
											}
										>
											{item.stone.shortLabel}
										</text>
									</g>
								);
							})}
					</motion.g>

					{/* Central Apex Wedge — THE KEYSTONE */}
					{stones
						.filter((item) => item.stone.span === 'apex')
						.map((item) => {
							const selected = activeId === item.stone.id;
							const stoneCopy =
								t.archInstrument.stones[
									item.stone.id as keyof typeof t.archInstrument.stones
								];
							return (
								<motion.g
									key={item.stone.id}
									style={{ y: apexDropY }}
									onMouseEnter={() => setActiveId(item.stone.id)}
									onClick={() => setActiveId(item.stone.id)}
									onKeyDown={(e) => {
										if (e.key === 'Enter' || e.key === ' ') {
											e.preventDefault();
											setActiveId(item.stone.id);
										}
									}}
									role="button"
									tabIndex={0}
									aria-label={stoneCopy?.title ?? item.stone.title}
									className="cursor-pointer outline-none"
								>
									<motion.g
										initial={shouldReduceMotion ? false : { opacity: 0.75 }}
										animate={{ opacity: 1 }}
										transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
									>
										<path
											d={item.d}
											fill={selected ? '#1D4ED8' : 'rgba(29, 78, 216, 0.22)'}
											stroke={selected ? '#1D4ED8' : '#4F83FF'}
											strokeWidth="1.75"
										/>
										<text
											x={CX}
											y={item.labelY - 2}
											textAnchor="middle"
											dominantBaseline="middle"
											className={
												selected
													? 'fill-white font-display text-[12px] font-semibold tracking-[0.14em]'
													: 'fill-[#1D4ED8] dark:fill-[#93B4FF] font-display text-[12px] font-semibold tracking-[0.14em]'
											}
										>
											KEYSTONE
										</text>
										<text
											x={CX}
											y="66"
											textAnchor="middle"
											className="fill-[#1D4ED8] dark:fill-[#4F83FF] font-mono text-[9px] tracking-[0.2em] uppercase"
										>
											▼ LOAD EQUILIBRIUM
										</text>
									</motion.g>
								</motion.g>
							);
						})}
				</svg>
			</div>

			{/* Borderless Architectural Marginalia Ledger (localized, respects RTL) */}
			<div className="mt-2 border-t border-[#141413]/12 pt-4 dark:border-white/12">
				<div className="flex flex-wrap items-baseline justify-between gap-2">
					<span className="font-mono text-[10.5px] tracking-[0.16em] rtl:tracking-normal uppercase text-[#1D4ED8] dark:text-[#4F83FF]">
						{activeStoneMeta.indexLabel} · {localizedStone.title}
					</span>
					<span className="font-mono text-[10.5px] text-[#141413]/45 dark:text-white/40">
						{t.archInstrument.clickHint}
					</span>
				</div>
				<p className="mt-1.5 text-[13.5px] leading-relaxed text-[#141413]/75 dark:text-white/75 max-w-2xl">
					{localizedStone.marginalia}
				</p>
			</div>
		</div>
	);
}
