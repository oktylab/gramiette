package io.github.oktylab.gramiette;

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
import java.util.Arrays;
import java.util.Locale;

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
public class MainActivity extends BridgeActivity {
    static final String EXTRA_PATH = "path";
    private static String path;
    private boolean drawn;

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    static String takePath() {
        String p = path;
        path = null;
        return p;
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private static boolean keepPath(Intent intent) {
        String p = intent == null ? null : intent.getStringExtra(EXTRA_PATH);
        if (p == null || !Arrays.asList("/add", "/scan", "/activity").contains(p)) return false;
        path = p;
        return true;
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        if (keepPath(intent) && bridge != null) bridge.getWebView().evaluateJavascript("window.__appOpened && window.__appOpened()", null);
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
        if (savedInstanceState == null) keepPath(getIntent());
        super.onCreate(savedInstanceState);
        if (bridge == null) return;
        bridge.setWebViewClient(new AppWebViewClient(bridge));
        bridge.addWebViewListener(firstPicture);

        getOnBackPressedDispatcher().addCallback(this, back);
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private void keepLaunchScreen() {
        SplashScreen launch = SplashScreen.installSplashScreen(this);
        long until = SystemClock.uptimeMillis() + 3000;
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

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    void keepBack(boolean inside) {
        back.setEnabled(inside || Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU);
    }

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
