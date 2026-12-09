import React, { useState } from 'react';
import { Animated, Linking, StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { useRoute, type RouteProp } from '@react-navigation/native';
import { colors, gradients } from '../../../theme';
import { Screen } from '../../../components/Screen';
import { ScreenHeader } from '../../../components/ScreenHeader';
import { ErrorState } from '../../../components/Feedback';
import { Button } from '../../../components/Button';
import { ProgressBar } from '../../../components/Progress';
import { useLayout } from '../../../hooks/useLayout';
import type { RootStackParamList } from '../../../navigation/RootNavigator';

/** Only ordinary web pages load in the reader; app links (intent:, tel:, …) are ignored. */
function isWebPage(url: string): boolean {
  return url.startsWith('https://') || url === 'about:blank';
}

/**
 * Reads a news story inside Memo: the publisher's own page, full screen,
 * with Back to return to the list. The page is shown as the publisher made
 * it (their text, pictures and ads); Memo adds nothing to it and the page
 * can't talk to the app (no bridge, no file access, no pop-up windows).
 */
export function NewsArticleScreen() {
  const { params } = useRoute<RouteProp<RootStackParamList, 'NewsArticle'>>();
  const { gutter } = useLayout();
  const [progress, setProgress] = useState(0);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  return (
    <Screen scroll={false} edges={['top', 'bottom']}>
      <ScreenHeader title={params.source} subtitle="News" />
      <View style={[styles.page, { marginHorizontal: -gutter }]}>
        {failed ? (
          <View style={styles.failed}>
            <ErrorState
              message="This story didn’t load. Check your connection, or open it in your browser."
              onRetry={() => {
                setFailed(false);
                setAttempt(a => a + 1);
              }}
            />
            <Button
              label="Open in browser"
              variant="ghost"
              fullWidth={false}
              onPress={() => Linking.openURL(params.url).catch(() => undefined)}
            />
          </View>
        ) : (
          <>
            <WebView
              key={attempt}
              source={{ uri: params.url }}
              style={styles.web}
              originWhitelist={['https://*']}
              onShouldStartLoadWithRequest={req => isWebPage(req.url)}
              setSupportMultipleWindows={false}
              allowFileAccess={false}
              allowsBackForwardNavigationGestures
              mediaPlaybackRequiresUserAction
              thirdPartyCookiesEnabled={false}
              onLoadProgress={e => setProgress(e.nativeEvent.progress)}
              onError={() => setFailed(true)}
              onHttpError={e => {
                if (e.nativeEvent.statusCode >= 500) setFailed(true);
              }}
            />
            {progress < 1 ? (
              <Animated.View style={styles.bar} pointerEvents="none">
                <ProgressBar progress={Math.max(progress, 0.08)} height={3} colorsPair={gradients.gold} />
              </Animated.View>
            ) : null}
          </>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  web: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  failed: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  bar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
});
