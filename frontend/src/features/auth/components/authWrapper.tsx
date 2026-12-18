'use client';

import Logo from '@/src/components/ui/logo';
import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import React from 'react';

const AuthWrapper = ({ children }: { children: React.ReactNode }) => {
	return (
		<div className="relative flex min-h-screen flex-col items-center justify-center bg-background px-6 py-16">
			<Link
				href="/"
				className="absolute top-6 left-6 inline-flex items-center gap-1.5 text-[12px] text-muted-foreground hover:text-foreground transition-colors"
			>
				<ArrowLeft className="h-3.5 w-3.5" />
				<span>Keystone</span>
			</Link>

			<motion.div
				initial={{ opacity: 0, y: 8 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
				className="w-full max-w-[390px] space-y-6"
			>
				<div className="flex flex-col items-center text-center gap-1.5">
					<div className="flex items-center gap-2">
						<Logo className="w-6 h-6 text-primary" />
						<span className="text-[16px] font-semibold tracking-tight text-foreground">
							Keystone
						</span>
						<span className="text-[12px] text-muted-foreground">by Asynx</span>
					</div>
					<p className="text-[12.5px] text-muted-foreground">
						Organization AI workspace
					</p>
				</div>

				{children}

				<p className="text-center text-[12px] text-muted-foreground">
					Evaluating for your team?{' '}
					<a
						href="https://asynx.in"
						target="_blank"
						rel="noopener noreferrer"
						className="font-medium text-primary hover:underline underline-offset-4"
					>
						Request access →
					</a>
				</p>
			</motion.div>
		</div>
	);
};

export default AuthWrapper;
