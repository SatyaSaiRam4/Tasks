import { StackActions } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { MainTabParamList, RootStackParamList } from '../../navigation/RootNavigator';
import type { AssistantDraft } from './assistantApi';
import type { VoiceLang } from './voice';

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
  | 'new_habit'
  | 'goal';

type Nav = NativeStackNavigationProp<RootStackParamList>;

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

/** A note said to Melo while the Vault was locked; the Vault opens it once unlocked. */
let pendingNote: { text: string | null } | null = null;
export function takePendingNote() {
  const note = pendingNote;
  pendingNote = null;
  return note;
}

const pad = (n: number) => String(n).padStart(2, '0');

export type OpenContext = {
  goals: { id: string; name: string }[];
  vaultUnlocked: boolean;
};

/**
 * Opens what Melo understood, from Talk to Melo (which it replaces):
 * reminders, goals, habits and notes open their editor already filled in
 * (nothing is saved until the user taps Save); other places just open.
 * Returns 'no-goal' when a goal was named and none matched (the Goals tab
 * opens instead).
 */
export function openDraft(navigation: Nav, draft: AssistantDraft, ctx: OpenContext): 'ok' | 'no-goal' {
  const toTab = (tab: keyof MainTabParamList) => navigation.dispatch(StackActions.popTo('Main', { screen: tab }));

  if (draft.intent === 'reminder' && draft.reminder) {
    const at = new Date(draft.reminder.remind_at);
    navigation.replace('ReminderEditor', {
      title: draft.reminder.title,
      date: `${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}`,
      time: `${pad(at.getHours())}:${pad(at.getMinutes())}:00`,
      repeat: draft.reminder.repeat,
    });
    return 'ok';
  }
  if (draft.intent === 'goal' && draft.goal) {
    const g = draft.goal;
    navigation.replace('TrackEditor', { name: g.title, start: g.start_date, end: g.end_date, habits: g.habits });
    return 'ok';
  }
  if (draft.intent !== 'navigate' || !draft.navigate) return 'ok';

  const { screen, query, text } = draft.navigate;
  const fill = text?.trim() || undefined;
  switch (screen) {
    case 'new_reminder':
      navigation.replace('ReminderEditor', fill ? { title: fill } : undefined);
      return 'ok';
    case 'new_goal':
      navigation.replace('TrackEditor', fill ? { name: fill } : undefined);
      return 'ok';
    case 'new_note':
      if (ctx.vaultUnlocked) {
        navigation.replace('VaultEntry', fill ? { text: fill } : undefined);
      } else {
        // The Vault asks for its PIN first; the note opens right after.
        pendingNote = { text: fill ?? null };
        toTab('VaultTab');
      }
      return 'ok';
    case 'goal':
    case 'new_habit': {
      const goal = query ? findGoal(ctx.goals, query) : ctx.goals.length === 1 ? ctx.goals[0] : null;
      if (goal) {
        navigation.replace('TrackDetail', screen === 'new_habit' ? { trackId: goal.id, habit: fill ?? '' } : { trackId: goal.id });
        return 'ok';
      }
      toTab('RoutinesTab');
      return query || screen === 'goal' ? 'no-goal' : 'ok';
    }
  }
  const tab = TABS[screen];
  if (tab) {
    toTab(tab);
    return 'ok';
  }
  const target = SCREENS[screen];
  if (target) {
    (navigation.replace as (name: keyof RootStackParamList) => void)(target);
    return 'ok';
  }
  toTab('HomeTab');
  return 'ok';
}

/**
 * Plain "open X" asks, matched on the phone so they open instantly without
 * asking the server. Deliberately narrow: anything with a time, a number or
 * something to write down goes to the server.
 */
const RISKY: { screen: AssistantScreen; words: RegExp; en: string; te: string }[] = [
  { screen: 'change_password', words: /\b(change|reset|update)\b.*\bpassword\b|\bpassword\b.*\b(change|marchu|maarchu)\b|పాస్‌?వర్డ్/u, en: 'Opening Change password.', te: 'పాస్‌వర్డ్ మార్చే స్క్రీన్ తెరుస్తున్నాను.' },
  { screen: 'delete_account', words: /\bdelete\b.*\baccount\b|\baccount\b.*\bdelete\b/, en: 'Opening Delete account. You can confirm there.', te: 'అకౌంట్ డిలీట్ స్క్రీన్ తెరుస్తున్నాను. అక్కడ నిర్ధారించండి.' },
];
const PLACES: { screen: AssistantScreen; words: RegExp; en: string; te: string }[] = [
  { screen: 'settings', words: /\bsettings?\b|\blog ?out\b|\bsign (me )?out\b|సెట్టింగ్స్|లాగ్ ?అవుట్/u, en: 'Opening your settings.', te: 'సెట్టింగ్స్ తెరుస్తున్నాను.' },
  { screen: 'news', words: /\bnews\b|\bvarthalu\b|వార్తలు/u, en: 'Opening the news.', te: 'వార్తలు తెరుస్తున్నాను.' },
  { screen: 'streak', words: /\bstreak\b|స్ట్రీక్/u, en: 'Opening your streak.', te: 'మీ స్ట్రీక్ తెరుస్తున్నాను.' },
  { screen: 'badges', words: /\bbadges?\b|\bachievements?\b/, en: 'Opening your badges.', te: 'మీ బ్యాడ్జ్‌లు తెరుస్తున్నాను.' },
  { screen: 'wallet', words: /\bwallet\b/, en: 'Opening your wallet.', te: 'వాలెట్ తెరుస్తున్నాను.' },
  { screen: 'profile', words: /\bprofile\b|ప్రొఫైల్/u, en: 'Opening your profile.', te: 'మీ ప్రొఫైల్ తెరుస్తున్నాను.' },
  { screen: 'vault', words: /\bvault\b|వాల్ట్/u, en: 'Opening your Vault.', te: 'వాల్ట్ తెరుస్తున్నాను.' },
  { screen: 'reminders', words: /^(open |show )?(my |all )?reminders( list)?$/, en: 'Opening your reminders.', te: 'మీ రిమైండర్లు తెరుస్తున్నాను.' },
  { screen: 'goals', words: /^(open |show )?(my |all )?goals( list)?$/, en: 'Opening your goals.', te: 'మీ గోల్స్ తెరుస్తున్నాను.' },
  { screen: 'home', words: /^(go |open |take me )?(to )?(the )?home( screen| page)?$/, en: 'Going home.', te: 'హోమ్‌కి వెళ్తున్నాను.' },
];
// Anything to write down or schedule needs the server.
const NEEDS_SERVER = /\d|\b(remind|reminder|set|add|create|new|write|note|habit|diary|tomorrow|today|tonight|morning|evening|night|every|daily|weekly)\b|రేపు|ఈరోజు|గుర్తు|రాయి|కొత్త/u;

export function quickNavigate(said: string, lang: VoiceLang): AssistantDraft | null {
  const text = said.toLowerCase().replace(/[.,!?]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!text || text.split(' ').length > 6) return null;
  // Risky screens open even with a time said ("change password tomorrow"), unless it's a reminder.
  const risky = RISKY.find(q => q.words.test(text));
  const hit = risky ? (/\d|\bremind|గుర్తు/u.test(text) ? null : risky) : NEEDS_SERVER.test(text) ? null : PLACES.find(q => q.words.test(text));
  if (!hit) return null;
  return {
    intent: 'navigate',
    reminder: null,
    goal: null,
    navigate: { screen: hit.screen, query: null, text: null },
    reply: lang === 'te' ? hit.te : hit.en,
    source: 'rules',
  };
}
