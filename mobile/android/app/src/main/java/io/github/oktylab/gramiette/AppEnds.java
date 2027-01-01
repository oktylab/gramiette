package io.github.oktylab.gramiette;

import android.app.ActivityManager;
import android.app.ApplicationExitInfo;
import android.content.Context;
import android.content.SharedPreferences;
import android.os.Build;
import androidx.annotation.RequiresApi;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.Date;
import java.util.List;

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
final class AppEnds {
    private static final String[] REASONS = { "unknown", "it ended itself", "signalled", "low memory", "crash", "native crash", "not responding", "start failed", "permission changed", "too much used", "asked by the person", "the person was stopped", "a needed part ended", "other", "frozen", "state changed", "updated" };

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private AppEnds() {}

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    static void tell(Context context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) tellNew(context);
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @RequiresApi(Build.VERSION_CODES.R)
    private static void tellNew(Context context) {
        SharedPreferences told = context.getSharedPreferences("log", Context.MODE_PRIVATE);
        ActivityManager activities = (ActivityManager) context.getSystemService(Context.ACTIVITY_SERVICE);
        long until = told.getLong("endsUntil", 0);
        List<ApplicationExitInfo> ends = activities.getHistoricalProcessExitReasons(null, 0, 5);
        for (ApplicationExitInfo end : ends) if (end.getTimestamp() > until) tell(end);
        if (!ends.isEmpty()) told.edit().putLong("endsUntil", ends.get(0).getTimestamp()).apply();
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @RequiresApi(Build.VERSION_CODES.R)
    private static void tell(ApplicationExitInfo end) {
        int reason = end.getReason();
        AppLog.note("app", "ended before",
            "when", new Date(end.getTimestamp()),
            "why", reason >= 0 && reason < REASONS.length ? REASONS[reason] : reason,
            "said", end.getDescription(),
            "status", end.getStatus(),
            "importance", end.getImportance(),
            "memoryMb", end.getPss() / 1000,
            "trace", reason == ApplicationExitInfo.REASON_ANR ? startOf(end) : null
        );
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @RequiresApi(Build.VERSION_CODES.R)
    private static Object[] startOf(ApplicationExitInfo end) {
        try (InputStream trace = end.getTraceInputStream()) {
            if (trace == null) return null;
            ByteArrayOutputStream start = new ByteArrayOutputStream();
            byte[] some = new byte[8192];
            for (int count = trace.read(some); count > 0 && start.size() < 16_000; count = trace.read(some)) start.write(some, 0, count);
            String whole = start.toString("UTF-8");
            return whole.substring(Math.max(0, whole.indexOf("\"main\""))).split("\n");
        } catch (IOException e) {
            return null;
        }
    }
}
