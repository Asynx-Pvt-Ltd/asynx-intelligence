export type ShortcutGroup = 'Composer' | 'Navigation';

export interface KeyboardShortcutItem {
	group: ShortcutGroup;
	keys: readonly string[];
	description: string;
}

export const SHORTCUT_GROUPS: readonly ShortcutGroup[] = [
	'Composer',
	'Navigation',
] as const;

export const KEYBOARD_SHORTCUTS: readonly KeyboardShortcutItem[] = [
	{ group: 'Composer', keys: ['Enter'], description: 'Send message' },
	{
		group: 'Composer',
		keys: ['Shift', 'Enter'],
		description: 'New line in message',
	},
	{
		group: 'Composer',
		keys: ['⌘ / Ctrl', 'Enter'],
		description: 'Submit from composer',
	},
	{
		group: 'Navigation',
		keys: ['⌘ / Ctrl', '/'],
		description: 'Toggle keyboard shortcuts',
	},
	{
		group: 'Navigation',
		keys: ['Esc'],
		description: 'Close modal or cancel edit',
	},
];
