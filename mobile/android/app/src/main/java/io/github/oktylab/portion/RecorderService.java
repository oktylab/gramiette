package io.github.oktylab.portion;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.location.Location;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import androidx.core.app.NotificationCompat;
import androidx.core.app.ServiceCompat;
import androidx.core.content.ContextCompat;
import java.io.IOException;
import java.util.Locale;

/**
 * Records a route with the screen off and the page asleep, from the tap on Start until the end of the activity.
 * As long as it runs, Android shows its notice, with the distance, the time and Pause.
 *
 * It is not started again by Android after the phone has ended it: without the app on the screen it would not be
 * given the location. The page finds the activity paused then, with every place that was written.
 */
public class RecorderService extends Service {

    private static final String CHANNEL = "route";
    private static final int NOTICE = 7001;
    private static final String PAUSE = "pause";
    private static final String RESUME = "resume";
    private static final long SECOND_MS = 1000;
    /** Taken again with every place, so that it cannot stay behind. */
    private static final long AWAKE_MS = 10 * 60 * SECOND_MS;

    /** What the page asked for last; the service reads it when it starts. */
    private static RouteRun asked;
    private static RecorderService running;

    private RouteRun run;
    private RouteLog log;
    private RouteMeter meter;
    private RoutePlaces places;
    private RouteVoice voice;
    private PowerManager.WakeLock awake;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private double seconds;
    /** 0 while it is paused */
    private long goingSince;
    private boolean isBreak;
    private int unitsSaid;
    private int partSaid;

    /** Only while the app is on the screen, or Android refuses it. */
    static void start(Context context, RouteRun run) {
        asked = run;
        if (running != null) running.take(run);
        else ContextCompat.startForegroundService(context, new Intent(context, RecorderService.class));
    }

    /** Null when nothing is recorded for this activity. */
    static RecorderService of(String id) {
        return running != null && running.run != null && running.run.id.equals(id) ? running : null;
    }

    static RecorderService now() {
        return running;
    }

    RouteLog log() {
        return log;
    }

    double seconds() {
        return seconds;
    }

    long goingSince() {
        return goingSince;
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int id) {
        String action = intent == null ? null : intent.getAction();
        if (PAUSE.equals(action)) pause();
        else if (RESUME.equals(action)) resume();
        else if (asked == null) stopSelf();
        else take(asked);
        return START_NOT_STICKY;
    }

    private void take(RouteRun next) {
        boolean isSame = run != null && run.id.equals(next.id);
        if (!isSame) pause();
        run = next;
        running = this;
        try {
            // Android ends an app that waits too long with this, so it comes before anything that can take time
            show();
            if (!isSame) {
                log = RouteLog.open(this, run.id);
                meter = new RouteMeter(run.rules);
                for (String line : log.lines()) measure(line);
                unitsSaid = units();
                partSaid = 0;
            }
        } catch (IOException | RuntimeException e) {
            // the permission was taken back or the phone is full: the page counts the time alone
            end();
            return;
        }
        if (goingSince == 0) {
            seconds = run.seconds;
            resume();
        }
    }

    void resume() {
        if (run == null || goingSince != 0) return;
        goingSince = System.currentTimeMillis();
        isBreak = true;
        if (places == null) places = new RoutePlaces(this, this::place);
        places.start();
        stayAwake();
        handler.post(tick);
        show();
    }

    void pause() {
        if (goingSince == 0) return;
        seconds = clock();
        goingSince = 0;
        places.stop();
        handler.removeCallbacks(tick);
        if (awake != null && awake.isHeld()) awake.release();
        show();
    }

    void end() {
        pause();
        ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE);
        stopSelf();
        running = null;
        asked = null;
    }

    @Override
    public void onDestroy() {
        if (goingSince != 0) {
            places.stop();
            handler.removeCallbacks(tick);
            if (awake != null && awake.isHeld()) awake.release();
        }
        if (voice != null) voice.end();
        if (running == this) running = null;
        super.onDestroy();
    }

    private void place(Location at, long time, Double height, Float pressure) {
        double t = Math.max(0, (time - run.startedAt) / 1000.0);
        String line = String.format(
            Locale.ROOT,
            "%.1f,%.7f,%.7f,%s,%.1f,%s,%d,%s",
            t,
            at.getLatitude(),
            at.getLongitude(),
            height == null ? "" : String.format(Locale.ROOT, "%.1f", height),
            at.hasAccuracy() ? at.getAccuracy() : 999f,
            pressure == null ? "" : String.format(Locale.ROOT, "%.3f", pressure),
            isBreak ? 1 : 0,
            at.hasSpeed() ? String.format(Locale.ROOT, "%.2f", at.getSpeed()) : ""
        );
        try {
            log.add(line);
        } catch (IOException e) {
            // the phone is full: the next one may fit again
            return;
        }
        isBreak = false;
        measure(line);
        stayAwake();
    }

    /** From the line, so that one that was read again counts like one that has just come. */
    private void measure(String line) {
        String[] fields = line.split(",", -1);
        if (fields.length != 8) return;
        try {
            meter.add(
                Double.parseDouble(fields[0]),
                Double.parseDouble(fields[1]),
                Double.parseDouble(fields[2]),
                Double.parseDouble(fields[4]),
                fields[7].isEmpty() ? Double.NaN : Double.parseDouble(fields[7]),
                fields[6].equals("1")
            );
        } catch (NumberFormatException e) {
            // cut off when the phone ended the app
        }
    }

    private final Runnable tick = new Runnable() {
        @Override
        public void run() {
            handler.postDelayed(this, SECOND_MS);
            sayDistance();
            sayPart();
            show();
        }
    };

    private void sayDistance() {
        int units = units();
        if (units <= unitsSaid) return;
        unitsSaid = units;
        say((units == 1 ? run.sayFirst : run.say).replace("{n}", String.valueOf(units)).replace("{min}", String.valueOf(Math.round(clock() / 60))));
    }

    /** The parts take turns from the start on, the fast one first. */
    private void sayPart() {
        if (!run.hasIntervals()) return;
        int both = run.fast + run.slow;
        int gone = (int) clock();
        boolean isFast = gone % both < run.fast;
        int part = (gone / both) * 2 + (isFast ? 1 : 2);
        if (part == partSaid) return;
        partSaid = part;
        say(isFast ? run.sayFast : run.saySlow);
    }

    private void say(String words) {
        if (words.isEmpty()) return;
        if (voice == null) voice = new RouteVoice(this, run.language);
        voice.say(words);
    }

    private int units() {
        return (int) (meter.metres() / run.unitM);
    }

    private double clock() {
        return goingSince == 0 ? seconds : seconds + (System.currentTimeMillis() - goingSince) / 1000.0;
    }

    private void stayAwake() {
        if (awake == null) {
            PowerManager power = (PowerManager) getSystemService(Context.POWER_SERVICE);
            awake = power.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "portion:route");
            awake.setReferenceCounted(false);
        }
        awake.acquire(AWAKE_MS);
    }

    private void show() {
        int type = Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q ? ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION : 0;
        ServiceCompat.startForeground(this, NOTICE, notice(), type);
    }

    private Notification notice() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(CHANNEL, run.title, NotificationManager.IMPORTANCE_LOW);
            getSystemService(NotificationManager.class).createNotificationChannel(channel);
        }
        boolean isGoing = goingSince != 0;
        double far = meter == null ? 0 : meter.metres() / run.unitM;
        String distance = String.format(Locale.forLanguageTag(run.language), "%.2f %s", far, run.unit);
        Intent open = new Intent(this, MainActivity.class).putExtra(MainActivity.EXTRA_PATH, "/activity");
        NotificationCompat.Builder notice = new NotificationCompat.Builder(this, CHANNEL)
            .setSmallIcon(R.drawable.ic_stat_on)
            .setContentTitle(distance)
            .setContentText(isGoing ? run.title : run.paused)
            .setContentIntent(PendingIntent.getActivity(this, 0, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE))
            .setCategory(NotificationCompat.CATEGORY_WORKOUT)
            .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setOnlyAlertOnce(true)
            .setOngoing(true)
            .setShowWhen(isGoing)
            .setUsesChronometer(isGoing)
            .setWhen(System.currentTimeMillis() - (long) (clock() * 1000))
            .addAction(0, isGoing ? run.pause : run.resume, order(isGoing ? PAUSE : RESUME));
        return notice.build();
    }

    private PendingIntent order(String action) {
        Intent order = new Intent(this, RecorderService.class).setAction(action);
        return PendingIntent.getService(this, 0, order, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
}
