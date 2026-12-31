package io.github.oktylab.gramiette;

import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import androidx.activity.result.ActivityResult;
import androidx.annotation.ChecksSdkIntAtLeast;
import androidx.annotation.RequiresApi;
import androidx.health.connect.client.HealthConnectClient;
import androidx.health.connect.client.PermissionController;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.Arrays;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
@CapacitorPlugin(name = "Health")
public class HealthPlugin extends Plugin {
    static final String PROVIDER = "com.google.android.apps.healthdata";
    static final String READ_WEIGHT = "android.permission.health.READ_WEIGHT";
    static final String READ_BODY_FAT = "android.permission.health.READ_BODY_FAT";
    private static final String WRITE_NUTRITION = "android.permission.health.WRITE_NUTRITION";
    private static final String WRITE_HYDRATION = "android.permission.health.WRITE_HYDRATION";

    private final ExecutorService worker = Executors.newSingleThreadExecutor();

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @PluginMethod
    public void status(PluginCall call) {
        String status = status();
        if (status.equals("available")) {
            answer(call, () -> new JSObject().put("status", status).put("granted", store().may(needs(call))));
        } else {
            call.resolve(new JSObject().put("status", status).put("granted", false));
        }
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @Override
    @PluginMethod
    public void requestPermissions(PluginCall call) {
        if (!status().equals("available")) {
            call.resolve(new JSObject().put("granted", false));
            return;
        }
        List<String> asked = reads(call) ? Arrays.asList(READ_WEIGHT, READ_BODY_FAT) : Arrays.asList(WRITE_NUTRITION, WRITE_HYDRATION);
        Set<String> wanted = new HashSet<>(asked);
        Intent dialog = PermissionController.createRequestPermissionResultContract(PROVIDER).createIntent(getContext(), wanted);
        startActivityForResult(call, dialog, "permissionsAnswered");
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @ActivityCallback
    private void permissionsAnswered(PluginCall call, ActivityResult result) {
        if (call == null) return;
        Set<String> allowed = new HashSet<>(
            PermissionController.createRequestPermissionResultContract(PROVIDER)
                .parseResult(result.getResultCode(), result.getData())
        );
        answer(call, () -> {
            boolean isGranted = allowed.contains(needs(call)) || store().may(needs(call));
            return new JSObject().put("granted", isGranted);
        });
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @PluginMethod
    public void saveDay(PluginCall call) {
        whenAvailable(call, () -> store().saveDay(call.getString("date", ""), call.getObject("values", new JSObject())));
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @PluginMethod
    public void removeDay(PluginCall call) {
        whenAvailable(call, () -> store().removeDay(call.getString("date", "")));
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @PluginMethod
    public void readings(PluginCall call) {
        whenAvailable(call, () -> store().readingsSince(call.getString("date", "")));
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @PluginMethod
    public void openSettings(PluginCall call) {
        String status = status();
        if (status.equals("unsupported")) {
            unavailable(call);
            return;
        }
        Intent page = status.equals("available")
            ? HealthConnectClient.getHealthConnectManageDataIntent(getContext(), PROVIDER)
            : new Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=" + PROVIDER + "&url=healthconnect%3A%2F%2Fonboarding"));
        try {
            getContext().startActivity(page.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            call.resolve();
        } catch (ActivityNotFoundException | SecurityException e) {
            call.reject(e.toString(), "failed", e);
        }
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private String status() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.P) return "unsupported";
        switch (HealthConnectClient.getSdkStatus(getContext(), PROVIDER)) {
            case HealthConnectClient.SDK_AVAILABLE:
                return "available";
            case HealthConnectClient.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED:
                return "update";
            default:
                return Build.VERSION.SDK_INT < Build.VERSION_CODES.UPSIDE_DOWN_CAKE ? "missing" : "unsupported";
        }
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @RequiresApi(Build.VERSION_CODES.P)
    private HealthStore store() {
        return new HealthStore(getContext());
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private static boolean reads(PluginCall call) {
        return "read".equals(call.getString("what"));
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private static String needs(PluginCall call) {
        return reads(call) ? READ_WEIGHT : WRITE_NUTRITION;
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @ChecksSdkIntAtLeast(api = Build.VERSION_CODES.P, lambda = 1)
    private void whenAvailable(PluginCall call, Callable<JSObject> work) {
        if (status().equals("available")) answer(call, work);
        else unavailable(call);
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private static void unavailable(PluginCall call) {
        call.reject("Health Connect is not available", "unavailable");
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @ChecksSdkIntAtLeast(api = Build.VERSION_CODES.P, lambda = 1)
    private void answer(PluginCall call, Callable<JSObject> work) {
        worker.execute(() -> {
            try {
                call.resolve(work.call());
            } catch (SecurityException e) {
                call.reject("not allowed", "permission", e);
            } catch (Exception e) {
                call.reject(e.toString(), "failed", e);
            }
        });
    }
}
