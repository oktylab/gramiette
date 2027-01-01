package io.github.oktylab.gramiette;

import android.app.ActivityManager;
import android.content.Context;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.PowerManager;
import android.webkit.WebView;
import java.util.ArrayList;
import java.util.List;

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
final class AppFacts {
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private AppFacts() {}

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    static Object[] of(Context context) {
        PowerManager power = (PowerManager) context.getSystemService(Context.POWER_SERVICE);
        PackageInfo app = appOf(context);
        return new Object[] {
            "version", app == null ? null : app.versionName,
            "build", app == null ? null : app.versionCode,
            "android", Build.VERSION.RELEASE,
            "sdk", Build.VERSION.SDK_INT,
            "patch", Build.VERSION.SECURITY_PATCH,
            "phone", Build.MANUFACTURER + " " + Build.MODEL,
            "webview", webview(),
            "memory", memory(context),
            "freeMb", context.getFilesDir().getUsableSpace() / 1_000_000,
            "allowed", app == null ? null : allowed(app),
            "savesPower", power.isPowerSaveMode(),
            "mayRunOn", power.isIgnoringBatteryOptimizations(context.getPackageName()),
        };
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    static String memory(Context context) {
        ActivityManager.MemoryInfo memory = new ActivityManager.MemoryInfo();
        ((ActivityManager) context.getSystemService(Context.ACTIVITY_SERVICE)).getMemoryInfo(memory);
        long own = Runtime.getRuntime().totalMemory() - Runtime.getRuntime().freeMemory();
        return own / 1_000_000 + " MB of its own, " + memory.availMem / 1_000_000 + " of " + memory.totalMem / 1_000_000 + " MB free" + (memory.lowMemory ? ", too little" : "");
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private static PackageInfo appOf(Context context) {
        try {
            return context.getPackageManager().getPackageInfo(context.getPackageName(), PackageManager.GET_PERMISSIONS);
        } catch (PackageManager.NameNotFoundException e) {
            return null;
        }
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private static String webview() {
        PackageInfo view = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O ? WebView.getCurrentWebViewPackage() : null;
        return view == null ? null : view.packageName + " " + view.versionName;
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private static Object[] allowed(PackageInfo app) {
        List<String> allowed = new ArrayList<>();
        if (app.requestedPermissions == null || app.requestedPermissionsFlags == null) return new Object[0];
        for (int i = 0; i < app.requestedPermissions.length; i++) {
            boolean isAllowed = (app.requestedPermissionsFlags[i] & PackageInfo.REQUESTED_PERMISSION_GRANTED) != 0;
            if (isAllowed) allowed.add(app.requestedPermissions[i].replace("android.permission.", ""));
        }
        return allowed.toArray();
    }
}
