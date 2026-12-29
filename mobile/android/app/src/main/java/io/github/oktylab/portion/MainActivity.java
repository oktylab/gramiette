package io.github.oktylab.portion;

import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.webkit.WebView;
import androidx.activity.BackEventCompat;
import androidx.activity.OnBackPressedCallback;
import androidx.annotation.NonNull;
import androidx.core.splashscreen.SplashScreen;
import androidx.core.splashscreen.SplashScreenViewProvider;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;
import java.io.IOException;
import java.security.GeneralSecurityException;
import java.security.KeyStore;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;

/**
 * The app's one screen: Capacitor's web view, showing the pages inside this APK. Capacitor loads
 * the plugins from npm packages by itself; the ones that live here are registered here.
 */
public class MainActivity extends BridgeActivity {

    static final String EXTRA_PATH = "path";
    private static final String OFF_ACCOUNT = "off_account";
    /** Any app may start this activity, so only these pages open from outside. */
    private static final List<String> PATHS = Arrays.asList("/add", "/scan", "/activity");
    /** The launch screen goes after this, even if the page never says that it is there. */
    private static final long LAUNCH_MOST_MS = 3000;
    private static String path;
    private boolean drawn;

    /** The page the widget asked for, once; the app reads it when it has started (WidgetPlugin). */
    static String takePath() {
        String p = path;
        path = null;
        return p;
    }

    private static boolean keepPath(Intent intent) {
        String p = intent == null ? null : intent.getStringExtra(EXTRA_PATH);
        if (p == null || !PATHS.contains(p)) return false;
        path = p;
        return true;
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        if (keepPath(intent) && bridge != null) bridge.getWebView().evaluateJavascript("window.__appOpened && window.__appOpened()", null);
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        keepLaunchScreen();
        registerPlugin(ScanPlugin.class);
        registerPlugin(DownloadPlugin.class);
        registerPlugin(FilesPlugin.class);
        registerPlugin(HealthPlugin.class);
        registerPlugin(WidgetPlugin.class);
        registerPlugin(BackupPlugin.class);
        registerPlugin(TouchPlugin.class);
        registerPlugin(RecorderPlugin.class);
        // not when Android brings the app back after it was cleared: that button was pressed long ago
        if (savedInstanceState == null) keepPath(getIntent());
        super.onCreate(savedInstanceState);
        forgetOffAccount();
        if (bridge == null) return;
        bridge.setWebViewClient(new AppWebViewClient(bridge));
        bridge.addWebViewListener(firstPicture);

        getOnBackPressedDispatcher().addCallback(this, back);
    }

    /** Android's launch screen stays until the page has drawn the same picture, and leaves without moving anything. */
    private void keepLaunchScreen() {
        SplashScreen launch = SplashScreen.installSplashScreen(this);
        long until = SystemClock.uptimeMillis() + LAUNCH_MOST_MS;
        launch.setKeepOnScreenCondition(() -> !drawn && SystemClock.uptimeMillis() < until);
        launch.setOnExitAnimationListener(SplashScreenViewProvider::remove);
    }

    private final WebViewListener firstPicture = new WebViewListener() {
        @Override
        public void onPageCommitVisible(WebView view, String url) {
            if (drawn) return;
            view.postVisualStateCallback(0, new WebView.VisualStateCallback() {
                @Override
                public void onComplete(long requestId) {
                    drawn = true;
                }
            });
        }
    };

    /** The Open Food Facts account an early version could keep: nothing asks for it any more, so it goes, with its key. */
    private void forgetOffAccount() {
        if (getSharedPreferences(OFF_ACCOUNT, MODE_PRIVATE).getAll().isEmpty()) return;
        deleteSharedPreferences(OFF_ACCOUNT);
        try {
            KeyStore store = KeyStore.getInstance("AndroidKeyStore");
            store.load(null);
            store.deleteEntry(OFF_ACCOUNT);
        } catch (GeneralSecurityException | IOException e) {
            // the key alone opens nothing
        }
    }

    /** On Android 13 and up the phone shows its own way home, as long as nobody here waits for Back. */
    void keepBack(boolean inside) {
        back.setEnabled(inside || Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU);
    }

    /**
     * Back (the button or the gesture): the page closes what lies open on top (a sheet, a menu). With nothing
     * to close it goes a page back, and leaves the app from the first one. While the gesture is held the page
     * hears how far it is and moves along (src/page/gestures/systemBack.ts).
     */
    private final OnBackPressedCallback back = new OnBackPressedCallback(true) {
        private boolean telling;
        private float latest = -1;

        @Override
        public void handleOnBackStarted(@NonNull BackEventCompat event) {
            latest = -1;
            tell("start", 0);
        }

        @Override
        public void handleOnBackProgressed(@NonNull BackEventCompat event) {
            // one message at a time: a busy page gets the newest place, not a line of old ones
            latest = event.getProgress();
            if (!telling) next();
        }

        @Override
        public void handleOnBackCancelled() {
            latest = -1;
            tell("cancel", 0);
        }

        @Override
        public void handleOnBackPressed() {
            latest = -1;
            WebView webView = bridge.getWebView();
            webView.evaluateJavascript("window.__appBack ? window.__appBack() : false", (handled) -> {
                if ("true".equals(handled)) return;
                if (webView.canGoBack()) webView.goBack();
                else moveTaskToBack(true);
            });
        }

        private void next() {
            if (latest < 0) return;
            float at = latest;
            latest = -1;
            telling = true;
            bridge.getWebView().evaluateJavascript(call("move", at), (ignored) -> {
                telling = false;
                next();
            });
        }

        private void tell(String what, float at) {
            bridge.getWebView().evaluateJavascript(call(what, at), null);
        }

        private String call(String what, float at) {
            return String.format(Locale.ROOT, "window.__appBackMove && window.__appBackMove('%s', %.4f)", what, at);
        }
    };
}
