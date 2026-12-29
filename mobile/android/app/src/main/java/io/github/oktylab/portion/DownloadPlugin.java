package io.github.oktylab.portion;

import android.Manifest;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

/**
 * The page's side of the notice of a download (src/page/native/downloadNotice.ts). The page itself loads the map.
 *
 *   show({ title, text, percent })   as long as this one stands, the page goes on behind other apps
 *   done({ title, text })            one of its own, which stays until it is touched
 *   end()
 */
@CapacitorPlugin(
    name = "Downloads",
    permissions = @Permission(alias = "notice", strings = { "android.permission.POST_NOTIFICATIONS" })
)
public class DownloadPlugin extends Plugin {

    private boolean isAsked;

    @PluginMethod
    public void show(PluginCall call) {
        // refused, the download goes on all the same while the app is open
        if (!isAsked && getPermissionState("notice") == PermissionState.PROMPT) {
            isAsked = true;
            requestPermissionForAlias("notice", call, "answered");
            return;
        }
        String title = call.getString("title", "");
        String text = call.getString("text", "");
        int percent = call.getInt("percent", 0);
        getBridge().executeOnMainThread(() -> {
            try {
                DownloadService.show(getContext(), title, text, percent);
                call.resolve();
            } catch (RuntimeException e) {
                // Android starts none from behind another app
                call.reject(e.toString(), "failed", e);
            }
        });
    }

    @PermissionCallback
    private void answered(PluginCall call) {
        show(call);
    }

    @PluginMethod
    public void done(PluginCall call) {
        DownloadService.tellDone(getContext(), call.getString("title", ""), call.getString("text", ""));
        call.resolve();
    }

    @PluginMethod
    public void end(PluginCall call) {
        getBridge().executeOnMainThread(() -> {
            DownloadService.end();
            call.resolve();
        });
    }
}
