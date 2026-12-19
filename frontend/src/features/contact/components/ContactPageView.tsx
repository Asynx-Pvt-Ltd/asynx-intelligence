'use client';

import {
	ArrowLeft,
	CheckCircle2,
	Loader2,
	Mail,
	Send,
	ShieldCheck,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import React, { useState } from 'react';
import LandingFooter from '@/src/features/landing/components/LandingFooter';
import LandingMasthead from '@/src/features/landing/components/LandingMasthead';
import { useI18n } from '@/src/i18n/I18nProvider';
import { cn } from '@/src/lib/utils';

type DeploymentInterest =
	| 'managed_sandbox'
	| 'cloud_byok'
	| 'private_mlx'
	| 'enterprise_evaluation';

interface FormState {
	name: string;
	email: string;
	company: string;
	role: string;
	phone: string;
	team_size: string;
	deployment_interest: DeploymentInterest;
	message: string;
	website_honeypot: string;
}

const INITIAL_FORM: FormState = {
	name: '',
	email: '',
	company: '',
	role: '',
	phone: '',
	team_size: '',
	deployment_interest: 'cloud_byok',
	message: '',
	website_honeypot: '',
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ContactPageView() {
	const { t, locale } = useI18n();
	const router = useRouter();
	const [form, setForm] = useState<FormState>(INITIAL_FORM);
	const [submitting, setSubmitting] = useState(false);
	const [errorMsg, setErrorMsg] = useState<string | null>(null);
	const [submitted, setSubmitted] = useState(false);

	const handleNavigateSection = (sectionId: string) => {
		if (sectionId === '#top') {
			window.scrollTo({ top: 0, behavior: 'smooth' });
			return;
		}
		router.push(`/${sectionId}`);
	};

	const validate = (): string | null => {
		if (form.name.trim().length < 2) return t.contact.validation.nameRequired;
		if (!EMAIL_RE.test(form.email.trim())) {
			return t.contact.validation.emailInvalid;
		}
		if (form.company.trim().length < 2) {
			return t.contact.validation.companyRequired;
		}
		if (form.message.trim().length < 10) {
			return t.contact.validation.messageRequired;
		}
		return null;
	};

	const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
		e.preventDefault();
		setErrorMsg(null);

		const validationError = validate();
		if (validationError) {
			setErrorMsg(validationError);
			return;
		}

		setSubmitting(true);
		try {
			const res = await fetch('/api/contact', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					...form,
					locale,
					source_url:
						typeof window !== 'undefined' ? window.location.href : undefined,
				}),
			});

			if (!res.ok) {
				if (res.status === 429) {
					setErrorMsg(t.contact.error.rateLimit);
					return;
				}
				const payload = (await res.json().catch(() => null)) as {
					error?: string;
				} | null;
				setErrorMsg(payload?.error || t.contact.error.generic);
				return;
			}

			setSubmitted(true);
			setForm(INITIAL_FORM);
		} catch {
			setErrorMsg(t.contact.error.generic);
		} finally {
			setSubmitting(false);
		}
	};

	const inputClasses =
		'w-full rounded-[2px] border border-[#141413]/18 bg-[#FAF9F7] px-3.5 py-2.5 text-[14px] text-[#141413] placeholder:text-[#141413]/40 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15 dark:border-white/15 dark:bg-[#0B0D12] dark:text-white dark:placeholder:text-white/35 dark:focus:border-[#4F83FF] dark:focus:ring-[#4F83FF]/20 transition-colors';

	return (
		<div
			id="top"
			className="min-h-screen bg-[#F7F5F0] text-[#141413] dark:bg-[#0B0D12] dark:text-[#F2F4F7] selection:bg-[#1D4ED8]/15"
		>
			<LandingMasthead onNavigateSection={handleNavigateSection} />

			<main className="border-b border-[#141413]/12 dark:border-white/10">
				<div className="mx-auto max-w-[1400px] px-5 py-14 sm:px-8 lg:px-12 lg:py-20">
					<div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-0">
						{/* Start Column — Executive Assurance & Deployment Topologies */}
						<div className="lg:col-span-5 lg:border-e lg:border-[#141413]/12 lg:pe-12 dark:lg:border-white/10 space-y-10">
							<div>
								<p className="font-mono text-[11px] tracking-[0.2em] rtl:tracking-normal uppercase text-[#1D4ED8] dark:text-[#4F83FF]">
									{t.contact.eyebrow}
								</p>
								<h1 className="mt-3 font-display text-3xl sm:text-4xl lg:text-[2.6rem] font-semibold leading-[1.1] tracking-[-0.02em] rtl:tracking-normal text-[#141413] dark:text-[#F2F4F7]">
									{t.contact.title}
								</h1>
								<p className="mt-4 text-[15px] leading-[1.7] text-[#141413]/75 dark:text-white/75">
									{t.contact.subtitle}
								</p>
							</div>

							{/* Direct Engineering Assurance */}
							<div className="border-t border-[#141413]/12 pt-6 dark:border-white/10 space-y-4">
								<p className="font-mono text-[10.5px] tracking-[0.18em] rtl:tracking-normal uppercase text-[#141413]/55 dark:text-white/50">
									{t.contact.trustTitle}
								</p>
								<ul className="space-y-3.5">
									{t.contact.trustPoints.map((point) => (
										<li key={point.title} className="flex items-start gap-3">
											<ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#1D4ED8] dark:text-[#4F83FF]" />
											<div className="space-y-0.5">
												<p className="text-[13.5px] font-medium text-[#141413] dark:text-white">
													{point.title}
												</p>
												<p className="text-[12.5px] text-[#141413]/65 dark:text-white/60">
													{point.detail}
												</p>
											</div>
										</li>
									))}
								</ul>
							</div>

							{/* Deployment Topologies */}
							<div className="border-t border-[#141413]/12 pt-6 dark:border-white/10 space-y-3.5">
								<p className="font-mono text-[10.5px] tracking-[0.18em] rtl:tracking-normal uppercase text-[#141413]/55 dark:text-white/50">
									{t.contact.posturesTitle}
								</p>
								<div className="divide-y divide-[#141413]/10 border-y border-[#141413]/10 dark:divide-white/10 dark:border-white/10">
									{t.contact.postures.map((posture) => (
										<div key={posture.label} className="py-3 space-y-0.5">
											<p className="font-mono text-[12px] font-medium text-[#1D4ED8] dark:text-[#6E9BFF]">
												{posture.label}
											</p>
											<p className="text-[12.5px] text-[#141413]/70 dark:text-white/70">
												{posture.detail}
											</p>
										</div>
									))}
								</div>
							</div>
						</div>

						{/* End Column — Branded Contact / Demo Request Form */}
						<div className="lg:col-span-7 lg:ps-12">
							<div className="rounded-[4px] border border-[#141413]/14 bg-white p-6 sm:p-8 lg:p-10 shadow-[var(--shadow-md)] dark:border-white/12 dark:bg-[#13161C]">
								{submitted ? (
									<div className="py-10 space-y-6 text-start">
										<div className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#1D4ED8]/10 text-[#1D4ED8] dark:bg-[#4F83FF]/15 dark:text-[#6E9BFF]">
											<CheckCircle2 className="h-6 w-6" />
										</div>

										<div className="space-y-2">
											<h2 className="font-display text-2xl font-semibold text-[#141413] dark:text-white">
												{t.contact.success.title}
											</h2>
											<p className="text-[14.5px] leading-relaxed text-[#141413]/75 dark:text-white/75 max-w-lg">
												{t.contact.success.description}
											</p>
										</div>

										<div className="inline-flex items-center gap-2 rounded-[2px] border border-[#1D4ED8]/25 bg-[#1D4ED8]/6 px-3.5 py-2 font-mono text-[11.5px] text-[#1D4ED8] dark:border-[#4F83FF]/30 dark:bg-[#4F83FF]/10 dark:text-[#8BB0FF]">
											<Mail className="h-3.5 w-3.5 shrink-0" />
											<span>{t.contact.success.emailNote}</span>
										</div>

										<div className="flex flex-wrap items-center gap-4 pt-2">
											<button
												type="button"
												onClick={() => setSubmitted(false)}
												className="inline-flex h-10 items-center rounded-[2px] bg-[#141413] px-5 text-[13px] font-medium text-[#F7F5F0] hover:bg-[#1D4ED8] dark:bg-[#4F83FF] dark:text-white dark:hover:bg-[#3B6FE8] transition-colors cursor-pointer"
											>
												{t.contact.success.sendAnotherBtn}
											</button>
											<Link
												href="/"
												className="inline-flex h-10 items-center gap-1.5 border border-[#141413]/20 px-5 text-[13px] font-medium text-[#141413] hover:border-[#141413] dark:border-white/20 dark:text-white dark:hover:border-white transition-colors rounded-[2px]"
											>
												<ArrowLeft className="h-3.5 w-3.5 rtl:scale-x-[-1]" />
												<span>{t.contact.success.backHomeBtn}</span>
											</Link>
										</div>
									</div>
								) : (
									<form
										onSubmit={handleSubmit}
										noValidate
										className="space-y-5"
									>
										{/* Honeypot anti-spam field */}
										<div className="hidden" aria-hidden="true">
											<label htmlFor="website_honeypot">Website</label>
											<input
												id="website_honeypot"
												name="website_honeypot"
												type="text"
												tabIndex={-1}
												autoComplete="off"
												value={form.website_honeypot}
												onChange={(e) =>
													setForm((prev) => ({
														...prev,
														website_honeypot: e.target.value,
													}))
												}
											/>
										</div>

										<div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
											<div className="space-y-1.5">
												<label
													htmlFor="contact-name"
													className="block text-[12.5px] font-medium text-[#141413] dark:text-white/90"
												>
													{t.contact.form.nameLabel}{' '}
													<span className="text-[#1D4ED8] dark:text-[#4F83FF]">
														*
													</span>
												</label>
												<input
													id="contact-name"
													name="name"
													type="text"
													required
													value={form.name}
													onChange={(e) =>
														setForm((prev) => ({
															...prev,
															name: e.target.value,
														}))
													}
													placeholder={t.contact.form.namePlaceholder}
													className={inputClasses}
												/>
											</div>

											<div className="space-y-1.5">
												<label
													htmlFor="contact-email"
													className="block text-[12.5px] font-medium text-[#141413] dark:text-white/90"
												>
													{t.contact.form.emailLabel}{' '}
													<span className="text-[#1D4ED8] dark:text-[#4F83FF]">
														*
													</span>
												</label>
												<input
													id="contact-email"
													name="email"
													type="email"
													required
													dir="ltr"
													value={form.email}
													onChange={(e) =>
														setForm((prev) => ({
															...prev,
															email: e.target.value,
														}))
													}
													placeholder={t.contact.form.emailPlaceholder}
													className={cn(inputClasses, 'text-start')}
												/>
											</div>
										</div>

										<div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
											<div className="space-y-1.5">
												<label
													htmlFor="contact-company"
													className="block text-[12.5px] font-medium text-[#141413] dark:text-white/90"
												>
													{t.contact.form.companyLabel}{' '}
													<span className="text-[#1D4ED8] dark:text-[#4F83FF]">
														*
													</span>
												</label>
												<input
													id="contact-company"
													name="company"
													type="text"
													required
													value={form.company}
													onChange={(e) =>
														setForm((prev) => ({
															...prev,
															company: e.target.value,
														}))
													}
													placeholder={t.contact.form.companyPlaceholder}
													className={inputClasses}
												/>
											</div>

											<div className="space-y-1.5">
												<label
													htmlFor="contact-role"
													className="block text-[12.5px] font-medium text-[#141413] dark:text-white/90"
												>
													{t.contact.form.roleLabel}
												</label>
												<input
													id="contact-role"
													name="role"
													type="text"
													value={form.role}
													onChange={(e) =>
														setForm((prev) => ({
															...prev,
															role: e.target.value,
														}))
													}
													placeholder={t.contact.form.rolePlaceholder}
													className={inputClasses}
												/>
											</div>
										</div>

										<div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
											<div className="space-y-1.5">
												<label
													htmlFor="contact-phone"
													className="block text-[12.5px] font-medium text-[#141413] dark:text-white/90"
												>
													{t.contact.form.phoneLabel}
												</label>
												<input
													id="contact-phone"
													name="phone"
													type="tel"
													dir="ltr"
													value={form.phone}
													onChange={(e) =>
														setForm((prev) => ({
															...prev,
															phone: e.target.value,
														}))
													}
													placeholder={t.contact.form.phonePlaceholder}
													className={cn(inputClasses, 'text-start')}
												/>
											</div>

											<div className="space-y-1.5">
												<label
													htmlFor="contact-team-size"
													className="block text-[12.5px] font-medium text-[#141413] dark:text-white/90"
												>
													{t.contact.form.teamSizeLabel}
												</label>
												<select
													id="contact-team-size"
													name="team_size"
													value={form.team_size}
													onChange={(e) =>
														setForm((prev) => ({
															...prev,
															team_size: e.target.value,
														}))
													}
													className={inputClasses}
												>
													<option value="">
														{t.contact.form.teamSizePlaceholder}
													</option>
													{t.contact.form.teamSizeOptions.map((opt) => (
														<option key={opt.value} value={opt.value}>
															{opt.label}
														</option>
													))}
												</select>
											</div>
										</div>

										{/* Deployment Posture Selector */}
										<div className="space-y-2">
											<span className="block text-[12.5px] font-medium text-[#141413] dark:text-white/90">
												{t.contact.form.deploymentLabel}
											</span>
											<div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
												{t.contact.form.deploymentOptions.map((opt) => {
													const active = form.deployment_interest === opt.value;
													return (
														<button
															key={opt.value}
															type="button"
															aria-pressed={active}
															onClick={() =>
																setForm((prev) => ({
																	...prev,
																	deployment_interest:
																		opt.value as DeploymentInterest,
																}))
															}
															className={cn(
																'border px-3.5 py-2.5 text-[12.5px] font-medium text-start rounded-[2px] transition-colors cursor-pointer',
																active
																	? 'border-[#1D4ED8] bg-[#1D4ED8]/8 text-[#1D4ED8] dark:border-[#4F83FF] dark:bg-[#4F83FF]/12 dark:text-[#8BB0FF]'
																	: 'border-[#141413]/15 bg-[#FAF9F7] text-[#141413]/75 hover:border-[#141413]/35 dark:border-white/15 dark:bg-[#0B0D12] dark:text-white/70 dark:hover:border-white/30',
															)}
														>
															{opt.label}
														</button>
													);
												})}
											</div>
										</div>

										<div className="space-y-1.5">
											<label
												htmlFor="contact-message"
												className="block text-[12.5px] font-medium text-[#141413] dark:text-white/90"
											>
												{t.contact.form.messageLabel}{' '}
												<span className="text-[#1D4ED8] dark:text-[#4F83FF]">
													*
												</span>
											</label>
											<textarea
												id="contact-message"
												name="message"
												rows={4}
												required
												value={form.message}
												onChange={(e) =>
													setForm((prev) => ({
														...prev,
														message: e.target.value,
													}))
												}
												placeholder={t.contact.form.messagePlaceholder}
												className={cn(inputClasses, 'resize-y min-h-[110px]')}
											/>
										</div>

										{errorMsg && (
											<div
												role="alert"
												className="rounded-[2px] border border-[#DC2626]/35 bg-[#DC2626]/8 px-3.5 py-2.5 text-[13px] text-[#B91C1C] dark:border-red-400/40 dark:bg-red-500/10 dark:text-red-300"
											>
												{errorMsg}
											</div>
										)}

										<div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
											<button
												type="submit"
												disabled={submitting}
												className="inline-flex h-11 items-center justify-center gap-2 rounded-[2px] bg-[#141413] px-6 text-[13px] font-medium tracking-wide rtl:tracking-normal text-[#F7F5F0] hover:bg-[#1D4ED8] disabled:opacity-60 dark:bg-[#4F83FF] dark:text-white dark:hover:bg-[#3B6FE8] transition-colors cursor-pointer"
											>
												{submitting ? (
													<>
														<Loader2 className="h-4 w-4 animate-spin" />
														<span>{t.contact.form.submittingBtn}</span>
													</>
												) : (
													<>
														<Send className="h-3.5 w-3.5 rtl:scale-x-[-1]" />
														<span>{t.contact.form.submitBtn}</span>
													</>
												)}
											</button>

											<p className="text-[11.5px] text-[#141413]/55 dark:text-white/50 sm:max-w-[260px]">
												{t.contact.form.privacyNote}
											</p>
										</div>
									</form>
								)}
							</div>
						</div>
					</div>
				</div>
			</main>

			<LandingFooter onNavigateSection={handleNavigateSection} />
		</div>
	);
}
