'use client';

import { Check, Globe } from 'lucide-react';
import { Button } from '@/src/components/ui/button';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuTrigger,
} from '@/src/components/ui/dropdown-menu';
import { useI18n } from '@/src/i18n/I18nProvider';
import { LOCALE_META, SUPPORTED_LOCALES } from '@/src/i18n/locales';
import { cn } from '@/src/lib/utils';

interface LanguageSwitcherProps {
	className?: string;
	align?: 'start' | 'end';
}

/**
 * Compact multilingual selector (`EN / DE / AR / FR / ES`) with native language
 * labels and automatic RTL synchronization via `I18nProvider`.
 */
export function LanguageSwitcher({
	className,
	align = 'end',
}: LanguageSwitcherProps) {
	const { locale, setLocale, t } = useI18n();
	const currentMeta = LOCALE_META[locale];

	return (
		<DropdownMenu>
			<DropdownMenuTrigger asChild>
				<Button
					variant="ghost"
					size="sm"
					aria-label={`${t.locale.switcherLabel}: ${currentMeta.nativeName}`}
					title={`${t.locale.switcherLabel}: ${currentMeta.nativeName}`}
					className={cn(
						'h-8 gap-1.5 px-2 font-mono text-[11px] tracking-wider uppercase text-[#141413]/75 hover:text-[#141413] dark:text-white/75 dark:hover:text-white',
						className,
					)}
				>
					<Globe className="h-3.5 w-3.5 shrink-0" />
					<span>{currentMeta.shortLabel}</span>
				</Button>
			</DropdownMenuTrigger>
			<DropdownMenuContent align={align} className="w-44">
				<DropdownMenuLabel className="text-[11px] font-medium text-muted-foreground text-start">
					{t.locale.switcherLabel}
				</DropdownMenuLabel>
				{SUPPORTED_LOCALES.map((code) => {
					const meta = LOCALE_META[code];
					const isSelected = locale === code;
					return (
						<DropdownMenuItem
							key={code}
							onClick={() => setLocale(code)}
							className={cn(
								'flex items-center justify-between gap-2 cursor-pointer',
								isSelected && 'bg-primary-subtle text-primary',
							)}
						>
							<span className="flex items-center gap-2.5 text-start">
								<span className="font-mono text-[10.5px] tracking-wider uppercase text-muted-foreground w-5">
									{meta.shortLabel}
								</span>
								<span
									className="text-[12.5px] font-medium"
									dir={meta.dir}
									lang={meta.code}
								>
									{meta.nativeName}
								</span>
							</span>
							{isSelected && <Check className="h-3.5 w-3.5 shrink-0" />}
						</DropdownMenuItem>
					);
				})}
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
