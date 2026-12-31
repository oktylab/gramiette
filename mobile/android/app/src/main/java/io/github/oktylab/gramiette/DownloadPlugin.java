package io.github.oktylab.gramiette;

import android.Manifest;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

@CapacitorPlugin(
    name = "Downloads",
    permissions = @Permission(alias = "notice", strings = { "android.permission.POST_NOTIFICATIONS" })
)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
public class DownloadPlugin extends Plugin {
    private boolean isAsked;

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @PluginMethod
    public void show(PluginCall call) {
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
                call.reject(e.toString(), "failed", e);
            }
        });
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @PermissionCallback
    private void answered(PluginCall call) {
        show(call);
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @PluginMethod
    public void done(PluginCall call) {
        DownloadService.tellDone(getContext(), call.getString("title", ""), call.getString("text", ""));
        call.resolve();
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @PluginMethod
    public void end(PluginCall call) {
        getBridge().executeOnMainThread(() -> {
            DownloadService.end();
            call.resolve();
        });
    }
}
