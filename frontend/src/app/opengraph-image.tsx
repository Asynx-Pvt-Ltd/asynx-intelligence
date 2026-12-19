import { ImageResponse } from 'next/og';

export const alt = 'Keystone by Asynx: Cited Company AI on Your Keys or Server';
export const size = {
	width: 1200,
	height: 630,
};
export const contentType = 'image/png';

export default function OpenGraphImage() {
	return new ImageResponse(
		(
			<div
				style={{
					width: '100%',
					height: '100%',
					display: 'flex',
					flexDirection: 'column',
					justifyContent: 'space-between',
					backgroundColor: '#0B0D12',
					color: '#F2F4F7',
					padding: '64px 72px',
					fontFamily: 'sans-serif',
					border: '1px solid rgba(255,255,255,0.08)',
				}}
			>
				{/* Top Header */}
				<div
					style={{
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'space-between',
						width: '100%',
					}}
				>
					<div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
						<svg
							width="38"
							height="38"
							viewBox="0 0 24 24"
							fill="none"
							xmlns="http://www.w3.org/2000/svg"
						>
							<path
								d="M4.25 4.25H19.75L16.85 19.75H7.15L4.25 4.25Z"
								stroke="#4F83FF"
								strokeWidth="1.85"
								strokeLinejoin="round"
							/>
							<path
								fillRule="evenodd"
								clipRule="evenodd"
								d="M8.35 8.25H15.65L14.1 16H9.9L8.35 8.25ZM12 10.15L10.65 12.15L12 14.15L13.35 12.15L12 10.15Z"
								fill="#4F83FF"
							/>
						</svg>
						<div style={{ display: 'flex', alignItems: 'baseline', gap: '10px' }}>
							<span
								style={{
									fontSize: '26px',
									fontWeight: 700,
									letterSpacing: '0.14em',
									textTransform: 'uppercase',
									color: '#FFFFFF',
								}}
							>
								KEYSTONE
							</span>
							<span
								style={{
									fontSize: '18px',
									color: 'rgba(242,244,247,0.55)',
									letterSpacing: '0.08em',
								}}
							>
								/ BY ASYNX
							</span>
						</div>
					</div>

					<div
						style={{
							display: 'flex',
							alignItems: 'center',
							border: '1px solid rgba(79,131,255,0.45)',
							backgroundColor: 'rgba(79,131,255,0.12)',
							padding: '8px 16px',
							fontSize: '14px',
							letterSpacing: '0.12em',
							textTransform: 'uppercase',
							color: '#8BB0FF',
						}}
					>
						FOR 11–250 PERSON TEAMS · BY ASYNX
					</div>
				</div>

				{/* Center Headline */}
				<div
					style={{
						display: 'flex',
						flexDirection: 'column',
						gap: '22px',
						maxWidth: '940px',
					}}
				>
					<div
						style={{
							fontSize: '60px',
							fontWeight: 700,
							lineHeight: 1.08,
							letterSpacing: '-0.025em',
							color: '#FFFFFF',
						}}
					>
						Page-cited company AI across 12 formats, on your keys or server.
					</div>
					<div
						style={{
							fontSize: '25px',
							lineHeight: 1.45,
							color: 'rgba(242,244,247,0.74)',
						}}
					>
						Department-locked folders, inspectable reasoning, and 4-hour founder
						accountability from Asynx.
					</div>
				</div>

				{/* Bottom Strip */}
				<div
					style={{
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'space-between',
						borderTop: '1px solid rgba(255,255,255,0.14)',
						paddingTop: '24px',
						fontSize: '17px',
						color: 'rgba(242,244,247,0.68)',
					}}
				>
					<div style={{ display: 'flex', gap: '28px' }}>
						<span style={{ color: '#8BB0FF' }}>12 File Formats</span>
						<span>Your Keys or Private Server</span>
						<span>4-Hour Founder SLA</span>
					</div>
					<span style={{ color: 'rgba(242,244,247,0.5)' }}>
						keystone.asynx.in
					</span>
				</div>
			</div>
		),
		{ ...size },
	);
}
