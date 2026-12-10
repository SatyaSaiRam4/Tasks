import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Toast from '@ant-design/react-native/lib/toast';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { brand, colors, font, radius, spacing, type as t } from '../../theme';
import { Backdrop } from '../../layouts/Backdrop';
import { Button } from '../../components/Button';
import { Segmented, IconButton } from '../../components/Controls';
import { Icon } from '../../components/Icon';
import { useMotion } from '../../hooks/useMotion';
import { formatDateTime } from '../../utils/date';
import { getErrorMessage } from '../../utils/apiError';
import { scheduleReminder } from '../../notifications';
import { useCreateReminderMutation } from '../reminders/remindersApi';
import { repeatLabel } from '../reminders/repeat';
import { useCreateActionMutation, useCreateTrackMutation, useListTracksQuery } from '../routines/routinesApi';
import type { RootStackParamList } from '../../navigation/RootNavigator';
import { useParseSpeechMutation, type AssistantDraft } from './assistantApi';
import { voice, voiceErrorText, type VoiceLang } from './voice';
import { findGoal, openScreen } from './assistantNav';
import { wakeSupported } from './wake';
import { useWakeSetting } from './wakeSetting';

const MODEL_PAGE = 'file:///android_asset/web/satya/index.html';
const LANG_KEY = 'memo.voiceLang';
const LANGS: { value: VoiceLang; label: string }[] = [
  { value: 'en', label: 'English' },
  { value: 'te', label: 'తెలుగు' },
];

type Phase = 'idle' | 'listening' | 'thinking' | 'confirm' | 'saving' | 'done';

const COPY = {
  en: {
    hello: 'Hi! Tap the mic and tell me a goal, a reminder, or where to go.',
    examples: ['Remind me to call Amma tomorrow at 7 pm', 'New goal: get fit in 30 days, walk every day', 'Open change password'],
    yes: 'Yes?',
    noGoal: 'I couldn’t find that goal, so here are all your goals.',
    wakeAsk: 'Want to wake me by saying “Hey Melo”?',
    wakeNote: 'I listen on your phone only, while Memo is open. Nothing is recorded.',
    wakeOn: 'Yay! Say “Hey Melo” anytime Memo is open.',
    wakeOff: 'Okay! Tap my mic when you need me.',
    listening: 'I’m listening…',
    thinking: 'Let me think…',
    parseFailed: 'I couldn’t understand that just now. Try again?',
    added: { reminder: 'Done! Your reminder is set.', goal: 'Done! Your goal is ready.' },
  },
  te: {
    hello: 'హాయ్! మైక్ నొక్కి మీ గోల్, రిమైండర్ లేదా ఏ స్క్రీన్ తెరవాలో చెప్పండి.',
    examples: ['రేపు సాయంత్రం 7 కి అమ్మకి కాల్ చేయమని గుర్తు చెయ్యి', 'కొత్త గోల్: 30 రోజుల్లో ఫిట్‌గా ఉండాలి, రోజూ వాకింగ్', 'సెట్టింగ్స్ తెరువు'],
    yes: 'చెప్పండి?',
    noGoal: 'ఆ గోల్ దొరకలేదు, మీ గోల్స్ అన్నీ చూపిస్తున్నాను.',
    wakeAsk: '“Hey Melo” అని పిలిస్తే రావాలా?',
    wakeNote: 'మెమో తెరిచి ఉన్నప్పుడు మాత్రమే, మీ ఫోన్‌లోనే వింటాను. ఏదీ రికార్డ్ కాదు.',
    wakeOn: 'సరే! మెమో తెరిచి ఉన్నప్పుడు “Hey Melo” అని పిలవండి.',
    wakeOff: 'సరే! అవసరమైతే నా మైక్ నొక్కండి.',
    listening: 'వింటున్నాను…',
    thinking: 'ఆలోచిస్తున్నాను…',
    parseFailed: 'ఇప్పుడు అర్థం కాలేదు. మళ్ళీ ప్రయత్నించండి.',
    added: { reminder: 'అయిపోయింది! రిమైండర్ సెట్ చేశాను.', goal: 'అయిపోయింది! మీ గోల్ రెడీ.' },
  },
};

/**
 * Talk to Melo: say a goal or a reminder and Melo sets it up, or ask for a
 * place in the app ("change my password") and he opens it (risky ones like
 * delete account only open; the user confirms there). Opened by the floating
 * mic or by saying "Hey Melo" (then he starts listening by himself). He leans in
 * with a hand to his ear while you talk (and nods along as you speak),
 * thinks, then says back what he understood and shows it. Nothing is saved
 * until you tap "Add it". Speech is turned into text by the phone; the text
 * is understood on Memo's server (assistant/parse).
 */
export function TalkToMeloScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const autoStart = useRoute<RouteProp<RootStackParamList, 'TalkToMelo'>>().params?.autoStart ?? false;
  const [wakeSetting, setWakeSetting] = useWakeSetting();
  const tracks = useListTracksQuery();
  const tracksRef = useRef(tracks.data);
  tracksRef.current = tracks.data;
  const { system: reduced } = useMotion();
  const [lang, setLang] = useState<VoiceLang>('en');
  const [phase, setPhase] = useState<Phase>('idle');
  const [heard, setHeard] = useState('');
  const [message, setMessage] = useState(COPY.en.hello);
  const [draft, setDraft] = useState<AssistantDraft | null>(null);
  const [saved, setSaved] = useState<{ kind: 'reminder' | 'goal'; id: string } | null>(null);
  const [ready, setReady] = useState(false);
  const web = useRef<React.ComponentRef<typeof WebView>>(null);
  const phaseRef = useRef<Phase>('idle');
  const langRef = useRef<VoiceLang>('en');
  const lastLevel = useRef(0);
  const [parse] = useParseSpeechMutation();
  const [createReminder] = useCreateReminderMutation();
  const [createTrack] = useCreateTrackMutation();
  const [createAction] = useCreateActionMutation();
  const pulse = useRef(new Animated.Value(0)).current;
  const copy = COPY[lang];

  const go = (next: Phase) => {
    phaseRef.current = next;
    setPhase(next);
  };
  const melo = useCallback((js: string) => web.current?.injectJavaScript(`try { ${js} } catch (e) {} true;`), []);

  /** Melo says `text` (bubble always; out loud when the phone has a voice for it). */
  const say = useCallback(
    async (text: string) => {
      setMessage(text);
      melo('window.melo.setTalking(true);');
      await voice.speak(text, langRef.current);
      melo('window.melo.setTalking(false);');
    },
    [melo],
  );

  useEffect(() => {
    AsyncStorage.getItem(LANG_KEY)
      .then(v => {
        if (v === 'te' || v === 'en') {
          setLang(v);
          langRef.current = v;
          setMessage(COPY[v].hello);
        }
      })
      .catch(() => undefined);
  }, []);

  const chooseLang = (next: VoiceLang) => {
    setLang(next);
    langRef.current = next;
    AsyncStorage.setItem(LANG_KEY, next).catch(() => undefined);
    if (phaseRef.current === 'idle') setMessage(COPY[next].hello);
  };

  const understand = useCallback(
    async (text: string) => {
      go('thinking');
      setMessage(COPY[langRef.current].thinking);
      melo("window.satya.now('think');");
      try {
        const result = await parse({ text, lang: langRef.current }).unwrap();
        if (result.intent === 'navigate' && result.navigate) {
          const { screen, query } = result.navigate;
          const goal = screen === 'goal' && query ? findGoal(tracksRef.current ?? [], query) : null;
          setDraft(null);
          go('idle');
          await say(screen === 'goal' && !goal ? COPY[langRef.current].noGoal : result.reply);
          openScreen(navigation, screen, goal);
          return;
        }
        if (result.intent === 'unknown') {
          setDraft(null);
          go('idle');
        } else {
          setDraft(result);
          go('confirm');
        }
        await say(result.reply);
      } catch {
        go('idle');
        await say(COPY[langRef.current].parseFailed);
      }
    },
    [melo, navigation, parse, say],
  );

  // What the phone hears.
  useEffect(
    () =>
      voice.listen(event => {
        if (event.type === 'partial') setHeard(event.text);
        else if (event.type === 'level') {
          // Melo nods along; a few updates a second are plenty.
          const now = Date.now();
          if (now - lastLevel.current > 120) {
            lastLevel.current = now;
            melo(`window.melo.setLevel(${event.value.toFixed(2)});`);
          }
        } else if (event.type === 'final') {
          melo('window.melo.setListening(false);');
          setHeard(event.text);
          understand(event.text);
        } else if (event.type === 'error') {
          melo('window.melo.setListening(false);');
          if (phaseRef.current === 'listening') {
            go('idle');
            say(voiceErrorText(event.code, langRef.current));
          }
        } else if (event.type === 'end' && phaseRef.current === 'listening') {
          melo('window.melo.setListening(false);');
          go('idle');
        }
      }),
    [melo, say, understand],
  );

  // Never leave the microphone or his voice on after leaving.
  useEffect(
    () => () => {
      voice.cancel();
      voice.stopSpeaking();
    },
    [],
  );

  // The mic button breathes while he listens.
  useEffect(() => {
    if (phase !== 'listening' || reduced) {
      pulse.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [phase, reduced, pulse]);

  const startListening = useCallback(async () => {
    if (phaseRef.current === 'listening') {
      voice.stop();
      return;
    }
    if (!voice.supported || !(await voice.isAvailable())) {
      say(voiceErrorText('unavailable', langRef.current));
      return;
    }
    if (!(await voice.askMic())) {
      say(voiceErrorText('permission', langRef.current));
      return;
    }
    voice.stopSpeaking();
    melo('window.melo.setTalking(false); window.melo.setListening(true);');
    setHeard('');
    setDraft(null);
    setSaved(null);
    setMessage(COPY[langRef.current].listening);
    go('listening');
    voice.start(langRef.current);
  }, [melo, say]);

  // Called with "Hey Melo": he answers and listens straight away.
  const woke = useRef(false);
  useEffect(() => {
    if (!autoStart || woke.current) return;
    woke.current = true;
    const timer = setTimeout(async () => {
      await say(COPY[langRef.current].yes);
      startListening();
    }, 400);
    return () => clearTimeout(timer);
  }, [autoStart, say, startListening]);

  const askWake = wakeSupported && wakeSetting === 'unset';
  const answerWake = async (yes: boolean) => {
    if (yes && !(await voice.askMic())) {
      say(voiceErrorText('permission', langRef.current));
      return;
    }
    setWakeSetting(yes ? 'on' : 'off');
    say(COPY[langRef.current][yes ? 'wakeOn' : 'wakeOff']);
  };

  const add = async () => {
    if (!draft) return;
    go('saving');
    try {
      if (draft.intent === 'reminder' && draft.reminder) {
        const r = await createReminder({ title: draft.reminder.title, remind_at: draft.reminder.remind_at, repeat: draft.reminder.repeat }).unwrap();
        if (new Date(r.remind_at).getTime() > Date.now()) await scheduleReminder(r).catch(() => undefined);
        setSaved({ kind: 'reminder', id: r.id });
      } else if (draft.intent === 'goal' && draft.goal) {
        const g = draft.goal;
        const track = await createTrack({ name: g.title, start_date: g.start_date, end_date: g.end_date }).unwrap();
        for (const habit of g.habits) {
          await createAction({ trackId: track.id, title: habit, repeat_type: 'DAILY', end_date: g.end_date }).unwrap();
        }
        setSaved({ kind: 'goal', id: track.id });
      }
      go('done');
      melo("window.satya.now('cheer');");
      say(COPY[langRef.current].added[draft.intent === 'goal' ? 'goal' : 'reminder']);
    } catch (err) {
      go('confirm');
      Toast.fail(getErrorMessage(err, 'Could not save it. Try again.'), 2);
    }
  };

  const openSaved = () => {
    if (!saved) return;
    if (saved.kind === 'goal') navigation.replace('TrackDetail', { trackId: saved.id });
    else navigation.replace('ReminderEditor', { reminderId: saved.id });
  };

  const listening = phase === 'listening';
  const busy = phase === 'thinking' || phase === 'saving';

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <Backdrop />
      <View style={styles.header}>
        <IconButton icon="x" onPress={() => navigation.goBack()} accessibilityLabel="Close" />
        <Text style={styles.title}>Talk to Melo</Text>
        <Segmented options={LANGS} value={lang} onChange={chooseLang} style={styles.langs} />
      </View>

      {/* Melo, with what he says above him. */}
      <View style={styles.stage}>
        <View style={styles.bubble} accessibilityLiveRegion="polite">
          <Text style={styles.bubbleText} maxFontSizeMultiplier={1.2}>
            {message}
          </Text>
          <View style={styles.tail} />
        </View>
        <View style={styles.meloBox}>
          <WebView
            ref={web}
            source={{ uri: `${MODEL_PAGE}?motion=${reduced ? 'reduced' : 'full'}&intro=short&gesture=wave` }}
            style={[styles.web, !ready && styles.hidden]}
            containerStyle={styles.web}
            originWhitelist={['file://*']}
            allowFileAccess
            allowFileAccessFromFileURLs
            javaScriptEnabled
            scrollEnabled={false}
            overScrollMode="never"
            androidLayerType="hardware"
            setSupportMultipleWindows={false}
            onShouldStartLoadWithRequest={req => req.url.startsWith('file:///android_asset/')}
            onMessage={e => {
              if (e.nativeEvent.data === 'loaded') setReady(true);
            }}
            pointerEvents="none"
          />
        </View>
      </View>

      <View style={styles.panel}>
        {heard ? (
          <Text style={styles.heard} numberOfLines={3}>
            “{heard}”
          </Text>
        ) : null}

        {(phase === 'confirm' || phase === 'saving') && draft ? (
          <DraftCard draft={draft} />
        ) : phase === 'idle' && askWake ? (
          <View style={styles.card}>
            <View style={styles.cardHead}>
              <Icon name="mic" size={16} color={colors.gold} />
              <Text style={t.micro}>Hey Melo</Text>
            </View>
            <Text style={t.subtitle}>{copy.wakeAsk}</Text>
            <Text style={t.caption}>{copy.wakeNote}</Text>
            <View style={[styles.actions, styles.wakeActions]}>
              <Button label={lang === 'te' ? 'వద్దు' : 'No thanks'} variant="secondary" onPress={() => answerWake(false)} fullWidth={false} style={styles.flex} />
              <Button label={lang === 'te' ? 'అవును' : 'Yes'} icon="check" onPress={() => answerWake(true)} fullWidth={false} style={styles.flex} />
            </View>
          </View>
        ) : phase === 'idle' && !heard ? (
          <View style={styles.examples}>
            <Text style={t.caption}>{lang === 'te' ? 'ఇలా చెప్పండి:' : 'Try saying:'}</Text>
            {copy.examples.map(e => (
              <Text key={e} style={styles.example}>
                “{e}”
              </Text>
            ))}
          </View>
        ) : null}

        {phase === 'confirm' || phase === 'saving' ? (
          <View style={styles.actions}>
            <Button label="Try again" variant="secondary" icon="mic" onPress={startListening} fullWidth={false} style={styles.flex} disabled={phase === 'saving'} />
            <Button label="Add it" icon="check" onPress={add} loading={phase === 'saving'} fullWidth={false} style={styles.flex} />
          </View>
        ) : phase === 'done' ? (
          <View style={styles.actions}>
            <Button label="Open it" variant="secondary" onPress={openSaved} fullWidth={false} style={styles.flex} />
            <Button label="Add another" icon="mic" onPress={startListening} fullWidth={false} style={styles.flex} />
          </View>
        ) : (
          <View style={styles.micRow}>
            <Animated.View
              style={[
                styles.micHalo,
                { opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.25, 0.6] }), transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.25] }) }] },
              ]}
            />
            <Pressable
              onPress={startListening}
              disabled={busy}
              style={({ pressed }) => [styles.mic, listening && styles.micOn, (pressed || busy) && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel={listening ? 'Stop listening' : 'Talk to Melo'}
            >
              <Icon name={listening ? 'check' : 'mic'} size={30} color={listening ? colors.onPrimary : brand.champagneLight} />
            </Pressable>
            <Text style={t.caption}>{busy ? copy.thinking : listening ? (lang === 'te' ? 'అయిపోతే నొక్కండి' : 'Tap when you’re done') : lang === 'te' ? 'మాట్లాడటానికి నొక్కండి' : 'Tap to talk'}</Text>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

/** What Melo understood, before anything is saved. */
function DraftCard({ draft }: { draft: AssistantDraft }) {
  if (draft.intent === 'reminder' && draft.reminder) {
    const repeat = draft.reminder.repeat !== 'NONE' ? repeatLabel(draft.reminder.repeat) : null;
    return (
      <View style={styles.card}>
        <View style={styles.cardHead}>
          <Icon name="bell" size={16} color={colors.gold} />
          <Text style={t.micro}>Reminder</Text>
        </View>
        <Text style={t.subtitle}>{draft.reminder.title}</Text>
        <Text style={t.caption}>
          {formatDateTime(draft.reminder.remind_at)}
          {repeat ? ` · ${repeat}` : ''}
        </Text>
      </View>
    );
  }
  if (draft.intent === 'goal' && draft.goal) {
    return (
      <View style={styles.card}>
        <View style={styles.cardHead}>
          <Icon name="target" size={16} color={colors.gold} />
          <Text style={t.micro}>Goal · {draft.goal.days} days</Text>
        </View>
        <Text style={t.subtitle}>{draft.goal.title}</Text>
        {draft.goal.habits.length ? (
          <ScrollView style={styles.habits} nestedScrollEnabled>
            {draft.goal.habits.map(h => (
              <Text key={h} style={t.caption}>
                • {h} <Text style={styles.daily}>daily</Text>
              </Text>
            ))}
          </ScrollView>
        ) : (
          <Text style={t.caption}>Add daily habits to it next.</Text>
        )}
      </View>
    );
  }
  return null;
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  title: {
    ...t.heading,
    flex: 1,
  },
  langs: {
    width: 170,
  },
  stage: {
    flex: 1,
    minHeight: 220,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  meloBox: {
    flex: 1,
  },
  web: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  hidden: {
    opacity: 0,
  },
  bubble: {
    alignSelf: 'center',
    maxWidth: 320,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: brand.midnight,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.heroGoldLine,
  },
  bubbleText: {
    ...font.semibold,
    fontSize: 15,
    lineHeight: 21,
    color: brand.champagneLight,
    textAlign: 'center',
  },
  tail: {
    position: 'absolute',
    bottom: -6,
    alignSelf: 'center',
    width: 14,
    height: 14,
    backgroundColor: brand.midnight,
    borderRightWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.heroGoldLine,
    transform: [{ rotate: '45deg' }],
  },
  panel: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
    gap: spacing.md,
  },
  heard: {
    ...font.medium,
    fontSize: 15,
    lineHeight: 21,
    color: colors.textSecondary,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  examples: {
    alignItems: 'center',
    gap: 4,
  },
  example: {
    ...font.medium,
    fontSize: 13.5,
    color: colors.gold,
    textAlign: 'center',
  },
  card: {
    gap: 4,
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.goldLine,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: 2,
  },
  habits: {
    maxHeight: 110,
    marginTop: 2,
  },
  daily: {
    color: colors.textTertiary,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  wakeActions: {
    marginTop: spacing.sm,
  },
  micRow: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  micHalo: {
    position: 'absolute',
    top: -6,
    width: 92,
    height: 92,
    borderRadius: 46,
    backgroundColor: colors.gold,
  },
  mic: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: brand.midnight,
    borderWidth: 1,
    borderColor: colors.heroGoldLine,
  },
  micOn: {
    backgroundColor: colors.gold,
  },
  pressed: {
    opacity: 0.7,
  },
});
