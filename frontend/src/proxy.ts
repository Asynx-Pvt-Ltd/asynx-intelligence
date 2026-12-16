import { clerkMiddleware } from '@clerk/nextjs/server';

export default clerkMiddleware({
	signInUrl: '/sign-in',
	signUpUrl: '/sign-up',
});

export const config = {
	matcher: [
		'/((?!_next|api/health|[^?]*\\.(?:html?|css|js(?!on)|jpg|jpeg|gif|png|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
		'/(api(?!/health)|trpc)(.*)',
	],
};
