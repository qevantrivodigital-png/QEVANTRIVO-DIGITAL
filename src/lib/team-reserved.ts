/** Reserved first-level segments under /team: private portal routes that must never be used as a public profile slug. */
export const TEAM_RESERVED = ['login', 'forgot', 'reset', 'onboarding', 'dashboard', 'tasks', 'projects', 'messages', 'files', 'attendance', 'performance', 'notifications', 'profile', 'settings', 'workspace'];
export const isTeamPrivatePath = (p: string) => p === '/team' || TEAM_RESERVED.some((r) => p === `/team/${r}` || p.startsWith(`/team/${r}/`));
