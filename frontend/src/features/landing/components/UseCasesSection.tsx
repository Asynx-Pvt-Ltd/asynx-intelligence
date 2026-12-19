'use client';

import { useI18n } from '@/src/i18n/I18nProvider';

export default function UseCasesSection() {
	const { t } = useI18n();

	return (
		<section
			id="use-cases"
			className="scroll-mt-14 border-b border-[#141413]/12 bg-[#F2EFE8]/45 dark:border-white/10 dark:bg-[#0E1117]/60"
		>
			<div className="mx-auto max-w-[1400px] px-5 py-20 sm:px-8 lg:px-12 lg:py-24">
				<div className="max-w-3xl mb-10">
					<p className="font-mono text-[11px] tracking-[0.2em] rtl:tracking-normal uppercase text-[#1D4ED8] dark:text-[#4F83FF]">
						04 / {t.masthead.nav.liveTrace}
					</p>
					<h2 className="mt-3 font-display text-3xl sm:text-4xl lg:text-[2.6rem] font-semibold leading-[1.12] tracking-[-0.02em] rtl:tracking-normal text-[#141413] dark:text-[#F2F4F7]">
						{t.useCases.title}
					</h2>
				</div>

				<div className="overflow-x-auto border-y border-[#141413]/14 dark:border-white/12">
					<table className="w-full border-collapse text-start">
						<thead>
							<tr className="border-b border-[#141413]/12 dark:border-white/10">
								<th
									scope="col"
									className="py-3.5 pe-6 font-mono text-[11px] font-medium uppercase tracking-wider rtl:tracking-normal text-[#141413]/55 dark:text-white/50 text-start"
								>
									{t.useCases.headers.workflow}
								</th>
								<th
									scope="col"
									className="py-3.5 px-4 font-mono text-[11px] font-medium uppercase tracking-wider rtl:tracking-normal text-[#141413]/55 dark:text-white/50 text-start"
								>
									{t.useCases.headers.audience}
								</th>
								<th
									scope="col"
									className="py-3.5 ps-4 font-mono text-[11px] font-medium uppercase tracking-wider rtl:tracking-normal text-[#141413]/55 dark:text-white/50 text-start"
								>
									{t.useCases.headers.outcome}
								</th>
							</tr>
						</thead>
						<tbody className="divide-y divide-[#141413]/10 dark:divide-white/10">
							{t.useCases.rows.map((row) => (
								<tr key={row.workflow} className="align-top">
									<th
										scope="row"
										className="py-5 pe-6 font-display text-[17px] font-semibold text-[#141413] dark:text-[#F2F4F7] text-start whitespace-nowrap"
									>
										<h3>{row.workflow}</h3>
									</th>
									<td className="py-5 px-4 text-[13.5px] font-medium text-[#1D4ED8] dark:text-[#8BB0FF] min-w-[200px]">
										{row.audience}
									</td>
									<td className="py-5 ps-4 text-[14.5px] leading-[1.65] text-[#141413]/80 dark:text-white/80 min-w-[280px]">
										{row.outcome}
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			</div>
		</section>
	);
}
