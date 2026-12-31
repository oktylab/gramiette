package io.github.oktylab.gramiette;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.view.View;
import android.widget.RemoteViews;
import org.json.JSONException;
import org.json.JSONObject;

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
public class DayWidget extends AppWidgetProvider {
    private static final String TEXTS = "texts";

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    static void keep(Context context, JSONObject texts) {
        store(context).edit().putString(TEXTS, texts.toString()).apply();
        drawAll(context);
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        drawAll(context);
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private static SharedPreferences store(Context context) {
        return context.getSharedPreferences("widget", Context.MODE_PRIVATE);
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private static void drawAll(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, DayWidget.class));
        if (ids.length == 0) return;
        JSONObject texts = null;
        String stored = store(context).getString(TEXTS, null);
        try {
            if (stored != null) texts = new JSONObject(stored);
        } catch (JSONException e) {
        }
        manager.updateAppWidget(ids, draw(context, texts));
        if (texts != null) redrawAt(context, texts.optLong("until"), ids);
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private static RemoteViews draw(Context context, JSONObject texts) {
        RemoteViews v = new RemoteViews(context.getPackageName(), R.layout.day_widget);
        boolean over = texts != null && System.currentTimeMillis() >= texts.optLong("until");
        JSONObject day = texts == null ? null : texts.optJSONObject(over ? "next" : "day");
        text(v, R.id.widget_big, day == null ? context.getString(R.string.app_name) : day.optString("big"));
        text(v, R.id.widget_word, day == null ? "" : day.optString("word"));
        text(v, R.id.widget_line, day == null ? "" : day.optString("line"));
        if (texts != null) {
            v.setContentDescription(R.id.widget_add, texts.optString("add"));
            v.setContentDescription(R.id.widget_scan, texts.optString("scan"));
        }
        v.setOnClickPendingIntent(R.id.widget, open(context, "/"));
        v.setOnClickPendingIntent(R.id.widget_add, open(context, "/add"));
        v.setOnClickPendingIntent(R.id.widget_scan, open(context, "/scan"));
        return v;
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private static void text(RemoteViews v, int id, String text) {
        v.setTextViewText(id, text);
        v.setViewVisibility(id, text.isEmpty() ? View.GONE : View.VISIBLE);
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private static PendingIntent open(Context context, String path) {
        Intent intent = new Intent(context, MainActivity.class)
            .setData(Uri.parse("widget:" + path))
            .putExtra(MainActivity.EXTRA_PATH, path)
            .setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(context, 0, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private static void redrawAt(Context context, long when, int[] ids) {
        if (when <= System.currentTimeMillis()) return;
        AlarmManager alarms = context.getSystemService(AlarmManager.class);
        if (alarms == null) return;
        Intent intent = new Intent(context, DayWidget.class)
            .setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE)
            .putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids);
        alarms.set(AlarmManager.RTC, when, PendingIntent.getBroadcast(context, 1, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
    }
}
