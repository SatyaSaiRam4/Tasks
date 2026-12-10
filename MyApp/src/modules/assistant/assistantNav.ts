import { StackActions } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { MainTabParamList, RootStackParamList } from '../../navigation/RootNavigator';

/** Every place Melo can open (the server's assistant "navigate" screens). */
export type AssistantScreen =
  | 'home'
  | 'goals'
  | 'reminders'
  | 'vault'
  | 'profile'
  | 'news'
  | 'streak'
  | 'badges'
  | 'find_friend'
  | 'settings'
  | 'why_memo'
  | 'change_password'
  | 'delete_account'
  | 'wallet'
  | 'whatsapp_plan'
  | 'new_goal'
  | 'new_reminder'
  | 'new_note'
  | 'goal';

const TABS: Partial<Record<AssistantScreen, keyof MainTabParamList>> = {
  home: 'HomeTab',
  goals: 'RoutinesTab',
  reminders: 'RemindersTab',
  vault: 'VaultTab',
  profile: 'ProfileTab',
};

// Screens that need no details. Risky ones (password, delete account,
// payments) only open; the user does the rest there themselves.
const SCREENS: Partial<Record<AssistantScreen, keyof RootStackParamList>> = {
  news: 'News',
  streak: 'Consistency',
  badges: 'Achievements',
  find_friend: 'Discover',
  settings: 'Settings',
  why_memo: 'WhyMemo',
  change_password: 'ChangePassword',
  delete_account: 'DeleteAccount',
  wallet: 'Wallet',
  whatsapp_plan: 'WhatsAppPlan',
  new_goal: 'TrackEditor',
  new_reminder: 'ReminderEditor',
  new_note: 'VaultEntry',
};

const words = (s: string) =>
  s
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(w => w.length > 1 && !['my', 'the', 'goal', 'goals', 'open', 'show'].includes(w));

/** The user's goal that best matches what they said, or null. */
export function findGoal<T extends { id: string; name: string }>(goals: T[], query: string): T | null {
  const want = words(query);
  if (!want.length) return null;
  let best: T | null = null;
  let score = 0;
  for (const g of goals) {
    const have = words(g.name);
    // A whole word counts fully; one word starting the other ("read" / "reading") a bit less.
    const hit = (w: string) => (have.includes(w) ? 1 : have.some(h => h.length > 2 && w.length > 2 && (h.startsWith(w) || w.startsWith(h))) ? 0.8 : 0);
    const s = want.reduce((sum, w) => sum + hit(w), 0) / want.length;
    if (s > score) {
      score = s;
      best = g;
    }
  }
  return score >= 0.5 ? best : null;
}

/**
 * Opens `screen` from Talk to Melo (which it replaces). Returns false when a
 * goal was asked for by name and none matched (the Goals tab opens instead).
 */
export function openScreen(
  navigation: NativeStackNavigationProp<RootStackParamList>,
  screen: AssistantScreen,
  goal: { id: string } | null = null,
): boolean {
  if (screen === 'goal') {
    if (goal) {
      navigation.replace('TrackDetail', { trackId: goal.id });
      return true;
    }
    navigation.dispatch(StackActions.popTo('Main', { screen: 'RoutinesTab' }));
    return false;
  }
  const tab = TABS[screen];
  if (tab) {
    navigation.dispatch(StackActions.popTo('Main', { screen: tab }));
    return true;
  }
  const target = SCREENS[screen];
  if (target) {
    (navigation.replace as (name: keyof RootStackParamList) => void)(target);
    return true;
  }
  navigation.dispatch(StackActions.popTo('Main', { screen: 'HomeTab' }));
  return true;
}
