import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { brand, colors, font, radius, spacing, type as t } from '../../theme';
import { Backdrop } from '../../layouts/Backdrop';
import { Button } from '../../components/Button';
import { Segmented, IconButton } from '../../components/Controls';
import { Icon } from '../../components/Icon';
import { useMotion } from '../../hooks/useMotion';
import { useAppSelector } from '../../app/hooks';
import { selectVaultUnlocked } from '../vault/vaultSlice';
import { useListTracksQuery } from '../routines/routinesApi';
import type { RootStackParamList } from '../../navigation/RootNavigator';
import { useParseSpeechMutation, type AssistantDraft } from './assistantApi';
import { voice, voiceErrorText, type VoiceEvent, type VoiceLang } from './voice';
import { openDraft, quickNavigate } from './assistantNav';
import { wakeSupported } from './wake';
import { useWakeSetting } from './wakeSetting';

const MODEL_PAGE = 'file:///android_asset/web/satya/index.html';
const LANG_KEY = 'memo.voiceLang';
const LANGS: { value: VoiceLang; label: string }[] = [
  { value: 'en', label: 'English' },
  { value: 'te', label: 'తెలుగు' },
];

type Phase = 'idle' | 'listening' | 'thinking';

const COPY = {
  en: {
    hello: 'Hi! Tap the mic and tell me what you need.',
    examples: ['Remind me to call Amma tomorrow at 7 pm', 'Write a note: buy milk and eggs', 'Change my password'],
    yes: 'Yes? I’m listening…',
    listening: 'I’m listening…',
    thinking: 'Let me think…',
    parseFailed: 'I couldn’t understand that just now. Try again?',
    filled: { reminder: 'Here’s your reminder. Check it and tap Save.', goal: 'Here’s your goal. Check it and tap Create.' },
    noGoal: 'I couldn’t find that goal, so here are all your goals.',
    wakeAsk: 'Want to wake me by saying “Hey Melo”?',
    wakeNote: 'I listen on your phone only, while Memo is open. Nothing is recorded.',
    wakeOn: 'Yay! Say “Hey Melo” anytime Memo is open.',
    wakeOff: 'Okay! Tap my mic when you need me.',
  },
  te: {
    hello: 'హాయ్! మైక్ నొక్కి మీకు ఏం కావాలో చెప్పండి.',
    examples: ['రేపు సాయంత్రం 7 కి అమ్మకి కాల్ చేయమని గుర్తు చెయ్యి', 'నోట్ రాయి: పాలు, గుడ్లు కొనాలి', 'పాస్‌వర్డ్ మార్చాలి'],
    yes: 'చెప్పండి, వింటున్నాను…',
    listening: 'వింటున్నాను…',
    thinking: 'ఆలోచిస్తున్నాను…',
    parseFailed: 'ఇప్పుడు అర్థం కాలేదు. మళ్ళీ ప్రయత్నించండి.',
    filled: { reminder: 'మీ రిమైండర్ రెడీ. చూసి Save నొక్కండి.', goal: 'మీ గోల్ రెడీ. చూసి Create నొక్కండి.' },
    noGoal: 'ఆ గోల్ దొరకలేదు, మీ గోల్స్ అన్నీ చూపిస్తున్నాను.',
    wakeAsk: '“Hey Melo” అని పిలిస్తే రావాలా?',
    wakeNote: 'మెమో తెరిచి ఉన్నప్పుడు మాత్రమే, మీ ఫోన్‌లోనే వింటాను. ఏదీ రికార్డ్ కాదు.',
    wakeOn: 'సరే! మెమో తెరిచి ఉన్నప్పుడు “Hey Melo” అని పిలవండి.',
    wakeOff: 'సరే! అవసరమైతే నా మైక్ నొక్కండి.',
  },
};

/** Nothing (clear) was said: Melo goes back to waiting for "Hey Melo", like "Ok Google". */
const SILENT: Extract<VoiceEvent, { type: 'error' }>['code'][] = ['no-speech', 'no-match'];

/**
 * Talk to Melo: say what you need and Melo opens it. Reminders, goals,
 * habits and notes open their editor already filled in with what was said
 * (nothing is saved until the user taps Save there); any other place in
 * the app just opens ("change my password"). Risky ones like delete
 * account only open; the user confirms there. Opened by the floating mic or
 * by saying "Hey Melo", and works like "Ok Google": he listens at once (no
 * tap), and if nothing is said he closes by himself after a few seconds and
 * goes back to waiting for "Hey Melo". If he didn't understand, he says so
 * and listens once more.
 *
 * Fast on purpose: plain "open X" asks are matched on the phone (no server
 * call), listening starts before Melo's 3D page has loaded (the page loads
 * after the screen has slid in), and his spoken answer keeps playing over
 * the screen he opens instead of holding it back.
 */
export function TalkToMeloScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const autoStart = useRoute<RouteProp<RootStackParamList, 'TalkToMelo'>>().params?.autoStart ?? false;
  const [wakeSetting, setWakeSetting] = useWakeSetting();
  const tracks = useListTracksQuery();
  const goalsRef = useRef(tracks.data);
  goalsRef.current = tracks.data;
  const vaultUnlocked = useAppSelector(selectVaultUnlocked);
  const vaultRef = useRef(vaultUnlocked);
  vaultRef.current = vaultUnlocked;
  const { system: reduced } = useMotion();
  const [lang, setLang] = useState<VoiceLang>('en');
  const [phase, setPhase] = useState<Phase>('idle');
  const [heard, setHeard] = useState('');
  const [message, setMessage] = useState(COPY.en.yes);
  const [ready, setReady] = useState(false);
  const [showMelo, setShowMelo] = useState(false);
  const web = useRef<React.ComponentRef<typeof WebView>>(null);
  const phaseRef = useRef<Phase>('idle');
  const langRef = useRef<VoiceLang>('en');
  const lastLevel = useRef(0);
  // One more try after "I didn't get that"; a busy mic gets a couple of quick retries.
  const retries = useRef(0);
  const busyRetries = useRef(0);
  // Leaving for the screen Melo opened: his answer keeps playing.
  const leaving = useRef(false);
  const [parse] = useParseSpeechMutation();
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

  /** Back to where the user was; "Hey Melo" is ready again there. Never left waiting for a tap. */
  const close = useCallback(() => {
    if (navigation.isFocused()) navigation.goBack();
  }, [navigation]);
  const sayAndClose = useCallback(
    async (text: string) => {
      await say(text);
      close();
    },
    [close, say],
  );

  // Melo's 3D page is heavy: load it once the screen has finished sliding in.
  useEffect(() => {
    const show = () => setShowMelo(true);
    const unsub = navigation.addListener('transitionEnd', show);
    const timer = setTimeout(show, 450);
    return () => {
      unsub();
      clearTimeout(timer);
    };
  }, [navigation]);

  useEffect(() => {
    AsyncStorage.getItem(LANG_KEY)
      .then(v => {
        if (v === 'te' || v === 'en') {
          setLang(v);
          langRef.current = v;
          if (phaseRef.current === 'listening') setMessage(COPY[v].yes);
          else if (phaseRef.current === 'idle') setMessage(COPY[v].hello);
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

  const startListening = useCallback(
    async (quiet = false) => {
      if (phaseRef.current === 'listening') {
        voice.stop();
        return;
      }
      if (!voice.supported || !(await voice.isAvailable())) {
        sayAndClose(voiceErrorText('unavailable', langRef.current));
        return;
      }
      if (!(await voice.askMic())) {
        sayAndClose(voiceErrorText('permission', langRef.current));
        return;
      }
      voice.stopSpeaking();
      melo('window.melo.setTalking(false); window.melo.setListening(true);');
      setHeard('');
      if (!quiet) setMessage(COPY[langRef.current].listening);
      go('listening');
      voice.start(langRef.current);
    },
    [melo, sayAndClose],
  );

  /** Acts on what Melo understood: opens the screen (filled in), or asks again. */
  const act = useCallback(
    async (result: AssistantDraft) => {
      if (result.intent === 'unknown' || (result.intent === 'navigate' && !result.navigate)) {
        go('idle');
        await say(result.reply);
        if (retries.current < 1) {
          retries.current += 1;
          startListening();
        } else close();
        return;
      }
      leaving.current = true;
      const outcome = openDraft(navigation, result, { goals: goalsRef.current ?? [], vaultUnlocked: vaultRef.current });
      const l = langRef.current;
      const reply = outcome === 'no-goal' ? COPY[l].noGoal : result.intent === 'reminder' ? COPY[l].filled.reminder : result.intent === 'goal' ? COPY[l].filled.goal : result.reply;
      voice.speak(reply, l);
    },
    [close, navigation, say, startListening],
  );

  const understand = useCallback(
    async (text: string) => {
      // Plain "open X": no server round trip.
      const quick = quickNavigate(text, langRef.current);
      if (quick) return act(quick);
      go('thinking');
      setMessage(COPY[langRef.current].thinking);
      melo("window.satya.now('think');");
      try {
        await act(await parse({ text, lang: langRef.current }).unwrap());
      } catch {
        go('idle');
        await say(COPY[langRef.current].parseFailed);
        if (retries.current < 1) {
          retries.current += 1;
          startListening();
        } else close();
      }
    },
    [act, close, melo, parse, say, startListening],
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
          if (phaseRef.current !== 'listening') return;
          go('idle');
          if (SILENT.includes(event.code)) {
            // Nothing said: close quietly; "Hey Melo" is ready again.
            close();
          } else if (event.code === 'busy' && busyRetries.current < 2) {
            busyRetries.current += 1;
            setTimeout(() => startListening(true), 300);
          } else {
            // No internet, no mic permission, language missing…: say why, then close.
            sayAndClose(voiceErrorText(event.code, langRef.current));
          }
        } else if (event.type === 'end' && phaseRef.current === 'listening') {
          // Listening ended without any result: close rather than wait for a tap.
          melo('window.melo.setListening(false);');
          go('idle');
          close();
        }
      }),
    [close, melo, sayAndClose, startListening, understand],
  );

  // Never leave the microphone on after leaving (his answer may finish over the next screen).
  useEffect(
    () => () => {
      voice.cancel();
      if (!leaving.current) voice.stopSpeaking();
    },
    [],
  );

  const askWake = wakeSupported && wakeSetting === 'unset' && !autoStart;

  // The first time, he asks about "Hey Melo" before listening.
  useEffect(() => {
    if (askWake && phaseRef.current === 'idle') setMessage(COPY[langRef.current].wakeAsk);
  }, [askWake]);

  // Listen straight away, however he was opened (once the "Hey Melo" question is out of the way).
  const started = useRef(false);
  useEffect(() => {
    if (started.current || wakeSetting === null || askWake) return;
    started.current = true;
    startListening(true);
  }, [askWake, wakeSetting, startListening]);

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

  const tapMic = () => {
    retries.current = 0;
    startListening();
  };

  const answerWake = async (yes: boolean) => {
    if (yes && !(await voice.askMic())) {
      say(voiceErrorText('permission', langRef.current));
      return;
    }
    setWakeSetting(yes ? 'on' : 'off');
    await say(COPY[langRef.current][yes ? 'wakeOn' : 'wakeOff']);
    // Then on to what they opened him for.
    started.current = true;
    startListening();
  };

  const listening = phase === 'listening';
  const busy = phase === 'thinking';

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
          {showMelo ? (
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
                if (e.nativeEvent.data !== 'loaded') return;
                setReady(true);
                // Listening may have started before he loaded.
                if (phaseRef.current === 'listening') melo('window.melo.setListening(true);');
              }}
              pointerEvents="none"
            />
          ) : null}
        </View>
      </View>

      <View style={styles.panel}>
        {heard ? (
          <Text style={styles.heard} numberOfLines={3}>
            “{heard}”
          </Text>
        ) : null}

        {phase === 'idle' && askWake ? (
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

        <View style={styles.micRow}>
          <Animated.View
            style={[
              styles.micHalo,
              { opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.25, 0.6] }), transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.25] }) }] },
            ]}
          />
          <Pressable
            onPress={tapMic}
            disabled={busy}
            style={({ pressed }) => [styles.mic, listening && styles.micOn, (pressed || busy) && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel={listening ? 'Stop listening' : 'Talk to Melo'}
          >
            <Icon name={listening ? 'check' : 'mic'} size={30} color={listening ? colors.onPrimary : brand.champagneLight} />
          </Pressable>
          <Text style={t.caption}>{busy ? copy.thinking : listening ? (lang === 'te' ? 'వింటున్నాను…' : 'Listening…') : lang === 'te' ? 'మాట్లాడటానికి నొక్కండి' : 'Tap to talk'}</Text>
        </View>
      </View>
    </SafeAreaView>
  );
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
