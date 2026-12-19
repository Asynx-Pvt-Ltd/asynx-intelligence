export type TutorialSide = 'top' | 'bottom' | 'left' | 'right';

export interface WorkspaceTutorialStep {
	id: string;
	selector: string;
	title: string;
	description: string;
	whereHint: string;
	preferredSide: TutorialSide;
}

export const WORKSPACE_TUTORIAL_STEPS: readonly WorkspaceTutorialStep[] = [
	{
		id: 'new-and-search',
		selector: '[data-tour="tour-new-chat"]',
		title: 'Start threads & search history',
		description:
			'Open a new thread anytime from here, expand saved chats, or press ⌘K to search past conversations.',
		whereHint: 'Sidebar · Top rail',
		preferredSide: 'right',
	},
	{
		id: 'model-tier',
		selector: '[data-tour="tour-model-selector"]',
		title: 'Switch AI model & execution tier',
		description:
			'Check whether replies run on the free Sandbox, your company API keys, or your own private model server.',
		whereHint: 'Top bar · Left',
		preferredSide: 'bottom',
	},
	{
		id: 'composer-vault',
		selector: '[data-tour="tour-composer"]',
		title: 'Ask, attach files, or scope by folder',
		description:
			'Attach files directly to a message, click Knowledge Vault inside the box to lock answers to a department, or pick a starter prompt.',
		whereHint: 'Workspace · Center',
		preferredSide: 'top',
	},
	{
		id: 'documents-vault',
		selector: '[data-tour="tour-documents"]',
		title: 'Company Knowledge Vault',
		description:
			'Upload PDFs, spreadsheets, slides, or Markdown by department, and restrict sensitive folders to Admins.',
		whereHint: 'Sidebar · Documents',
		preferredSide: 'right',
	},
	{
		id: 'settings-keys',
		selector: '[data-tour="tour-settings"]',
		title: 'Company keys, servers & org switcher',
		description:
			'Connect OpenAI, Anthropic, Grok, or private endpoints in Settings. Switch organizations from the bottom-left switcher.',
		whereHint: 'Sidebar · Settings',
		preferredSide: 'right',
	},
	{
		id: 'help-replay',
		selector: '[data-tour="tour-help"]',
		title: 'Replay this guide anytime',
		description:
			'Whenever you need a quick refresher, click the ? icon and choose Start tutorial or view keyboard shortcuts.',
		whereHint: 'Top bar · Help (?)',
		preferredSide: 'bottom',
	},
];
