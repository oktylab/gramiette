package io.github.oktylab.portion;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;
import androidx.core.app.NotificationCompat;
import androidx.core.app.ServiceCompat;
import androidx.core.content.ContextCompat;

/**
 * Keeps the app awake while the page loads a map, and shows how far it is. It loads nothing itself. When the person ends
 * the app, it ends too, and the page goes on with the map the next time.
 */
public class DownloadService extends Service {

    private static final String GOING = "download";
    private static final String DONE = "downloaded";
    private static final int GOING_ID = 7101;
    private static final int DONE_ID = 7102;
    /** Taken again with every percent, so that it cannot stay behind. */
    private static final long AWAKE_MS = 5 * 60 * 1000;

    private static DownloadService running;
    /** Android starts a service a little later, and the download can be over by then. */
    private static boolean isWanted;
    private static String title = "";
    private static String text = "";
    private static int percent;

    private PowerManager.WakeLock awake;

    static void show(Context context, String title, String text, int percent) {
        DownloadService.title = title;
        DownloadService.text = text;
        DownloadService.percent = percent;
        isWanted = true;
        if (running != null) running.show();
        else ContextCompat.startForegroundService(context, new Intent(context, DownloadService.class));
    }

    static void tellDone(Context context, String title, String text) {
        Notification notice = notice(context, DONE, text, NotificationManager.IMPORTANCE_DEFAULT)
            .setContentTitle(title)
            .setContentText(text)
            .setAutoCancel(true)
            .build();
        context.getSystemService(NotificationManager.class).notify(DONE_ID, notice);
    }

    static void end() {
        isWanted = false;
        if (running == null) return;
        ServiceCompat.stopForeground(running, ServiceCompat.STOP_FOREGROUND_REMOVE);
        running.stopSelf();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int id) {
        running = this;
        show();
        if (!isWanted) end();
        return START_NOT_STICKY;
    }

    @Override
    public void onTaskRemoved(Intent intent) {
        stopSelf();
    }

    /** Android gives a download six hours a day. */
    @Override
    public void onTimeout(int id, int type) {
        stopSelf();
    }

    @Override
    public void onDestroy() {
        if (awake != null && awake.isHeld()) awake.release();
        if (running == this) running = null;
        super.onDestroy();
    }

    private void show() {
        if (awake == null) {
            PowerManager power = (PowerManager) getSystemService(Context.POWER_SERVICE);
            awake = power.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "portion:download");
            awake.setReferenceCounted(false);
        }
        awake.acquire(AWAKE_MS);
        Notification notice = notice(this, GOING, text, NotificationManager.IMPORTANCE_LOW)
            .setContentTitle(title)
            .setContentText(percent + "%")
            .setProgress(100, percent, false)
            .setCategory(NotificationCompat.CATEGORY_PROGRESS)
            .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
            .setOnlyAlertOnce(true)
            .setOngoing(true)
            .build();
        int type = Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q ? ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC : 0;
        ServiceCompat.startForeground(this, GOING_ID, notice, type);
    }

    private static NotificationCompat.Builder notice(Context context, String channel, String name, int importance) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            context.getSystemService(NotificationManager.class).createNotificationChannel(new NotificationChannel(channel, name, importance));
        }
        Intent open = new Intent(context, MainActivity.class).putExtra(MainActivity.EXTRA_PATH, "/activity");
        return new NotificationCompat.Builder(context, channel)
            .setSmallIcon(R.drawable.ic_stat_on)
            .setContentIntent(PendingIntent.getActivity(context, 1, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
    }
}
