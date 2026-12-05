import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { WebView } from 'react-native-webview';

const SITE_URL = process.env.EXPO_PUBLIC_MV_NOTE_URL ||
  'https://pdariusxvii.github.io/mv-collection-exposicao/';

const MOBILE_POLISH = `
  (function () {
    var style = document.createElement('style');
    style.textContent = [
      ':root { --safe-area-inset-top: env(safe-area-inset-top, 0px); --safe-area-inset-bottom: env(safe-area-inset-bottom, 0px); }',
      'html, body { overscroll-behavior-y: auto !important; overflow-x: hidden !important; }',
      'body { -webkit-tap-highlight-color: transparent; }',
      'body.native-app { overflow-y: auto !important; }',
      '.touch-paint, .touch-paint canvas { touch-action: none !important; overscroll-behavior: none !important; -webkit-user-select: none !important; user-select: none !important; }',
      '.touch-paint { position: relative !important; isolation: isolate; }',
      '.touch-paint canvas { width: 100% !important; height: 100% !important; display: block; }',
      '.touch-paint [aria-label="Diminuir zoom"], .touch-paint [aria-label="Aumentar zoom"] { width: 48px !important; height: 48px !important; font-size: 26px !important; }',
      '.touch-paint [aria-label="Ajustar à tela"] { min-width: 76px !important; min-height: 48px !important; padding-inline: 12px !important; }',
      '.native-app button, .native-app [role="button"] { touch-action: manipulation; }',
      '@media (max-width: 600px) { .touch-paint > div[aria-hidden="true"] { top: max(env(safe-area-inset-top), 12px) !important; } }',
      'button, [role="button"] { min-height: 44px; min-width: 44px; }',
      '.editor-scroll { -webkit-overflow-scrolling: touch; scrollbar-width: thin; overscroll-behavior-y: contain; }',
      '.editor-scroll:focus-visible { outline: 3px solid var(--ring, #4d6bff); outline-offset: -3px; }',
      'input, textarea, select { font-size: 16px !important; }',
      '.native-app .safe-top { padding-top: max(env(safe-area-inset-top), 8px); }',
      '.native-app .safe-bottom { padding-bottom: max(env(safe-area-inset-bottom), 16px); }',
    ].join('');
    document.head.appendChild(style);
    document.documentElement.classList.add('native-app');
    document.body.classList.add('native-app');
    // O editor implementa pinch e pan com dois dedos no canvas.
    // Não bloqueamos gesturestart: o WebView precisa entregar o gesto ao editor.
    document.addEventListener('dblclick', function (event) {
      if (event.target && event.target.closest && event.target.closest('.touch-paint')) event.preventDefault();
    }, { passive: false });
  })();
  true;
`;

function isExternalUrl(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'mailto:' || parsed.protocol === 'tel:' ||
      (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') ||
      parsed.host !== new URL(SITE_URL).host;
  } catch {
    return false;
  }
}

export default function App() {
  const webViewRef = useRef(null);
  const [canGoBack, setCanGoBack] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showAssistiveTools, setShowAssistiveTools] = useState(false);

  useEffect(() => {
    if (Platform.OS !== 'android') return undefined;

    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (canGoBack) {
        webViewRef.current?.goBack();
        return true;
      }
      return false;
    });

    return () => subscription.remove();
  }, [canGoBack]);

  const openExternalLink = (url) => {
    if (isExternalUrl(url)) {
      Linking.openURL(url).catch(() => undefined);
      return false;
    }
    return true;
  };

  const clickExistingTool = (labels) => {
    const serializedLabels = JSON.stringify(labels);
    webViewRef.current?.injectJavaScript(`
      (function () {
        var labels = ${serializedLabels};
        var elements = Array.from(document.querySelectorAll('button, [role="button"]'));
        var target = elements.find(function (element) {
          var text = ((element.getAttribute('aria-label') || '') + ' ' +
            (element.getAttribute('title') || '') + ' ' + (element.textContent || '')).toLowerCase();
          return labels.some(function (label) { return text.indexOf(label.toLowerCase()) !== -1; });
        });
        if (target) target.click();
      })();
      true;
    `);
  };

  if (hasError) {
    return (
      <View style={styles.errorScreen}>
        <StatusBar style="light" />
        <Text style={styles.title}>MV Note</Text>
        <Text style={styles.message}>Não foi possível carregar o caderno.</Text>
        <Pressable style={styles.button} onPress={() => setHasError(false)}>
          <Text style={styles.buttonText}>Tentar novamente</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      {loading && (
        <View style={styles.loadingBar} pointerEvents="none">
          <ActivityIndicator color="#ffffff" size="small" />
          <Text style={styles.loadingText}>Abrindo seu caderno…</Text>
        </View>
      )}
      <WebView
        ref={webViewRef}
        source={{ uri: SITE_URL }}
        style={styles.webView}
        originWhitelist={['http://*', 'https://*', 'mailto:*', 'tel:*']}
        javaScriptEnabled
        domStorageEnabled
        cacheEnabled
        cacheMode="LOAD_DEFAULT"
        setBuiltInZoomControls={false}
        setDisplayZoomControls={false}
        injectedJavaScriptBeforeContentLoaded={MOBILE_POLISH}
        injectedJavaScript={MOBILE_POLISH}
        allowingBackForwardNavigationGestures={false}
        setSupportMultipleWindows={false}
        overScrollMode="never"
        nestedScrollEnabled
        scrollEnabled
        showsVerticalScrollIndicator
        bounces={false}
        androidLayerType="hardware"
        textZoom={100}
        allowsLinkPreview={false}
        dataDetectorTypes="none"
        onNavigationStateChange={(state) => setCanGoBack(state.canGoBack)}
        onShouldStartLoadWithRequest={(request) => openExternalLink(request.url)}
        onLoadStart={() => { setLoading(true); setHasError(false); }}
        onLoadEnd={() => setLoading(false)}
        onError={() => { setLoading(false); setHasError(true); }}
        onHttpError={(event) => {
          if (event.nativeEvent.statusCode >= 400) {
            setLoading(false);
            setHasError(true);
          }
        }}
      />
      <View pointerEvents="box-none" style={styles.assistiveLayer}>
        {showAssistiveTools && (
          <View style={styles.toolDock}>
            <Pressable accessibilityLabel="Desfazer" style={styles.toolButton} onPress={() => clickExistingTool(['Desfazer'])}>
              <Text style={styles.toolIcon}>↶</Text>
            </Pressable>
            <Pressable accessibilityLabel="Refazer" style={styles.toolButton} onPress={() => clickExistingTool(['Refazer'])}>
              <Text style={styles.toolIcon}>↷</Text>
            </Pressable>
            <Pressable accessibilityLabel="Diminuir zoom" style={styles.toolButton} onPress={() => clickExistingTool(['Diminuir zoom'])}>
              <Text style={styles.toolIcon}>−</Text>
            </Pressable>
            <Pressable accessibilityLabel="Aumentar zoom" style={styles.toolButton} onPress={() => clickExistingTool(['Aumentar zoom'])}>
              <Text style={styles.toolIcon}>＋</Text>
            </Pressable>
            <Pressable accessibilityLabel="Ajustar à tela" style={styles.toolButton} onPress={() => clickExistingTool(['Ajustar à tela'])}>
              <Text style={styles.toolIcon}>⌗</Text>
            </Pressable>
          </View>
        )}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={showAssistiveTools ? 'Fechar ferramentas rápidas' : 'Abrir ferramentas rápidas'}
          style={styles.assistiveButton}
          onPress={() => setShowAssistiveTools((visible) => !visible)}
        >
          <Text style={styles.assistiveIcon}>{showAssistiveTools ? '×' : '✦'}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#05071c' },
  webView: { flex: 1, backgroundColor: '#05071c' },
  loadingBar: {
    position: 'absolute',
    zIndex: 10,
    top: 14,
    left: 18,
    right: 18,
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: '#11183d',
  },
  loadingText: { color: '#e8ebff', fontSize: 13, fontWeight: '600' },
  assistiveLayer: {
    position: 'absolute',
    right: 16,
    bottom: 18,
    alignItems: 'flex-end',
    gap: 10,
  },
  toolDock: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    maxWidth: 276,
    gap: 8,
    padding: 8,
    borderRadius: 18,
    backgroundColor: '#11183d',
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  toolButton: {
    width: 48,
    height: 48,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#263a82',
    borderWidth: 1,
    borderColor: '#6275c8',
  },
  toolIcon: { color: '#ffffff', fontSize: 23, fontWeight: '700' },
  assistiveButton: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0025f8',
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 8,
  },
  assistiveIcon: { color: '#ffffff', fontSize: 27, fontWeight: '700' },
  errorScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#05071c',
  },
  title: { color: '#ffffff', fontSize: 30, fontWeight: '800', marginBottom: 12 },
  message: { color: '#c8cbe0', fontSize: 16, textAlign: 'center', marginBottom: 24 },
  button: { backgroundColor: '#0025f8', borderRadius: 12, paddingHorizontal: 20, paddingVertical: 13 },
  buttonText: { color: '#ffffff', fontSize: 16, fontWeight: '700' },
});
