package io.github.oktylab.portion;

import android.Manifest;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.location.Location;
import android.net.Uri;
import android.provider.Settings;
import android.view.WindowManager;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.io.IOException;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.TimeZone;
import org.json.JSONObject;

/**
 * The page's side of the recorder of routes (src/page/recording/PhonePlaces.ts).
 *
 *   allowed()             { allowed }: yes, no or unasked
 *   here()                { place }: the last one the phone knows, or null
 *   ask()                 { allowed }, after the person has answered
 *   openSettings()        where a refusal can be taken back
 *   start({ ... })        see RouteRun; also to go on with one that was paused or ended
 *   pause(), resume()
 *   stop()                what was written stays until another route starts
 *   read({ id, known })   { text, isOff, clock? }: the lines after the ones that are known, and the clock
 *                         { seconds, goingSince } while this activity is recorded
 *   keepScreen({ on })
 */
@CapacitorPlugin(
    name = "Recorder",
    permissions = {
        @Permission(alias = "place", strings = { Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION }),
        // without it the route is recorded all the same, and the notice is only missing from the list
        @Permission(alias = "notice", strings = { "android.permission.POST_NOTIFICATIONS" })
    }
)
public class RecorderPlugin extends Plugin {

    @PluginMethod
    public void allowed(PluginCall call) {
        call.resolve(new JSObject().put("allowed", allowed()));
    }

    @PluginMethod
    public void ask(PluginCall call) {
        if (allowed().equals("yes")) allowed(call);
        else requestPermissionForAliases(new String[] { "place", "notice" }, call, "answered");
    }

    @PermissionCallback
    private void answered(PluginCall call) {
        allowed(call);
    }

    @PluginMethod
    public void openSettings(PluginCall call) {
        Uri app = Uri.fromParts("package", getContext().getPackageName(), null);
        getContext().startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, app).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        call.resolve();
    }

    @PluginMethod
    public void here(PluginCall call) {
        Location place = allowed().equals("yes") ? RoutePlaces.last(getContext()) : null;
        JSObject answer = new JSObject();
        if (place == null) answer.put("place", JSONObject.NULL);
        else answer.put("place", new JSObject().put("lat", place.getLatitude()).put("lon", place.getLongitude()));
        call.resolve(answer);
    }

    @PluginMethod
    public void start(PluginCall call) {
        if (!allowed().equals("yes")) {
            call.reject("no location", "permission");
            return;
        }
        RouteRun run = new RouteRun(call.getData());
        onMain(call, () -> RecorderService.start(getContext(), run));
    }

    @PluginMethod
    public void pause(PluginCall call) {
        onMain(call, () -> {
            if (RecorderService.now() != null) RecorderService.now().pause();
        });
    }

    @PluginMethod
    public void resume(PluginCall call) {
        onMain(call, () -> {
            if (RecorderService.now() != null) RecorderService.now().resume();
        });
    }

    @PluginMethod
    public void stop(PluginCall call) {
        onMain(call, () -> {
            if (RecorderService.now() != null) RecorderService.now().end();
        });
    }

    @PluginMethod
    public void read(PluginCall call) {
        String id = call.getString("id", "");
        int known = call.getInt("known", 0);
        // on the thread that writes
        getBridge().executeOnMainThread(() -> {
            RecorderService running = RecorderService.of(id);
            JSObject answer = new JSObject().put("isOff", !allowed().equals("yes") || !RoutePlaces.isOn(getContext()));
            try {
                RouteLog log = running == null ? RouteLog.known(getContext(), id) : running.log();
                answer.put("text", log == null ? "" : log.after(known));
            } catch (IOException e) {
                call.reject(e.toString(), "failed", e);
                return;
            }
            if (running != null) answer.put("clock", clockOf(running));
            call.resolve(answer);
        });
    }

    @PluginMethod
    public void keepScreen(PluginCall call) {
        boolean isOn = Boolean.TRUE.equals(call.getBoolean("on", false));
        onMain(call, () -> {
            if (isOn) getActivity().getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            else getActivity().getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        });
    }

    private static JSObject clockOf(RecorderService running) {
        long since = running.goingSince();
        Object at = since == 0 ? JSONObject.NULL : isoOf(since);
        return new JSObject().put("seconds", running.seconds()).put("goingSince", at);
    }

    /** java.time is not there on Android 7. */
    private static String isoOf(long at) {
        SimpleDateFormat iso = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.ROOT);
        iso.setTimeZone(TimeZone.getTimeZone("UTC"));
        return iso.format(new Date(at));
    }

    private String allowed() {
        // the precise one alone: the other is off by a kilometre or two
        if (getContext().checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED) return "yes";
        return getPermissionState("place") == PermissionState.PROMPT ? "unasked" : "no";
    }

    private void onMain(PluginCall call, Runnable work) {
        getBridge().executeOnMainThread(() -> {
            try {
                work.run();
                call.resolve();
            } catch (RuntimeException e) {
                call.reject(e.toString(), "failed", e);
            }
        });
    }
}
